"""The forge run, start to finish. Each stage saves its artifacts before the next
one starts, so a crashed run can resume from the last completed stage."""

import json
import shutil
import time
from datetime import datetime
from contextlib import contextmanager
from pathlib import Path
from typing import Callable

from forgeai.config import Settings
from forgeai.core.llm import Responder
from forgeai.core.run import STAGES, RunContext
from forgeai.core.schemas import AgentDefinition, CaseResult, Chunking, EvalCase, IterationLog, Requirements
from forgeai.factory.evalgen import generate_evalset
from forgeai.factory.generator import build_definition
from forgeai.factory.groundability import check_groundability
from forgeai.factory.intake import Question, inventory_text, run_intake
from forgeai.factory.judge import evaluate
from forgeai.factory.loop import repair_loop, score
from forgeai.factory.report import build_scorecard, write_report
from forgeai.factory.workshop import open_workshop
from forgeai.ingest.chunking import chunk_docs
from forgeai.ingest.loaders import load_folder, usable
from forgeai.retrieval.index import HybridIndex
from forgeai.runtime.agent import Agent

# small chunks for the factory's own reading: more distinct passages to test from
SURVEY_CHUNKING = Chunking(size=600, overlap=100)


@contextmanager
def stage(ctx: RunContext, name: str, reused: bool = False):
    ctx.current_stage = name
    started = time.perf_counter()
    ctx.emit("stage.started", stage=name)
    try:
        yield
    except Exception as error:
        ctx.emit("stage.failed", stage=name, error=f"{type(error).__name__}: {error}"[:500],
                 hint="Fix the cause and re-run with --resume to continue from this stage.")
        raise
    # reused: finished in an earlier attempt and only reloaded now, so its real duration is the earlier one
    ctx.emit("stage.completed", stage=name, duration_ms=int((time.perf_counter() - started) * 1000), reused=reused)


def seconds_spent(events: list[dict]) -> float:
    """Time spent on this run folder across every attempt, like the call and token counts:
    each stage pass that did work, including attempts that failed, but not reloads on resume."""
    total, started = 0.0, {}
    for e in events:
        if e["type"] == "stage.started":
            started[e["stage"]] = datetime.fromisoformat(e["ts"])
        elif e["type"] == "stage.completed" and not e.get("reused"):
            total += e["duration_ms"] / 1000
        elif e["type"] == "stage.failed" and e["stage"] in started:
            total += (datetime.fromisoformat(e["ts"]) - started[e["stage"]]).total_seconds()
    return total


