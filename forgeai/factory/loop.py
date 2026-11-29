"""Stage 6, the Repair loop: evaluate -> classify -> patch one thing -> re-run.

Rules that keep the loop honest:
  - one iteration is one patch attempt, accepted or rolled back; at most 3;
  - a patch is accepted only if it fixes more dev cases than it breaks, and
    breaks at most one (small models flip a case now and then);
  - only dev failures are shown to the repairer; holdout is measured for the
    report and never steers a fix;
  - stop early when every dev case passes, holdout reaches the target, no
    untried patch is left, or the budget runs out.
"""

import time
from typing import Callable

from forgeai.core.llm import LLMError, ProviderError
from forgeai.core.schemas import AgentDefinition, CaseResult, EvalCase, IterationLog
from forgeai.factory.critic import diagnose
from forgeai.factory.judge import evaluate
from forgeai.factory.optimizer import candidates_for, dominant_categories, patch_label
from forgeai.factory.workshop import Workshop
from forgeai.runtime.agent import Agent

MAX_ITERATIONS = 3
DEV_TARGET = 0.9
MAX_NEW_FAILURES = 1
MAX_IDLE_ROLLBACKS = 2  # patches that moved no case at all; another try is unlikely to differ


def score(results: list[CaseResult], split: str) -> tuple[int, int]:
    chosen = [r for r in results if r.split == split]
    return sum(r.passed for r in chosen), len(chosen)


def fmt(passed_total: tuple[int, int]) -> str:
    passed, total = passed_total
    return f"{passed}/{total} ({passed / total:.0%})" if total else "0/0"


def repair_loop(ws: Workshop, definition: AgentDefinition, cases: list[EvalCase], baseline: list[CaseResult],
                build_agent: Callable[[AgentDefinition], Agent], save_version: Callable[[AgentDefinition], None],
                max_iterations: int = MAX_ITERATIONS) -> tuple[AgentDefinition, list[CaseResult], list[IterationLog], str]:
    dev_cases = [c for c in cases if c.split == "dev"]
    holdout_cases = [c for c in cases if c.split == "holdout"]
    current, results = definition, baseline
    logs: list[IterationLog] = []
    tried: set[str] = set()
    idle_rollbacks = 0
    stop = f"reached the limit of {max_iterations} iterations"

    for iteration in range(1, max_iterations + 1):
        dev_failures = [r for r in results if r.split == "dev" and not r.passed]
        fixable = [r for r in dev_failures if r.category != "test_defect"]
        dev_rate = _rate(score(results, "dev"))
        if not fixable:
            stop = "every dev case passes (apart from suspected test defects)"
            break
        if dev_rate >= DEV_TARGET:  # never stop on holdout: holdout must not influence any decision
            stop = f"dev reached the {DEV_TARGET:.0%} target"
            break
        if idle_rollbacks >= MAX_IDLE_ROLLBACKS:
            stop = f"{idle_rollbacks} patches in a row changed no test result"
            break
        if ws.ctx.budget.exhausted:
            stop = f"budget used up ({ws.ctx.budget.calls} calls, {ws.ctx.budget.tokens} tokens)"
            break

        started = time.perf_counter()
        calls_before, tokens_before = ws.ctx.budget.calls, ws.ctx.budget.tokens
        candidate = _next_patch(ws, current, fixable, tried)
        if candidate is None:
            stop = "no untried patch is left for the remaining failures"
            break
        trial, patch, categories, selection = candidate

        trial.version = current.version + 1
        trial.changelog = [*current.changelog, f"v{trial.version}: {patch.field} {patch.old[:40]!r} -> {patch.new[:40]!r}"]
        log = IterationLog(iteration=iteration, categories=categories, patch=patch, selection=selection,
                           diagnosis=diagnose(ws, fixable, current),
                           dev_before=fmt(score(results, "dev")), holdout_before=fmt(score(results, "holdout")),
                           definition_version=trial.version)

        previous = {r.case_id: r for r in results}
        agent = build_agent(trial)
        trial_dev = evaluate(ws, agent, dev_cases, iteration, previous)
        before = {r.case_id: r.passed for r in results if r.split == "dev"}
        log.newly_passing = [r.case_id for r in trial_dev if r.passed and not before[r.case_id]]
        log.newly_failing = [r.case_id for r in trial_dev if not r.passed and before[r.case_id]]
        log.dev_after = fmt(score(trial_dev, "dev"))

        log.accepted = len(log.newly_passing) > len(log.newly_failing) and len(log.newly_failing) <= MAX_NEW_FAILURES
        if log.accepted:
            trial_holdout = evaluate(ws, agent, holdout_cases, iteration, previous)
            results = trial_dev + trial_holdout
            current = trial
            save_version(trial)
            log.holdout_after = fmt(score(results, "holdout"))
            log.decision = f"accepted: fixed {len(log.newly_passing)}, broke {len(log.newly_failing)}"
        else:
            log.holdout_after = log.holdout_before + " (not re-run, patch rolled back)"
            log.decision = (f"rolled back: fixed {len(log.newly_passing)}, broke {len(log.newly_failing)}"
                            f" (needs more fixed than broken, and at most {MAX_NEW_FAILURES} broken)")

        changed_nothing = not log.accepted and not log.newly_passing and not log.newly_failing
        idle_rollbacks = idle_rollbacks + 1 if changed_nothing else 0

        log.calls = ws.ctx.budget.calls - calls_before
        log.tokens = ws.ctx.budget.tokens - tokens_before
        log.seconds = round(time.perf_counter() - started, 1)
        logs.append(log)
        ws.ctx.emit("iteration.completed", iteration=iteration, dev=log.dev_after, holdout=log.holdout_after,
                    accepted=log.accepted, patch_summary=patch_label(patch),
                    decision=log.decision)

    return current, results, logs, stop


def _next_patch(ws, current: AgentDefinition, failures: list[CaseResult], tried: set[str]):
    counts: dict[str, int] = {}
    for r in failures:
        counts[r.category] = counts.get(r.category, 0) + 1
    used_up = []  # bigger groups whose patch menu is already spent
    for category in dominant_categories(failures):
        targeted = [r for r in failures if r.category == category]
        menu = candidates_for(category, targeted)
        for name, make in menu:
            if name in tried:
                continue
            tried.add(name)
            trial = current.model_copy(deep=True)
            try:
                patch = make(ws, trial, targeted)
            except ProviderError:
                raise
            except LLMError as error:  # the repairer's own reply was unusable: try the next patch
                ws.ctx.log(f"patch {name} skipped: {error}", "warn")
                continue
            if patch is not None:
                ws.ctx.log(f"patch for {len(targeted)} {category} failure(s): {name}")
                group = ("the largest fixable group" if not used_up else
                         f"the largest group with a patch left ({', '.join(used_up)}: menu used up)")
                selection = (f"{category} is {group}, {len(targeted)} of {len(failures)} failures; "
                             f"{name} is the first untried patch on its menu ({', '.join(n for n, _ in menu)})")
                return trial, patch, counts, selection
        used_up.append(f"{category} {len(targeted)}")
    return None


def _rate(passed_total: tuple[int, int]) -> float:
    passed, total = passed_total
    return passed / total if total else 0.0
