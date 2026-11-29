"""Tool selection: the model proposes, rules can veto.

A proposal survives only if
  1. the tool exists in the registry,
  2. its requirement_ref really appears in the requirements, and
  3. the requirements contain one of the tool's signal words
     (csv_lookup instead needs an actual CSV among the documents).
Requirements on topics the readiness check marked unsupported don't count for
any of this: a gap the agent must decline can't be the reason it gets a tool.
Every acceptance and rejection is returned with a reason, so the report can
show why the weather tool did not make it onto an HR agent.
"""

import re

from pydantic import BaseModel
from rapidfuzz import fuzz

from forgeai.core.schemas import Requirements, Text, ToolRef
from forgeai.factory.workshop import Workshop
from forgeai.tools.registry import TOOLS

REF_MATCH = 80


class Proposal(BaseModel):
    name: Text
    reason: Text = ""
    requirement_ref: Text = ""


class ProposalList(BaseModel):
    tools: list[Proposal] = []


def requirements_text(req: Requirements) -> str:
    parts = [req.purpose, *req.in_scope, *req.capability_needs, *req.constraints,
             *(t.topic for t in req.must_answer), *(t.brief_quote for t in req.must_answer)]
    return "\n".join(p for p in parts if p)


def has_signal(text: str, signals: tuple[str, ...]) -> str | None:
    """Return the first signal word found at a word start ('rate' must not match 'accurate')."""
    lowered = text.lower()
    for signal in signals:
        if re.search(r"\b" + re.escape(signal), lowered):
            return signal
    return None


def ref_found(ref: str, text: str) -> bool:
    """Does a cited requirement appear in the requirements? Models often write
    'capability_needs: Calculate totals, capability_needs: ...', so strip field names
    and accept the citation if any real piece of it matches."""
    pieces = [re.sub(r"^\s*[a-z_]+:\s*", "", piece).strip() for piece in re.split(r"[,;\n]", ref or "")]
    pieces = [piece for piece in pieces if len(piece) >= 8]
    lowered = text.lower()
    return any(fuzz.partial_ratio(piece.lower(), lowered) >= REF_MATCH for piece in pieces)


def select_tools(ws: Workshop, req: Requirements, tables: dict[str, list[str]]) -> tuple[list[ToolRef], list[dict]]:
    catalogue = "\n".join(f"- {t.name}: {t.description}" for t in TOOLS.values())
    table_list = ", ".join(f"{name} ({', '.join(cols)})" for name, cols in tables.items()) or "none"
    proposals = ProposalList(**ws.ask("tool_proposal", ProposalList, requirements=req.model_dump_json(indent=1),
                                      tables=table_list, tools=catalogue)).tools
    return vet(proposals, req, tables)


def mentions_gap(text: str, gaps: list[str]) -> bool:
    """Does this text mention a topic the readiness check found the documents can't answer?"""
    lowered = text.lower()
    return any(fuzz.partial_ratio(gap.lower(), lowered) >= REF_MATCH for gap in gaps if gap.strip())


def vet(proposals: list[Proposal], req: Requirements, tables: dict[str, list[str]]) -> tuple[list[ToolRef], list[dict]]:
    # A requirement the documents can't support (e.g. "calculate customs duty") must not justify a tool.
    gaps = req.unsupported_requests
    text = "\n".join(line for line in requirements_text(req).splitlines() if not mentions_gap(line, gaps))
    accepted: dict[str, ToolRef] = {}
    decisions: list[dict] = []

    def reject(name: str, why: str) -> None:
        decisions.append({"tool": name, "accepted": False, "reason": why})

    for p in proposals:
        name = p.name.strip().lower()
        if name not in TOOLS:
            reject(p.name, "not in the tool registry")
            continue
        if name in accepted:
            continue
        if name == "csv_lookup":
            if not tables:
                reject(name, "no CSV table among the documents")
                continue
        else:
            signal = has_signal(text, TOOLS[name].signals)
            if not signal:
                reject(name, f"no requirement mentions anything this tool is for ({', '.join(TOOLS[name].signals[:4])}, ...)")
                continue
        ref = ", ".join(piece.strip() for piece in re.split(r"[,;\n]", p.requirement_ref)
                        if piece.strip() and not mentions_gap(piece, gaps))
        if not ref_found(ref, text):
            reject(name, f"its cited requirement \"{p.requirement_ref[:80]}\" is not in the requirements"
                         " the documents support")
            continue
        reason = f"needed for: {ref}" if mentions_gap(p.reason, gaps) else p.reason
        accepted[name] = ToolRef(name=name, reason=reason, requirement_ref=ref)
        decisions.append({"tool": name, "accepted": True, "reason": reason})

    if tables and "csv_lookup" not in accepted:
        ref = next((c for c in req.capability_needs
                    if has_signal(c, ("look", "find", "row", "part", "record", "list")) and not mentions_gap(c, gaps)),
                   req.purpose)
        accepted["csv_lookup"] = ToolRef(
            name="csv_lookup", requirement_ref=ref,
            reason="the documents include a table; exact row lookups beat text search for codes and numbers")
        decisions.append({"tool": "csv_lookup", "accepted": True,
                          "reason": "added by rule: a CSV is part of the knowledge base"})

    for name in TOOLS:
        if name not in accepted and not any(d["tool"] == name for d in decisions):
            decisions.append({"tool": name, "accepted": False, "reason": "not proposed; no requirement needs it"})
    return list(accepted.values()), decisions
