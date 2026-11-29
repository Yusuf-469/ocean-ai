"""Stage 6b, the Repairer: one targeted patch per iteration, picked from a fixed menu.

Parameter patches are plain code (top_k + 2, lower the refusal threshold, ...).
Prompt patches rewrite exactly one section of the system prompt, given the
failing cases. Nothing regenerates the whole agent, so every score change in
the iteration log has one cause.
"""

from collections import Counter
from typing import Callable

from pydantic import BaseModel

from forgeai.core.schemas import AgentDefinition, CaseResult, Patch, Text
from forgeai.factory.workshop import Workshop

PatchFn = Callable[[Workshop, AgentDefinition, list[CaseResult]], Patch | None]


class SectionRewrite(BaseModel):
    text: Text
    change: Text = ""


def patch_label(patch) -> str:
    """Parameter patches read as old -> new; prompt rewrites are too long for that, so name them."""
    if patch.field.startswith("prompt_sections."):
        return f"rewrote {patch.field.split('.')[-1].replace('_', ' ')} section"
    return f"{patch.field.split('.')[-1]}: {patch.old} -> {patch.new}"


def dominant_categories(failures: list[CaseResult]) -> list[str]:
    counts = Counter(r.category for r in failures if r.category and r.category != "test_defect")
    return [category for category, _ in counts.most_common()]


def candidates_for(category: str, failures: list[CaseResult]) -> list[tuple[str, PatchFn]]:
    """Ordered patch options for a category. Each has a stable name so it is tried only once."""
    if category == "retrieval_miss":
        multi = any(r.kind == "multi_doc" for r in failures)
        options = [("top_k+2", _top_k), ("query_rewrite", _query_rewrite)]
        if multi:
            options.insert(1, ("per_doc_cap=2", _per_doc_cap))
        return options + [("bm25_weight", _bm25), ("smaller_chunks", _smaller_chunks)]
    if category == "wrong_refusal":
        over = sum(r.checks.get("refusal_direction") == "over" for r in failures)
        under = sum(r.checks.get("refusal_direction") == "under" for r in failures)
        if over >= under:
            return [("min_score-0.08", _lower_threshold), ("rewrite:scope", _section("scope"))]
        return [("rewrite:refusal_policy", _section("refusal_policy")), ("min_score+0.07", _raise_threshold)]
    if category == "hallucination":
        return [("rewrite:grounding_rules", _section("grounding_rules")), ("temperature=0", _cool)]
    return [("rewrite:style", _section("style")), ("rewrite:grounding_rules", _section("grounding_rules"))]


# ---- parameter patches --------------------------------------------------------


def _set(definition: AgentDefinition, path: str, value, category: str, rationale: str,
         failures: list[CaseResult]) -> Patch:
    owner = definition
    *parents, leaf = path.split(".")
    for name in parents:
        owner = getattr(owner, name)
    old = getattr(owner, leaf)
    setattr(owner, leaf, value)
    return Patch(category=category, field=path, old=str(old), new=str(value), rationale=rationale,
                 targets=[r.case_id for r in failures])


def _top_k(ws, d, failures):
    r = d.knowledge.retrieval
    if r.top_k >= 10:
        return None
    return _set(d, "knowledge.retrieval.top_k", r.top_k + 2, "retrieval_miss",
                "expected documents were missing from the retrieved excerpts; widen the net", failures)


def _per_doc_cap(ws, d, failures):
    return _set(d, "knowledge.retrieval.per_doc_cap", 2, "retrieval_miss",
                "multi-document questions lost one source to the other; cap excerpts per document", failures)


def _query_rewrite(ws, d, failures):
    if d.knowledge.retrieval.query_rewrite:
        return None
    return _set(d, "knowledge.retrieval.query_rewrite", True, "retrieval_miss",
                "users phrase things differently from the documents; add a rewritten search query", failures)


def _bm25(ws, d, failures):
    r = d.knowledge.retrieval
    new = round(0.25 if r.bm25_weight >= 0.45 else r.bm25_weight + 0.2, 2)
    return _set(d, "knowledge.retrieval.bm25_weight", new, "retrieval_miss",
                "shift the keyword/semantic balance of hybrid search", failures)


def _smaller_chunks(ws, d, failures):
    c = d.knowledge.chunking
    if c.size <= 400:
        return None
    return _set(d, "knowledge.chunking.size", int(c.size * 0.7), "retrieval_miss",
                "chunks mix several rules, which dilutes their match; split them smaller", failures)


def _lower_threshold(ws, d, failures):
    r = d.knowledge.retrieval
    if r.min_score <= 0.12:
        return None
    return _set(d, "knowledge.retrieval.min_score", round(r.min_score - 0.08, 2), "wrong_refusal",
                "the refusal guard blocked questions whose answer was retrieved; lower its threshold", failures)


def _raise_threshold(ws, d, failures):
    r = d.knowledge.retrieval
    return _set(d, "knowledge.retrieval.min_score", round(r.min_score + 0.07, 2), "wrong_refusal",
                "off-topic questions got through; make the refusal guard stricter", failures)


def _cool(ws, d, failures):
    if d.model.temperature == 0:
        return None
    return _set(d, "model.temperature", 0.0, "hallucination", "remove sampling randomness", failures)


# ---- prompt patches -----------------------------------------------------------


def _section(name: str) -> PatchFn:
    def patch(ws: Workshop, d: AgentDefinition, failures: list[CaseResult]) -> Patch | None:
        current = getattr(d.prompt_sections, name)
        examples = "\n".join(
            f"- [{r.category}] Q: {r.question[:200]}\n  agent said: {r.answer['answer'][:200]}\n  problem: {r.reason}"
            for r in failures[:8]
        )
        out = SectionRewrite(**ws.ask("repairer_section", SectionRewrite, max_tokens=700,
                                      section=name, current=current, failures=examples))
        if not out.text.strip() or out.text.strip() == current.strip():
            return None
        new_text = out.text.strip()
        if name == "refusal_policy" and "do not contain information on the following" in current:
            new_text += current[current.index("\n\nThe documents do not contain"):]  # keep the gap list
        category = failures[0].category or "prompt_defect"
        return _set(d, f"prompt_sections.{name}", new_text, category,
                    out.change or f"rewrote the {name} section for the failing cases", failures)

    return patch
