"""Judge audit: how often does the LLM judge agree with a person?

The judge decides two things per answer: are the key facts present, and is
every claim supported by the context. A person labels the same two things on
a blind sample (the sheet never shows the judge's verdict), then `score`
compares. Disagreements are split by direction, because "too strict" and
"too lenient" call for different fixes, and only labels, never the score,
should decide whether the pass rule changes.
"""

import json
import random
import re
from pathlib import Path

from forgeai.factory.judge import RECALL_TO_PASS
from forgeai.factory.report import wilson

SHEET = "audit_sheet.md"
KEY = "audit_key.json"
LABEL = re.compile(r"^Your label: *(pass|fail)\b(.*)$", re.M | re.I)


def judge_passed(result: dict) -> bool:
    checks = result["checks"]
    return checks["fact_recall"] >= RECALL_TO_PASS and checks["unsupported_claims"] == 0


def judged_cases(run_dir: Path) -> list[dict]:
    # a run still in its repair loop has only the baseline; the same judge graded it
    path = run_dir / "results_final.json"
    if not path.exists():
        path = run_dir / "results_iter0.json"
    results = json.loads(path.read_text(encoding="utf-8"))
    return [{**r, "run": run_dir.name} for r in results if r.get("judge") and not r["judge"].get("error")]


