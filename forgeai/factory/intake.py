"""Stage 1, the Interviewer: inventory the documents, ask up to five questions, write requirements.

In interactive mode the requester answers in the terminal (or the web form)
and can skip any question. In --auto mode, and for every skipped question,
the model answers from the documents or picks a conservative default, and
each of those answers is recorded as an assumption that the report shows.
"""

import re
from typing import Callable

from pydantic import BaseModel
from rapidfuzz import fuzz

from forgeai.core.schemas import Assumption, Requirements, Text, TextList, Topic
from forgeai.factory.workshop import Workshop
from forgeai.ingest.loaders import LoadedDoc
from forgeai.retrieval.index import HybridIndex

MAX_QUESTIONS = 5
QUOTE_MATCH = 85  # brief quotes are short, so allow small wording slips


class Question(BaseModel):
    id: Text
    text: Text
    why: Text = ""


class QuestionList(BaseModel):
    questions: list[Question] = []


class AutoAnswer(BaseModel):
    id: Text
    answer: Text
    basis: Text = ""


class AutoAnswerList(BaseModel):
    answers: list[AutoAnswer] = []


class TopicDraft(BaseModel):
    topic: Text
    brief_quote: Text = ""


class RequirementsDraft(BaseModel):
    agent_name: Text
    purpose: Text
    audience: Text = "staff"
    tone: Text = "clear and concise"
    in_scope: TextList = []
    out_of_scope: TextList = []
    must_answer: list[TopicDraft] = []
    must_refuse: TextList = []
    constraints: TextList = []
    capability_needs: TextList = []


def inventory_text(docs: list[LoadedDoc]) -> str:
    lines = []
    for doc in docs:
        r = doc.record
        size = f"{r.rows} rows, columns: {', '.join(r.columns)}" if r.rows else f"{r.pages} page(s), {r.chars} chars"
        status = "" if r.status == "ok" else f" [{r.status}: {r.detail}]"
        headings = f"; headings: {' | '.join(r.headings[:8])}" if r.headings else ""
        lines.append(f"- {r.name} ({r.kind}, {size}){status}{headings}")
    return "\n".join(lines)


def run_intake(ws: Workshop, brief: str, docs: list[LoadedDoc], index: HybridIndex,
               ask_user: Callable[[Question], str] | None = None) -> Requirements:
    inventory = inventory_text(docs)
    samples = _samples(index)

    found = ws.ask("interviewer_questions", QuestionList, brief=brief, inventory=inventory, samples=samples)
    questions = [Question(**q) for q in found["questions"]][:MAX_QUESTIONS]
    ws.ctx.emit("intake.questions", questions=[q.model_dump() for q in questions])
    ws.ctx.log(f"interviewer asked {len(questions)} question(s)")

    assumptions = []
    unanswered = []
    for q in questions:
        reply = ask_user(q).strip() if ask_user else ""
        if reply:
            assumptions.append(Assumption(question=q.text, answer=reply, answered_by="user", basis="requester"))
        else:
            unanswered.append(q)
    if unanswered:
        assumptions += _auto_answer(ws, brief, unanswered, index)

    clarifications = "\n".join(f"- {a.question} -> {a.answer}" for a in assumptions) or "(none)"
    draft = RequirementsDraft(**ws.ask("requirements_draft", RequirementsDraft, max_tokens=1400,
                                       brief=brief, clarifications=clarifications, inventory=inventory))

    requirements = Requirements(
        **draft.model_dump(exclude={"must_answer"}),
        must_answer=[Topic(topic=t.topic, brief_quote=t.brief_quote) for t in draft.must_answer],
        assumptions=assumptions,
    )
    requirements.risks += _check_topics_against_brief(requirements, brief)
    for doc in docs:
        if doc.record.status != "ok":
            requirements.risks.append(f"{doc.record.name} was {doc.record.status}: {doc.record.detail}")
    return requirements


def _auto_answer(ws: Workshop, brief: str, questions: list[Question], index: HybridIndex) -> list[Assumption]:
    excerpts = []
    for q in questions:
        for hit in index.search(q.text, top_k=2):
            excerpts.append(f'<excerpt id="{hit.chunk.id}">{hit.chunk.text[:600]}</excerpt>')
    listing = "\n".join(f"{q.id}: {q.text}" for q in questions)
    reply = ws.ask("interviewer_autoanswer", AutoAnswerList, max_tokens=1200,
                   brief=brief, questions=listing, excerpts="\n".join(dict.fromkeys(excerpts)))
    by_id = {a["id"]: a for a in reply["answers"]}

    out = []
    for q in questions:
        answer = by_id.get(q.id)
        if answer:
            out.append(Assumption(question=q.text, answer=answer["answer"], answered_by="auto", basis=answer["basis"]))
        else:
            out.append(Assumption(question=q.text, answer="(left open; the agent will stay conservative)",
                                  answered_by="auto", basis="default: the model gave no answer"))
    ws.ctx.log(f"decided {len(out)} question(s) without the requester; listed as assumptions")
    return out


def _check_topics_against_brief(requirements: Requirements, brief: str) -> list[str]:
    """Two cheap checks that the topic list really came from the brief.

    1. Each topic's quote must appear in the brief (the model can invent quotes).
    2. Each sentence of the brief that asks for something should map to a topic,
       otherwise a request (often the one the documents can't support) was dropped.
    """
    risks = []
    lowered = brief.lower()
    for topic in requirements.must_answer:
        if topic.brief_quote and fuzz.partial_ratio(topic.brief_quote.lower(), lowered) < QUOTE_MATCH:
            risks.append(f"topic '{topic.topic}' quoted words that are not in the brief")
            topic.brief_quote = ""

    asks = re.compile(r"\b(answer|cover|tell|explain|find|help|handle|work out|calculate|check|give|show|list)\b", re.I)
    for sentence in re.split(r"(?<=[.!?])\s+", brief.strip()):
        if not asks.search(sentence):
            continue
        mapped = any(
            t.brief_quote and fuzz.partial_ratio(t.brief_quote.lower(), sentence.lower()) >= QUOTE_MATCH
            for t in requirements.must_answer
        ) or any(  # a "must not" sentence is covered by the refusal list, not by a topic
            fuzz.partial_ratio(item.lower(), sentence.lower()) >= QUOTE_MATCH
            for item in requirements.must_refuse + requirements.constraints if item
        )
        if not mapped:
            risks.append(f"brief sentence not mapped to any topic: \"{sentence.strip()[:160]}\"")
    return risks


def _samples(index: HybridIndex, per_doc: int = 1, length: int = 350) -> str:
    seen: dict[str, int] = {}
    out = []
    for chunk in index.chunks:
        if seen.get(chunk.doc, 0) < per_doc:
            seen[chunk.doc] = seen.get(chunk.doc, 0) + 1
            out.append(f"[{chunk.doc}] {chunk.text[:length]}")
    return "\n\n".join(out)
