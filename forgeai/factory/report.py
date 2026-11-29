"""Stage 7, Ship: the scorecard and the honest report.

The headline is the holdout score, because holdout cases never influenced a
fix. It is printed as N/M with a 95% interval, since 7 test cases cannot
support a precise percentage. Every remaining failure is listed with its
category and reason, and a perfect dev score earns a warning, not a medal.
"""

import math
from collections import Counter

from forgeai.core.schemas import AgentDefinition, CaseResult, EvalCase, IterationLog, Requirements
from forgeai.factory.loop import score
from forgeai.factory.optimizer import patch_label


def wilson(passed: int, total: int, z: float = 1.96) -> tuple[float, float]:
    if total == 0:
        return 0.0, 0.0
    p = passed / total
    centre = (p + z * z / (2 * total)) / (1 + z * z / total)
    margin = z * math.sqrt(p * (1 - p) / total + z * z / (4 * total * total)) / (1 + z * z / total)
    return max(0.0, centre - margin), min(1.0, centre + margin)


def build_scorecard(run_id: str, definition: AgentDefinition, cases: list[EvalCase], baseline: list[CaseResult],
                    final: list[CaseResult], logs: list[IterationLog], stop: str, traces: list[dict],
                    dropped: list[dict], seconds: float) -> dict:
    dev, holdout = score(final, "dev"), score(final, "holdout")
    low, high = wilson(*holdout)
    kinds = sorted({c.kind for c in cases})
    by_kind = {k: [sum(r.passed for r in final if r.kind == k), sum(r.kind == k for r in final)] for k in kinds}

    judged = [r.judge for r in final if r.judge and "consistency" in r.judge]
    facts_agree = sum(j["consistency"]["facts_agree"] for j in judged)
    facts_total = sum(j["consistency"]["facts_total"] for j in judged)
    code_pairs = [r.checks["judge_agrees_with_code"].split("/") for r in final if "judge_agrees_with_code" in r.checks]
    code_agree = sum(int(a) for a, _ in code_pairs)
    code_total = sum(int(b) for _, b in code_pairs)

    live = [t for t in traces if not t["cached"]]
    return {
        "run_id": run_id,
        "agent": definition.name,
        "definition_version": definition.version,
        "stopped_because": stop,
        "final": {
            "dev": {"passed": dev[0], "total": dev[1]},
            "holdout": {"passed": holdout[0], "total": holdout[1], "ci95": [round(low, 2), round(high, 2)]},
        },
        "iterations": [
            {"iteration": 0, "dev": _pair(score(baseline, "dev")), "holdout": _pair(score(baseline, "holdout")),
             "patch": None, "accepted": True},
            *[{"iteration": log.iteration, "dev": log.dev_after, "holdout": log.holdout_after,
               "patch": patch_label(log.patch) if log.patch else None,
               "accepted": log.accepted, "calls": log.calls, "tokens": log.tokens, "seconds": log.seconds}
              for log in logs],
        ],
        "by_kind": by_kind,
        "failures_by_category": dict(Counter(r.category for r in final if not r.passed)),
        "judge": {
            "consistency_facts": [facts_agree, facts_total],
            "consistency_grounding": [sum(j["consistency"]["grounding_agrees"] for j in judged), len(judged)],
            "agrees_with_code": [code_agree, code_total],
        },
        "cases": {"total": len(cases), "dropped_during_generation": len(dropped)},
        "usage": {
            "llm_calls": len(live),
            "cached_calls": len(traces) - len(live),
            "tokens_in": sum(t["tokens_in"] for t in live),
            "tokens_out": sum(t["tokens_out"] for t in live),
            "seconds": round(seconds, 1),
        },
    }


def _pair(passed_total: tuple[int, int]) -> str:
    passed, total = passed_total
    return f"{passed}/{total} ({passed / total:.0%})" if total else "0/0"