def draw_sample(run_dirs: list[Path], size: int = 20, seed: int = 7) -> list[dict]:
    """Half judge-passes, half judge-fails where the pool allows, so both error directions show up."""
    pool = [r for d in run_dirs for r in judged_cases(d)]
    rng = random.Random(seed)
    passes = [r for r in pool if judge_passed(r)]
    fails = [r for r in pool if not judge_passed(r)]
    rng.shuffle(passes)
    rng.shuffle(fails)
    take_fails = min(len(fails), size // 2)
    sample = fails[:take_fails] + passes[: size - take_fails]
    rng.shuffle(sample)
    return sample


def write_sheet(sample: list[dict], out_dir: Path, facts: dict[str, list[str]]) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    lines = ["# Judge audit sheet", "",
             f"Label each answer **pass** only if at least {RECALL_TO_PASS:.0%} of the key facts are in it "
             "AND every factual claim is supported by the context below it (tool results count as context). "
             "Otherwise **fail**. Judge from this page only. Optional note after the label, e.g. "
             "`Your label: fail  - says 'no early discount', context doesn't mention discounts`.", ""]
    for n, r in enumerate(sample, 1):
        context = [f"- [{c['chunk_id']}] {c['text']}" for c in r["retrieved"]]
        context += [f"- [tool {t['tool']}] {json.dumps(t['output'], default=str)[:800]}" for t in r["tool_calls"]]
        lines += [f"### {n}. {r['run']} {r['case_id']} ({r['kind']})", "",
                  f"**Question:** {r['question']}", "",
                  "**Key facts:** " + "; ".join(facts[f"{r['run']}/{r['case_id']}"]), "",
                  "**Context the agent saw:**", *context, "",
                  f"**Answer:** {r['answer']['answer']}", "",
                  "Your label: ", ""]
    sheet = out_dir / SHEET
    sheet.write_text("\n".join(lines), encoding="utf-8")
    key = [{"n": n, "run": r["run"], "case_id": r["case_id"], "judge_passed": judge_passed(r),
            "fact_recall": r["checks"]["fact_recall"],
            "unsupported": [c["claim"] for c in r["judge"].get("claims", []) if not c["supported"]]}
           for n, r in enumerate(sample, 1)]
    (out_dir / KEY).write_text(json.dumps(key, indent=1), encoding="utf-8")
    return sheet


def read_labels(sheet: str) -> dict[int, tuple[bool, str]]:
    """Case number -> (passed, note). Parsed per case section so a blank label stays blank."""
    labels = {}
    for section in re.split(r"^### ", sheet, flags=re.M)[1:]:
        number = section.split(".", 1)[0]
        found = LABEL.search(section)
        if number.isdigit() and found:
            labels[int(number)] = (found[1].lower() == "pass", found[2].strip(" -"))
    return labels


def score(out_dir: Path) -> dict:
    key = {k["n"]: k for k in json.loads((out_dir / KEY).read_text(encoding="utf-8"))}
    labels = read_labels((out_dir / SHEET).read_text(encoding="utf-8"))
    missing = sorted(set(key) - set(labels))
    agree = [n for n in labels if labels[n][0] == key[n]["judge_passed"]]
    too_strict = [n for n in labels if labels[n][0] and not key[n]["judge_passed"]]
    too_lenient = [n for n in labels if not labels[n][0] and key[n]["judge_passed"]]
    low, high = wilson(len(agree), len(labels))
    result = {
        "labelled": len(labels), "unlabelled": missing, "agree": len(agree),
        "agreement": round(len(agree) / len(labels), 2) if labels else None, "ci95": [round(low, 2), round(high, 2)],
        "judge_too_strict": len(too_strict), "judge_too_lenient": len(too_lenient),
        "disagreements": [{**key[n], "your_note": labels[n][1]} for n in sorted(too_strict + too_lenient)],
    }
    (out_dir / "audit_result.json").write_text(json.dumps(result, indent=1), encoding="utf-8")
    return result


def sample_command(run_dirs: list[Path], out_dir: Path, size: int) -> Path:
    facts = {}
    for d in run_dirs:
        for case in json.loads((d / "evalset.json").read_text(encoding="utf-8")):
            facts[f"{d.name}/{case['id']}"] = case["key_facts"]
    return write_sheet(draw_sample(run_dirs, size), out_dir, facts)


# ---- second judge: does the qwen judge favour the qwen agent's answers? ------------------------

CROSS = "cross_judge.json"


def compare_judges(first: list[dict], second: list[dict]) -> dict:
    """Same answers, two judges. 'Only first passed' is the self-preference direction when the
    first judge shares the agent's model family."""
    other = {(r["run"], r["case_id"]): judge_passed(r) for r in second}
    pairs = [(r, judge_passed(r), other[(r["run"], r["case_id"])]) for r in first if (r["run"], r["case_id"]) in other]
    agree = sum(a == b for _, a, b in pairs)
    low, high = wilson(agree, len(pairs))
    return {
        "cases": len(pairs), "agree": agree, "ci95": [round(low, 2), round(high, 2)],
        "only_first_passed": sum(a and not b for _, a, b in pairs),
        "only_second_passed": sum(b and not a for _, a, b in pairs),
        "disagreements": [{"run": r["run"], "case_id": r["case_id"], "first_passed": a, "second_passed": b}
                          for r, a, b in pairs if a != b],
    }


def cross_judge(run_dirs: list[Path], out_dir: Path, settings) -> dict:
    """Re-grade every judged answer with the factory model (gpt-oss, another family) and compare.
    Uses the stored answers and context, so the agent is not re-run and the runs are not touched."""
    from forgeai.core.run import RunContext
    from forgeai.core.schemas import CaseResult, EvalCase
    from forgeai.factory.judge import judge_case
    from forgeai.factory.workshop import open_workshop

    ctx = RunContext(out_dir / "cross_judge_log", echo=False)  # its own traces, away from the demo runs
    ws = open_workshop(ctx, settings, embedder=object())  # grading needs no embedder
    ws.judge = ws.factory
    first, second, skipped = [], [], []
    for run_dir in run_dirs:
        cases = {c["id"]: EvalCase.model_validate(c)
                 for c in json.loads((run_dir / "evalset.json").read_text(encoding="utf-8"))}
        for r in judged_cases(run_dir):
            stored = CaseResult.model_validate({k: v for k, v in r.items() if k != "run"})
            turn = {"answer": stored.answer, "retrieved": stored.retrieved, "tool_calls": stored.tool_calls,
                    "flags": stored.flags, "contract_valid": stored.checks.get("contract_valid", True)}
            again = judge_case(ws, cases[r["case_id"]], turn).model_dump()
            if not again.get("judge") or again["judge"].get("error"):
                skipped.append(f"{run_dir.name}/{r['case_id']}")
                continue
            first.append(r)
            second.append({**again, "run": run_dir.name})
    result = {"first_judge": settings.judge_model, "second_judge": ws.factory.model,
              **compare_judges(first, second), "skipped": skipped}
    (out_dir / CROSS).write_text(json.dumps(result, indent=1), encoding="utf-8")
    return result
