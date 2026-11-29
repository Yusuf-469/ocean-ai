"""Stage 2, the data readiness check: can the documents actually answer each topic?

The model grades each topic and must back a "supported" grade with a sentence
copied from a retrieved excerpt. Code then checks that sentence really is in
that excerpt. If it isn't, the grade is downgraded to unsupported, because a
guard that hallucinates coverage is worse than no guard.
"""

import re

from pydantic import BaseModel
from rapidfuzz import fuzz

from forgeai.core.schemas import Evidence, Requirements, Text
from forgeai.factory.tool_selector import has_signal
from forgeai.factory.workshop import Workshop
from forgeai.ingest.loaders import LoadedDoc
from forgeai.retrieval.index import HybridIndex

QUOTE_MATCH = 90
NUMBERS = re.compile(r"\d+(?:\.\d+)?")
COMPUTED = ("total", "calculat", "work out", "sum of", "compute", "add up")
EXCERPTS_PER_TOPIC = 4


class NothingToBuild(RuntimeError):
    """Raised when no requested topic is supported by the documents."""


class Grade(BaseModel):
    coverage: Text = "unsupported"
    chunk_id: Text = ""
    quote: Text = ""
    note: Text = ""


def check_groundability(ws: Workshop, requirements: Requirements, docs: list[LoadedDoc],
                        index: HybridIndex) -> dict:
    for topic in requirements.must_answer:
        query = f"{topic.topic} {topic.brief_quote}".strip()
        if has_signal(query, COMPUTED):
            # "order totals" is never written in a document; it is computed from values that are
            topic.coverage = "partial"
            topic.note = "a calculation: inputs come from the documents, the calculator does the arithmetic"
            requirements.capability_needs.append(topic.brief_quote or topic.topic)
            ws.ctx.log(f"computed    {topic.topic}")
            continue
        hits = index.search(query, top_k=EXCERPTS_PER_TOPIC, per_doc_cap=2)
        excerpts = "\n".join(f'<excerpt id="{h.chunk.id}">\n{h.chunk.text}\n</excerpt>' for h in hits)
        grade = Grade(**ws.ask("groundability_grade", Grade, topic=topic.topic,
                               brief_quote=topic.brief_quote or topic.topic, excerpts=excerpts))
        coverage = grade.coverage if grade.coverage in ("supported", "partial", "unsupported") else "unsupported"

        if coverage != "unsupported":
            chunk = index.by_id.get(grade.chunk_id)
            if chunk is None or not quote_in(grade.quote, chunk.text):
                chunk = _chunk_containing(grade.quote, hits)  # right quote, wrong id is still evidence
            if chunk is not None:
                topic.evidence = [Evidence(doc=chunk.doc, chunk_id=chunk.id, quote=grade.quote, verified=True)]
            else:
                ws.ctx.decision(f"downgraded '{topic.topic}' to unsupported",
                                "the quoted evidence was not found in the cited excerpt")
                grade.note = f"model claimed {coverage}, but its quote could not be found in the documents"
                coverage = "unsupported"
        topic.coverage = coverage
        topic.note = grade.note
        ws.ctx.log(f"{coverage:<11} {topic.topic}")

    unsupported = [t.topic for t in requirements.must_answer if t.coverage == "unsupported"]
    requirements.unsupported_requests = unsupported
    for topic in unsupported:
        ws.ctx.decision(f"gap: {topic}",
                        "no document covers this, so the agent will decline it instead of guessing")

    if len(unsupported) == len(requirements.must_answer):
        raise NothingToBuild(
            "None of the requested topics are covered by the documents, so building an agent would only "
            "produce guesses. See data_readiness.json for what each topic was checked against."
        )
    return readiness_report(requirements, docs)


def readiness_report(requirements: Requirements, docs: list[LoadedDoc]) -> dict:
    counts = {"supported": 0, "partial": 0, "unsupported": 0}
    for topic in requirements.must_answer:
        counts[topic.coverage] += 1
    return {
        "documents": [d.record.model_dump() for d in docs],
        "topics": [t.model_dump() for t in requirements.must_answer],
        "summary": {
            "documents_ok": sum(d.record.status == "ok" for d in docs),
            "documents_total": len(docs),
            **counts,
        },
        "gaps": requirements.unsupported_requests,
    }


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def quote_in(quote: str, text: str) -> bool:
    """Near-verbatim match, and every number in the quote must be in the text exactly.
    Fuzzy matching alone would accept "15 days" as evidence for "5 days"."""
    quote, text = _normalise(quote), _normalise(text)
    if len(quote) < 8 or fuzz.partial_ratio(quote, text) < QUOTE_MATCH:
        return False
    return set(NUMBERS.findall(quote)) <= set(NUMBERS.findall(text))


def _chunk_containing(quote: str, hits):
    for hit in hits:
        if quote_in(quote, hit.chunk.text):
            return hit.chunk
    return None