def write_report(card: dict, req: Requirements, readiness: dict, definition: AgentDefinition,
                 cases: list[EvalCase], final: list[CaseResult], logs: list[IterationLog],
                 tool_decisions: list[dict], dropped: list[dict]) -> str:
    h = card["final"]["holdout"]
    d = card["final"]["dev"]
    lines = [
        f"# Release report: {definition.name}",
        "",
        f"Definition v{definition.version}. Stopped because {card['stopped_because']}.",
        "",
        f"**Holdout: {h['passed']}/{h['total']} passed ({_pct(h)})**, 95% interval "
        f"{h['ci95'][0]:.0%}-{h['ci95'][1]:.0%}. Dev: {d['passed']}/{d['total']} ({_pct(d)}).",
        "",
        "Holdout cases were never shown to the repair loop, so the holdout score is the one to quote. "
        "With this few cases the interval is wide; treat the number as a range, not a grade.",
    ]
    if d["total"] and d["passed"] == d["total"]:
        lines += ["", "> **Caution:** every dev case passed. The generated test set may be too easy; "
                      "read the cases before trusting this agent."]

    lines += ["", "## What the agent does", "", definition.description, "",
              f"Audience: {req.audience}. Tone: {req.tone}.", "",
              "Tools: " + (", ".join(f"`{t.name}` ({t.reason})" for t in definition.tools) or "none")]
    rejected = [t for t in tool_decisions if not t["accepted"]]
    if rejected:
        lines += ["", "Tools not attached:"] + [f"- `{t['tool']}`: {t['reason']}" for t in rejected]

    lines += ["", "## Data readiness", "", "| Topic | Coverage | Evidence |", "|---|---|---|"]
    for t in readiness["topics"]:
        quote = t["evidence"][0]["quote"][:90] + f" ({t['evidence'][0]['chunk_id']})" if t["evidence"] else t["note"]
        lines.append(f"| {t['topic']} | {t['coverage']} | {_cell(quote)} |")
    for doc in readiness["documents"]:
        if doc["status"] != "ok":
            lines.append(f"\n- {doc['name']}: {doc['status']} ({doc['detail']})")
    if req.unsupported_requests:
        lines += ["", "Conditions of use: the agent declines " + "; ".join(req.unsupported_requests)
                  + ", because no document covers it."]

    lines += ["", "## Scorecard", "", "| Iteration | Patch | Dev | Holdout | Result |", "|---|---|---|---|---|"]
    for row in card["iterations"]:
        result = "baseline" if row["iteration"] == 0 else ("accepted" if row["accepted"] else "rolled back")
        lines.append(f"| {row['iteration']} | {_cell(row['patch'] or '-')} | {row['dev']} | {row['holdout']} | {result} |")
    lines += ["", "| Case kind | Passed |", "|---|---|"]
    lines += [f"| {kind} | {p}/{t} |" for kind, (p, t) in card["by_kind"].items()]

    lines += ["", "## Repair history"]
    if not logs:
        lines += ["", "No repair iterations ran."]
    for log in logs:
        p = log.patch
        lines += ["", f"### Iteration {log.iteration}: {'accepted' if log.accepted else 'rolled back'}", "",
                  f"- Failures going in: {', '.join(f'{k} {v}' for k, v in log.categories.items())}",
                  f"- Patch chosen by rule: {log.selection}",
                  f"- Critic's explanation (informs the reader, does not choose the patch): {log.diagnosis}",
                  f"- Patch: `{p.field}` changed. {p.rationale}",
                  f"- Targets: {', '.join(p.targets)}",
                  f"- Dev {log.dev_before} -> {log.dev_after}; holdout {log.holdout_before} -> {log.holdout_after}",
                  f"- Fixed: {', '.join(log.newly_passing) or 'none'}. Broke: {', '.join(log.newly_failing) or 'none'}.",
                  f"- Decision: {log.decision}. Cost: {log.calls} calls, {log.tokens} tokens, {log.seconds}s."]

    failures = [r for r in final if not r.passed]
    lines += ["", f"## What still fails ({len(failures)})", ""]
    if failures:
        lines += ["| Case | Split | Kind | Category | Why |", "|---|---|---|---|---|"]
        lines += [f"| {r.case_id} | {r.split} | {r.kind} | {r.category} | {_cell(r.reason)}: {_cell(r.question[:90])} |"
                  for r in failures]
        lines += ["", _likely_causes(failures)]
    else:
        lines.append("Nothing in this test set. That says as much about the tests as about the agent.")

    if req.assumptions:
        lines += ["", "## Assumptions made during intake", ""]
        lines += [f"- **{a.question}** {a.answer} _(decided by {a.answered_by}; {a.basis})_" for a in req.assumptions]
    if req.risks:
        lines += ["", "## Risks noticed", ""] + [f"- {r}" for r in req.risks]

    j = card["judge"]
    lines += ["", "## How this was evaluated, and its limits", "",
              f"- {len(cases)} test cases were generated from the documents by `{_generator_model(cases)}` "
              f"({card['cases']['dropped_during_generation']} drafts were dropped by validation: facts not found "
              "in the source, duplicates, out-of-scope questions the documents seemed to answer).",
              "- Pass rule: valid output contract, correct refusal decision, and for answerable cases at least "
              "60% of key facts present with no unsupported claims (and the calculator used where expected).",
              f"- {judge_line(_judge_model(final), definition.model.name)} Binary checklist, answers "
              "truncated before judging, never shown two answers side by side.",
              f"- Judge consistency (re-judged sample, facts reordered): {_ratio(j['consistency_facts'])} fact verdicts "
              f"and {_ratio(j['consistency_grounding'])} grounding verdicts agreed.",
              f"- Judge vs code: where code found a fact verbatim, the judge agreed {_ratio(j['agrees_with_code'])}.",
              "- The tests were written by a model reading the same documents the agent reads, so they share "
              "its blind spots: they test retrieval and faithfulness well, and real users' phrasing less well.",
              f"- Cost: {card['usage']['llm_calls']} model calls ({card['usage']['cached_calls']} cached), "
              f"{card['usage']['tokens_in'] + card['usage']['tokens_out']} tokens, {card['usage']['seconds']}s."]
    return "\n".join(lines) + "\n"


