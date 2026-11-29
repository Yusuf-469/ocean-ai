"""Stage 6a, the Critic: put every failure in exactly one category, by rules.

    should answer, expected doc never retrieved          -> retrieval_miss
    should answer, doc retrieved, agent refused          -> wrong_refusal (over)
    should refuse, agent answered                        -> wrong_refusal (under)
    answered with claims the context doesn't support     -> hallucination
    bad contract / facts missing despite good retrieval  -> prompt_defect

One extra, reported but never "fixed": test_defect. If an out-of-scope test
gets a cited answer that matches the documents closely, the test is probably
wrong, and tuning the agent to refuse it would make the agent worse.

The model is used afterwards only to write a paragraph explaining the failures.
It does not pick the fix: the repair loop picks that by rule and logs why next
to the explanation, so the two can't silently disagree.
"""

from pydantic import BaseModel

from forgeai.core.llm import LLMError, ProviderError
from forgeai.core.schemas import AgentDefinition, CaseResult, EvalCase, Text

TEST_DEFECT_SIMILARITY = 0.6


def classify(case: EvalCase, result: CaseResult) -> str:
    checks = result.checks
    answer = result.answer
    if not checks.get("contract_valid", True):
        return "prompt_defect"

    if case.should_refuse:
        best = max((r["dense"] for r in result.retrieved), default=0.0)
        if case.kind == "out_of_scope" and answer["citations"] and best >= TEST_DEFECT_SIMILARITY:
            return "test_defect"
        checks["refusal_direction"] = "under"
        return "wrong_refusal"

    if checks.get("retrieval_hit") is False:
        return "retrieval_miss"
    if answer["refused"]:
        checks["refusal_direction"] = "over"
        return "wrong_refusal"
    if checks.get("unsupported_claims"):
        return "hallucination"
    return "prompt_defect"


class Diagnosis(BaseModel):
    diagnosis: Text = ""


def diagnose(ws, failures: list[CaseResult], definition: AgentDefinition) -> str:
    if not failures:
        return ""
    lines = []
    for r in failures[:12]:
        lines.append(f"- {r.case_id} [{r.category}] Q: {r.question[:140]} | answer: {r.answer['answer'][:160]} "
                     f"| why it failed: {r.reason}")
    try:
        out = ws.ask("critic_diagnosis", Diagnosis, max_tokens=500,
                     scope=definition.prompt_sections.scope[:800],
                     failures="\n".join(lines))
        return out["diagnosis"]
    except ProviderError:
        raise
    except LLMError:
        return "(diagnosis unavailable: the model did not return valid JSON)"
