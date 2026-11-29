"""Stage 5, the Judge: score every case, code first, model second.

Deterministic checks (no model involved):
  contract_valid, refusal_correct, retrieval_hit, citation_valid, tools_ok,
  and fact recall by exact or numeric match.
The LLM judge runs only on answered cases with key facts. It is a separate,
larger model than the agent (the report says when they share a family, since a judge
may favour its own kind of answer), gets a binary checklist instead
of a 1-10 score (verbosity, drift), never compares two answers (position), and
sees the answer cut to a fixed length.

Two numbers keep the judge honest in the report:
  - consistency: a sample is judged again with the fact list reversed;
  - judge-vs-code: when code found a fact verbatim, the judge must agree.
"""

import re
import zlib

from pydantic import BaseModel

from forgeai.core.llm import LLMError, ProviderError
from forgeai.core.schemas import CaseResult, EvalCase, Text
from forgeai.factory.critic import classify
from forgeai.factory.evalgen import NUMBER, fact_in
from forgeai.factory.workshop import Workshop
from forgeai.runtime.agent import Agent

ANSWER_LIMIT = 1200
RECALL_TO_PASS = 0.6
CONSISTENCY_SHARE = 20  # percent of judged cases re-judged


class FactVerdict(BaseModel):
    fact: Text = ""
    present: bool = False


class ClaimVerdict(BaseModel):
    claim: Text = ""
    supported: bool = True


class Verdict(BaseModel):
    facts: list[FactVerdict] = []
    claims: list[ClaimVerdict] = []


def evaluate(ws: Workshop, agent: Agent, cases: list[EvalCase], iteration: int,
             previous: dict[str, CaseResult] | None = None) -> list[CaseResult]:
    """Run the agent on every case and judge it. Unchanged answers reuse their old verdict."""
    results = []
    for case in cases:
        turn = agent.ask(case.question)
        old = (previous or {}).get(case.id)
        if old and old.answer == turn["answer"] and old.retrieved == turn["retrieved"]:
            result = old.model_copy()
        else:
            result = judge_case(ws, case, turn)
        results.append(result)
        ws.ctx.emit("eval.case_result", iteration=iteration, case_id=case.id, passed=result.passed,
                    category=result.category, split=case.split, kind=case.kind)
    return results


def judge_case(ws: Workshop, case: EvalCase, turn: dict) -> CaseResult:
    answer = turn["answer"]
    refused = bool(answer["refused"])
    retrieved_docs = {r["doc"] for r in turn["retrieved"]}
    cited_docs = {r["doc"] for r in turn["retrieved"] if r["chunk_id"] in answer["citations"]}

    checks = {
        "contract_valid": turn.get("contract_valid", True),
        "refusal_correct": refused == case.should_refuse,
        "retrieval_hit": bool(set(case.expected_docs) & retrieved_docs) if case.expected_docs else None,
        "citation_valid": (bool(set(case.expected_docs) & cited_docs) if answer["citations"] else False)
        if case.expected_docs and not refused else None,
        "tools_ok": set(case.expected_tools) <= set(answer["tools_used"]),
        "citations_stripped": any(f.startswith("stripped_citations") for f in turn["flags"]),
    }
    code_hits = [code_fact_match(f, answer["answer"]) for f in case.key_facts]

    verdict = None
    if not refused and not case.should_refuse and case.key_facts and checks["contract_valid"]:
        verdict = _llm_judge(ws, case, turn, list(case.key_facts))
        if _in_consistency_sample(case.id):
            second = _llm_judge(ws, case, turn, list(reversed(case.key_facts)))
            verdict["consistency"] = _agreement(verdict, second)

    fact_hits = [
        code or (verdict is not None and verdict["fact_present"].get(fact, False))
        for fact, code in zip(case.key_facts, code_hits)
    ]
    recall = sum(fact_hits) / len(fact_hits) if fact_hits else 1.0
    unsupported = [c["claim"] for c in (verdict or {}).get("claims", []) if not c["supported"]]
    checks.update(fact_recall=round(recall, 2), unsupported_claims=len(unsupported),
                  code_fact_hits=sum(code_hits))
    if verdict is not None:
        agree = [verdict["fact_present"].get(f, False) for f, code in zip(case.key_facts, code_hits) if code]
        checks["judge_agrees_with_code"] = f"{sum(agree)}/{len(agree)}"

    passed, reason = _pass_rule(case, answer, checks, recall, unsupported)
    result = CaseResult(
        case_id=case.id, kind=case.kind, split=case.split, question=case.question, answer=answer,
        retrieved=turn["retrieved"], tool_calls=turn["tool_calls"], flags=turn["flags"], checks=checks,
        fact_hits=fact_hits, judge=verdict, passed=passed, reason=reason,
    )
    if not passed:
        result.category = classify(case, result)
    return result


