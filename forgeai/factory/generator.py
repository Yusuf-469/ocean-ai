"""Stage 3, the Architect: requirements -> AgentDefinition v0.

The model writes the prose sections of the system prompt. The numbers
(chunk size, top_k, thresholds) come from rules over document statistics,
because a small model guessing "top_k: 7" is not something I can defend.
The refusal list and table schema are appended by code, so the gaps found by
the readiness check can't be forgotten by the model.
"""

from pydantic import BaseModel

from forgeai.core.prompts import get_prompt
from forgeai.core.schemas import (AgentAnswer, AgentDefinition, Chunking, Knowledge, ModelSettings, PromptSections,
                                  Requirements, Retrieval, Text)
from forgeai.factory.tool_selector import select_tools
from forgeai.factory.workshop import Workshop
from forgeai.ingest.loaders import LoadedDoc
from forgeai.tools.registry import TOOLS

MAX_TOOL_STEPS = 2


class Sections(BaseModel):
    role: Text
    scope: Text
    grounding_rules: Text
    refusal_policy: Text
    style: Text


def build_definition(ws: Workshop, req: Requirements, docs: list[LoadedDoc]) -> tuple[AgentDefinition, list[dict]]:
    usable = [d for d in docs if d.record.status == "ok"]
    tables = {d.record.name: d.record.columns for d in usable if d.table is not None}

    knowledge = Knowledge(
        docs_dir="docs",
        sources=[d.record.name for d in usable],
        chunking=chunking_rule(usable),
        retrieval=retrieval_rule(usable, tables),
        tables=tables,
    )
    ws.ctx.decision(
        f"chunk size {knowledge.chunking.size}, overlap {knowledge.chunking.overlap}, top_k {knowledge.retrieval.top_k}, "
        f"bm25 weight {knowledge.retrieval.bm25_weight}",
        "set by rule from document sizes and types, not by the model",
    )

    tools, tool_decisions = select_tools(ws, req, tables)
    for d in tool_decisions:
        verb = "attached" if d["accepted"] else "rejected"
        ws.ctx.decision(f"tool {d['tool']} {verb}", d["reason"])

    drafted = Sections(**ws.ask("architect_sections", Sections, max_tokens=1400,
                                requirements=_requirements_for_prompt(req)))
    sections = PromptSections(
        role=drafted.role,
        scope=drafted.scope + _table_notes(usable),
        grounding_rules=drafted.grounding_rules,
        refusal_policy=drafted.refusal_policy + _gap_rules(req),
        style=drafted.style,
        output_format=output_format([t.name for t in tools], tables),
    )

    definition = AgentDefinition(
        version=0,
        name=req.agent_name,
        description=req.purpose,
        prompt_sections=sections,
        knowledge=knowledge,
        tools=tools,
        output_contract=AgentAnswer.model_json_schema(),
        model=ModelSettings(provider=ws.settings.agent_provider or ws.settings.provider, name=ws.settings.agent_model),
        changelog=["v0: generated from requirements"],
        provenance={
            "sections": get_prompt("architect_sections").stamp,
            "tools": get_prompt("tool_proposal").stamp,
            "protocol": get_prompt("runtime_protocol").stamp,
        },
    )
    return definition, tool_decisions


def chunking_rule(docs: list[LoadedDoc]) -> Chunking:
    prose = [d.record.chars for d in docs if d.table is None]
    average = sum(prose) / len(prose) if prose else 0
    # short policy-style documents: smaller chunks keep one rule per chunk
    if average < 8_000:
        return Chunking(size=600, overlap=100)
    if average < 40_000:
        return Chunking(size=900, overlap=150)
    return Chunking(size=1200, overlap=200)


def retrieval_rule(docs: list[LoadedDoc], tables: dict) -> Retrieval:
    many_docs = len(docs) > 1
    return Retrieval(
        top_k=6 if tables else 5,
        min_score=0.25,
        bm25_weight=0.5 if tables else 0.35,  # tables are full of codes, which keyword search matches best
        query_rewrite=False,
        per_doc_cap=4 if many_docs else 0,
    )


def output_format(tool_names: list[str], tables: dict) -> str:
    tool_text = ""
    if tool_names:
        listed = "\n".join(f"- {n}: {TOOLS[n].description} Input: {TOOLS[n].usage}" for n in tool_names)
        if tables:
            listed += "\nTables: " + "; ".join(f"{name} ({', '.join(cols)})" for name, cols in tables.items())
        tool_text = get_prompt("runtime_tools").fill(tools=listed, max_steps=MAX_TOOL_STEPS)
    return get_prompt("runtime_protocol").fill(tool_instructions=tool_text)


def _requirements_for_prompt(req: Requirements) -> str:
    supported = [t.topic for t in req.must_answer if t.coverage != "unsupported"]
    return "\n".join([
        f"Name: {req.agent_name}",
        f"Purpose: {req.purpose}",
        f"Audience: {req.audience}",
        f"Tone: {req.tone}",
        f"Topics the documents support: {'; '.join(supported)}",
        f"Topics NOT in the documents (must decline): {'; '.join(req.unsupported_requests) or 'none'}",
        f"Must refuse: {'; '.join(req.must_refuse) or 'none'}",
        f"Constraints: {'; '.join(req.constraints) or 'none'}",
        "Decisions made during intake: " + ("; ".join(f"{a.question} -> {a.answer}" for a in req.assumptions) or "none"),
    ])


def _gap_rules(req: Requirements) -> str:
    if not req.unsupported_requests:
        return ""
    gaps = "\n".join(f"- {topic}" for topic in req.unsupported_requests)
    return ("\n\nThe documents do not contain information on the following. If asked, say the documents "
            "you have don't cover it and suggest who might help, without guessing:\n" + gaps)


def _table_notes(docs: list[LoadedDoc]) -> str:
    notes = []
    for doc in docs:
        if doc.table is None:
            continue
        columns = []
        for column in doc.table.columns:
            examples = [v for v in doc.table[column].astype(str).unique()[:3] if v]
            columns.append(f"{column} (e.g. {', '.join(examples)})")
        notes.append(f"\n\nTable {doc.record.name}, {len(doc.table)} rows. Columns: " + "; ".join(columns))
    return "".join(notes)

