"""The generic runner. It loads any agent definition and answers questions with it.

There is no domain code here: the HR agent, the procurement agent and the
unseen review agent all run through this one class. What the model is allowed
to do is enforced in code as well as in the prompt:
  - if retrieval finds nothing close enough and no tool applies, it refuses
    without asking the model at all;
  - only the definition's own tools can run, at most MAX_TOOL_STEPS times;
  - citations are checked against what was actually retrieved;
  - the reply must fit the output contract, or it becomes a contract error.
"""

import json
from datetime import date
from pathlib import Path

from pydantic import ValidationError

from forgeai.core.llm import LLM, LLMError, ProviderError, extract_json
from forgeai.core.prompts import get_prompt
from forgeai.core.schemas import AgentAnswer, AgentDefinition
from forgeai.ingest.chunking import chunk_docs
from forgeai.ingest.loaders import load_folder, usable
from forgeai.retrieval.index import HybridIndex, Hit
from forgeai.tools.registry import TOOLS, run_tool

MAX_TOOL_STEPS = 2
EXCERPT_CHARS = 1500


class Agent:
    def __init__(self, definition: AgentDefinition, docs_dir: Path, llm: LLM, embedder, today: date | None = None):
        self.definition = definition
        self.llm = llm
        self.today = today
        docs = [d for d in usable(load_folder(docs_dir)) if d.record.name in definition.knowledge.sources]
        self.tables = {d.record.name: d.table for d in docs if d.table is not None}
        self.index = HybridIndex(chunk_docs(docs, definition.knowledge.chunking), embedder)
        self.tool_names = [t.name for t in definition.tools]
        self.functions = [TOOLS[n].as_function(self._note(n)) for n in self.tool_names if n in TOOLS]
        self.system_prompt = definition.system_prompt()

    def _note(self, tool: str) -> str:
        """Tell the model what its tables actually hold, so it stops searching them for terms and policies."""
        if tool != "csv_lookup" or not self.tables:
            return ""
        tables = "; ".join(f"{name} ({', '.join(map(str, t.columns))})" for name, t in self.tables.items())
        return (f"This agent's tables and their only columns: {tables}. Anything else (policies, terms, fees, "
                "procedures) is in the document passages, not in a table: answer it from the passages.")

    @classmethod
    def from_file(cls, path: Path, llm: LLM, embedder) -> "Agent":
        definition = AgentDefinition.model_validate_json(path.read_text(encoding="utf-8"))
        return cls(definition, path.parent / definition.knowledge.docs_dir, llm, embedder)

    # ---- one question ---------------------------------------------------------

    def ask(self, question: str, history: list[dict] | None = None) -> dict:
        settings = self.definition.knowledge.retrieval
        hits = self._retrieve(question)
        turn = {"retrieved": [_hit_record(h) for h in hits], "tool_calls": [], "flags": []}

        best = max((h.dense for h in hits), default=0.0)
        if best < settings.min_score and not self.tool_names:
            turn["flags"].append(f"refused_by_guard: best match {best:.2f} < min_score {settings.min_score}")
            # name the documents, not the purpose: the purpose can mention gaps the agent must decline
            covered = ", ".join(Path(s).stem.replace("_", " ") for s in self.definition.knowledge.sources)
            return self._finish(turn, AgentAnswer(
                answer="I can't find anything about that in the documents I was given, so I won't guess. "
                       f"I can help with questions the documents cover: {covered}.",
                refused=True, refusal_reason="no relevant document passage", citations=[]))

        messages = [{"role": "system", "content": self.system_prompt}]
        for past in (history or [])[-6:]:
            messages.append({"role": past["role"], "content": past["content"]})
        messages.append({"role": "user", "content": _user_message(question, hits)})

        try:
            answer = self._loop(messages, turn)
        except ProviderError:
            raise  # an outage is not the agent's fault; let the stage fail and be resumed
        except LLMError as error:
            turn["flags"].append(f"contract_error: {error}")
            turn["contract_valid"] = False
            return self._finish(turn, AgentAnswer(
                answer="Sorry, I couldn't produce a valid answer. Please try rephrasing.",
                refused=True, refusal_reason="model did not follow the output contract"))
        return self._finish(turn, answer)

    def _retrieve(self, question: str) -> list[Hit]:
        r = self.definition.knowledge.retrieval
        hits = self.index.search(question, r.top_k, r.bm25_weight, r.per_doc_cap)
        if r.query_rewrite:
            prompt = get_prompt("query_rewrite")
            try:
                rewritten = self.llm.chat_json([{"role": "user", "content": prompt.fill(question=question)}],
                                               max_tokens=100, role="Agent", prompt_id=prompt.stamp).get("query", "")
            except ProviderError:
                raise
            except LLMError:
                rewritten = ""
            if rewritten:
                merged = {h.chunk.id: h for h in hits}
                for h in self.index.search(rewritten, r.top_k, r.bm25_weight, r.per_doc_cap):
                    if h.chunk.id not in merged or h.score > merged[h.chunk.id].score:
                        merged[h.chunk.id] = h
                hits = sorted(merged.values(), key=lambda h: h.score, reverse=True)[: r.top_k]
        return hits

    def _next_reply(self, messages: list[dict], allow_tools: bool) -> dict:
        """Native tool calling when the agent has tools; the JSON action format when the
        provider rejects that turn or the model answers in something other than JSON."""
        model = self.definition.model
        if allow_tools and self.tool_names:
            native = self.llm.chat_tools(messages, self.functions,
                                         temperature=model.temperature, max_tokens=model.max_tokens,
                                         role="Agent", prompt_id="agent-tools")
            if native and "tool" in native:
                return {"action": "tool", "tool": native["tool"], "input": native["input"]}
            if native:
                try:
                    return extract_json(native["text"])
                except ValueError:
                    pass
        return self.llm.chat_json(messages, temperature=model.temperature, max_tokens=model.max_tokens,
                                  role="Agent", prompt_id="agent")

    def _loop(self, messages: list[dict], turn: dict) -> AgentAnswer:
        for step in range(MAX_TOOL_STEPS + 2):
            reply = self._next_reply(messages, allow_tools=len(turn["tool_calls"]) < MAX_TOOL_STEPS)
            wants_tool = reply.get("action") == "tool" or ("tool" in reply and "answer" not in reply)
            if wants_tool and len(turn["tool_calls"]) < MAX_TOOL_STEPS:
                name = str(reply.get("tool", ""))
                result = run_tool(name, reply.get("input") or {}, {"tables": self.tables, "today": self.today},
                                  self.tool_names)
                turn["tool_calls"].append({"tool": name, "input": reply.get("input"), "output": result})
                # an empty lookup usually means the fact is in the passages, not the table; say so
                empty = ("No rows matched. If the table doesn't hold this, answer from the document passages "
                         "instead of saying nothing was found.\n") if result.get("matched") == 0 else ""
                messages += [
                    {"role": "assistant", "content": json.dumps(reply)},
                    {"role": "user", "content": f"Tool result from {name}:\n{json.dumps(result, default=str)[:3000]}\n"
                                                f"{empty}Call another tool or give your answer as JSON."},
                ]
                continue
            if wants_tool:
                messages += [{"role": "assistant", "content": json.dumps(reply)},
                             {"role": "user", "content": "No more tool calls are allowed. Give your final answer JSON now."}]
                continue
            return self._to_contract(reply, messages)
        raise LLMError("the model kept asking for tools and never answered")

    def _to_contract(self, reply: dict, messages: list[dict]) -> AgentAnswer:
        reply = {k: v for k, v in reply.items() if k in AgentAnswer.model_fields and k != "tools_used"}
        try:
            return AgentAnswer.model_validate(reply)
        except ValidationError as error:
            fixed = self.llm.chat_json(
                messages + [{"role": "assistant", "content": json.dumps(reply)},
                            {"role": "user", "content": f"That JSON does not match the required fields: {error}. "
                                                        "Send the corrected answer JSON."}],
                max_tokens=self.definition.model.max_tokens, role="Agent", prompt_id="agent-repair")
            fixed = {k: v for k, v in fixed.items() if k in AgentAnswer.model_fields and k != "tools_used"}
            try:
                return AgentAnswer.model_validate(fixed)
            except ValidationError as second:
                raise LLMError(f"answer did not match the output contract twice: {second}") from second

    def _finish(self, turn: dict, answer: AgentAnswer) -> dict:
        retrieved_ids = {r["chunk_id"] for r in turn["retrieved"]}
        bad = [c for c in answer.citations if c not in retrieved_ids]
        if bad:
            turn["flags"].append(f"stripped_citations: {bad}")
            answer.citations = [c for c in answer.citations if c in retrieved_ids]
        answer.tools_used = [c["tool"] for c in turn["tool_calls"] if "error" not in c["output"]]
        if not answer.refused and not answer.citations and not answer.tools_used:
            turn["flags"].append("uncited_answer")
        turn.setdefault("contract_valid", True)
        turn["answer"] = answer.model_dump()
        return turn


def _user_message(question: str, hits: list[Hit]) -> str:
    excerpts = "\n".join(
        f'<excerpt id="{h.chunk.id}" source="{h.chunk.doc}{", " + h.chunk.location if h.chunk.location else ""}">\n'
        f"{h.chunk.text[:EXCERPT_CHARS]}\n</excerpt>"
        for h in hits
    )
    return f"Document excerpts:\n{excerpts or '(none found)'}\n\nQuestion: {question}"


def _hit_record(hit: Hit) -> dict:
    return {**hit.as_dict(), "text": hit.chunk.text[:600]}