def _likely_causes(failures: list[CaseResult]) -> str:
    notes = {
        "retrieval_miss": "Retrieval misses: the right document was not in the excerpts, usually because the "
                          "question uses different words from the policy text.",
        "wrong_refusal": "Wrong refusals: the agent declined something answerable or answered something it should "
                         "decline; the threshold and refusal wording trade these off against each other.",
        "hallucination": "Unsupported claims: the answer added details the excerpts do not state, a known weakness "
                         "of small models when the context is close but not exact.",
        "prompt_defect": "Incomplete answers: the right excerpt was retrieved but the answer left out a key "
                         "number or condition, or skipped the calculator.",
        "test_defect": "Suspected test defects: questions labelled out of scope that the documents appear to answer. "
                       "These were not used to tune the agent.",
    }
    present = Counter(r.category for r in failures)
    return "\n".join(f"- {notes[c]} ({n})" for c, n in present.most_common() if c in notes)


def _generator_model(cases: list[EvalCase]) -> str:
    return next((c.provenance["generator_model"] for c in cases if c.provenance.get("generator_model")), "n/a")


def _family(model: str) -> str:
    """'qwen/qwen3.8-27b' and 'qwen3:8b' -> 'qwen'; 'llama3.1:8b' -> 'llama'; 'openai/gpt-oss-20b' -> 'gpt'."""
    name = model.split("/")[-1].lower()
    return "".join(c for c in name.split("-")[0].split(":")[0] if c.isalpha())


def judge_line(judge: str, agent: str) -> str:
    """Say plainly whether the judge could favour its own kind of answer."""
    if _family(judge) == _family(agent):
        return (f"Judge: `{judge}`, from the same model family as the agent (`{agent}`), so it may favour answers "
                "like its own; the consistency checks below are the guard against that.")
    return f"Judge: `{judge}`, a different model family from the agent (`{agent}`)."


def _judge_model(results: list[CaseResult]) -> str:
    return next((r.judge["model"] for r in results if r.judge and "model" in r.judge), "n/a")


def _ratio(pair: list[int]) -> str:
    a, b = pair
    return f"{a}/{b}" if b else "n/a (no sample)"


def _pct(block: dict) -> str:
    return f"{block['passed'] / block['total']:.0%}" if block["total"] else "n/a"


def _cell(text: str) -> str:
    return str(text).replace("|", "/").replace("\n", " ")