def forge(docs_dir: Path, brief: str, run_dir: Path, settings: Settings, *,
          ask_user: Callable[[Question], str] | None = None,
          review_requirements: Callable[[Path], None] | None = None,
          resume: bool = False, from_stage: str | None = None, max_iterations: int = 3,
          responder: Responder | None = None, judge_responder: Responder | None = None,
          embedder=None, echo: bool = True) -> dict:
    ctx = RunContext(run_dir, echo=echo)
    ws = open_workshop(ctx, settings, responder, judge_responder, embedder)
    done = ctx.completed_stages() if resume or from_stage else set()
    if from_stage:  # redo this stage and everything after it, keep the ones before
        done -= set(STAGES[STAGES.index(from_stage):])

    if "intake" not in done:
        ctx.emit("run.started", run_id=ctx.run_id, brief=brief, mode="interactive" if ask_user else "auto")
        _copy_docs(docs_dir, run_dir / "docs")
        (run_dir / "brief.txt").write_text(brief, encoding="utf-8")

    docs = load_folder(run_dir / "docs")
    if not usable(docs):
        raise SystemExit("No readable documents in the folder; nothing to build from.")
    survey = HybridIndex(chunk_docs(usable(docs), SURVEY_CHUNKING), ws.embedder)

    with stage(ctx, "intake", reused="intake" in done):
        if "intake" in done:
            req = Requirements(**ctx.load("requirements.json"))
        else:
            ctx.log(f"{len(docs)} document(s):\n{inventory_text(docs)}")
            req = run_intake(ws, brief, docs, survey, ask_user)
            ctx.save("inventory.json", [d.record.model_dump() for d in docs])
            ctx.save("requirements.json", req)

    with stage(ctx, "requirements", reused="requirements" in done):
        if "requirements" in done:
            req = Requirements(**ctx.load("requirements.json"))
            readiness = ctx.load("data_readiness.json")
        else:
            readiness = check_groundability(ws, req, docs, survey)
            ctx.save("requirements.json", req)
            ctx.save("data_readiness.json", readiness)
            if review_requirements:
                ctx.emit("checkpoint.requirements", path=str(run_dir / "requirements.json"))
                review_requirements(run_dir / "requirements.json")
                req = Requirements(**ctx.load("requirements.json"))  # pick up the requester's edits

    with stage(ctx, "blueprint", reused="blueprint" in done):
        if "blueprint" in done:
            definition = AgentDefinition(**ctx.load("agent_v0.json"))
            tool_decisions = ctx.load("tool_decisions.json")
        else:
            definition, tool_decisions = build_definition(ws, req, docs)
            ctx.save("agent_v0.json", definition)
            ctx.save("tool_decisions.json", tool_decisions)

    with stage(ctx, "test_forge", reused="test_forge" in done):
        if "test_forge" in done:
            cases = [EvalCase(**c) for c in ctx.load("evalset.json")]
            dropped = ctx.load("evalset_dropped.json")
        else:
            cases, dropped = generate_evalset(ws, req, definition, survey)
            ctx.save("evalset.json", [c.model_dump() for c in cases])
            ctx.save("evalset_dropped.json", dropped)
            kinds = {}
            for c in cases:
                kinds[c.kind] = kinds.get(c.kind, 0) + 1
            ctx.log(f"{len(cases)} cases kept ({', '.join(f'{k} {v}' for k, v in kinds.items())}), "
                    f"{len(dropped)} drafts dropped, "
                    f"{sum(c.split == 'dev' for c in cases)} dev / {sum(c.split == 'holdout' for c in cases)} holdout")

    def build_agent(d: AgentDefinition) -> Agent:
        return Agent(d, run_dir / "docs", ws.llm, ws.embedder)

    with stage(ctx, "quality_lab", reused="quality_lab" in done):
        if "quality_lab" in done:
            baseline = [CaseResult(**r) for r in ctx.load("results_iter0.json")]
        else:
            baseline = evaluate(ws, build_agent(definition), cases, iteration=0)
            ctx.save("results_iter0.json", [r.model_dump() for r in baseline])
        ctx.log(f"baseline: dev {_fmt(score(baseline, 'dev'))}, holdout {_fmt(score(baseline, 'holdout'))}")

    with stage(ctx, "repair_loop", reused="repair_loop" in done):
        if "repair_loop" in done:
            final_def = AgentDefinition(**ctx.load("agent.json"))
            final = [CaseResult(**r) for r in ctx.load("results_final.json")]
            logs = [IterationLog(**x) for x in ctx.load("iteration_log.json")]
            stop = ctx.load("scorecard.json")["stopped_because"] if ctx.has("scorecard.json") else "resumed"
        else:
            final_def, final, logs, stop = repair_loop(
                ws, definition, cases, baseline, build_agent,
                save_version=lambda d: ctx.save(f"agent_v{d.version}.json", d), max_iterations=max_iterations)
            ctx.save("iteration_log.json", [log.model_dump() for log in logs])
            ctx.save("results_final.json", [r.model_dump() for r in final])
            ctx.save("agent.json", final_def)
            ctx.log(f"stopped: {stop}")

    with stage(ctx, "ship"):
        traces = _read_jsonl(run_dir / "traces.jsonl")
        card = build_scorecard(ctx.run_id, final_def, cases, baseline, final, logs, stop, traces, dropped,
                               seconds_spent(ctx.read_events()))
        ctx.save("scorecard.json", card)
        ctx.save("report.md", write_report(card, req, readiness, final_def, cases, final, logs, tool_decisions, dropped))

    h = card["final"]["holdout"]
    ctx.emit("run.completed", run_id=ctx.run_id, final_holdout=h["passed"] / h["total"] if h["total"] else 0,
             stopped_because=stop)
    return card


def _copy_docs(source: Path, target: Path) -> None:
    if source.resolve() == target.resolve():
        return
    target.mkdir(parents=True, exist_ok=True)
    for path in source.iterdir():
        if path.is_file() and not path.name.startswith("."):
            shutil.copy2(path, target / path.name)


def _read_jsonl(path: Path) -> list[dict]:
    if not path.exists():
        return []
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def _fmt(pair: tuple[int, int]) -> str:
    return f"{pair[0]}/{pair[1]}"