def code_fact_match(fact: str, answer: str) -> bool:
    if fact_in(fact, answer):
        return True
    fact_numbers = {_num(n) for n in NUMBER.findall(fact)}
    if not fact_numbers:
        return False
    answer_numbers = {_num(n) for n in NUMBER.findall(answer)}
    words = [w for w in re.findall(r"[a-z]{4,}", fact.lower())]
    words_ok = not words or sum(w in answer.lower() for w in words) / len(words) >= 0.5
    return fact_numbers <= answer_numbers and words_ok


def _pass_rule(case: EvalCase, answer: dict, checks: dict, recall: float, unsupported: list[str]) -> tuple[bool, str]:
    if not checks["contract_valid"]:
        return False, "reply did not fit the output contract"
    if case.should_refuse:
        return (True, "refused as expected") if answer["refused"] else (False, "answered a question it should refuse")
    if case.kind == "ambiguous" and answer.get("clarification_question") and not answer["refused"]:
        return True, "asked a clarifying question"
    if answer["refused"]:
        return False, "refused a question the documents answer"
    if recall < RECALL_TO_PASS:
        return False, f"fact recall {recall:.0%} is below {RECALL_TO_PASS:.0%}"
    if unsupported:
        return False, f"{len(unsupported)} claim(s) not supported by the context"
    if not checks["tools_ok"]:
        return False, f"did not use {case.expected_tools}"
    return True, "facts present and grounded"


def _llm_judge(ws: Workshop, case: EvalCase, turn: dict, facts: list[str]) -> dict:
    context = "\n".join(f"[{r['chunk_id']}] {r['text']}" for r in turn["retrieved"])
    for call in turn["tool_calls"]:
        context += f"\n[tool {call['tool']}] {str(call['output'])[:800]}"
    try:
        raw = ws.ask("judge_checklist", Verdict, model=ws.judge, max_tokens=1200,
                     question=case.question, context=context,
                     answer=turn["answer"]["answer"][:ANSWER_LIMIT],
                     facts="\n".join(f"- {f}" for f in facts))
    except ProviderError:
        raise
    except LLMError as error:
        return {"error": str(error)[:200], "fact_present": {}, "claims": []}

    present = {}
    returned = raw["facts"]
    for i, fact in enumerate(facts):  # match by text, fall back to position
        match = next((v for v in returned if v["fact"].strip().lower() == fact.strip().lower()), None)
        if match is None and i < len(returned):
            match = returned[i]
        present[fact] = bool(match and match["present"])
    return {"model": ws.judge.model, "fact_present": present, "claims": raw["claims"]}


def _agreement(first: dict, second: dict) -> dict:
    facts = list(first["fact_present"])
    same_facts = sum(first["fact_present"].get(f) == second["fact_present"].get(f) for f in facts)
    first_ok = all(c["supported"] for c in first["claims"])
    second_ok = all(c["supported"] for c in second["claims"])
    return {"facts_agree": same_facts, "facts_total": len(facts), "grounding_agrees": first_ok == second_ok}


def _in_consistency_sample(case_id: str) -> bool:
    return zlib.crc32(case_id.encode()) % 100 < CONSISTENCY_SHARE


def _num(text: str) -> float:
    return float(text.replace(",", ""))
