"""A terminal chat with any forged agent."""

from pathlib import Path

from forgeai.config import Settings
from forgeai.core.llm import LLM
from forgeai.retrieval.index import Embedder
from forgeai.runtime.agent import Agent


def chat_loop(target: Path, settings: Settings) -> int:
    path = target / "agent.json" if target.is_dir() else target
    if not path.exists():
        print(f"No agent definition at {path}")
        return 2
    llm = LLM(settings.agent_model, base_url=settings.agent_base_url, api_key=settings.agent_api_key,
              cache_dir=settings.cache_dir / "llm", reasoning_effort=settings.agent_reasoning)
    agent = Agent.from_file(path, llm, Embedder(settings.embed_model))
    d = agent.definition
    print(f"{d.name} (v{d.version}) - {d.description}")
    print(f"Tools: {', '.join(agent.tool_names) or 'none'}. Type 'quit' to leave.\n")

    history: list[dict] = []
    while True:
        try:
            question = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return 0
        if question.lower() in ("quit", "exit", "q"):
            return 0
        if not question:
            continue
        turn = agent.ask(question, history)
        answer = turn["answer"]
        print(f"\nagent> {answer['answer']}")
        if answer.get("clarification_question"):
            print(f"       ({answer['clarification_question']})")
        for call in turn["tool_calls"]:
            print(f"       [tool {call['tool']} {call['input']}]")
        if answer["citations"]:
            sources = {r["chunk_id"]: r for r in turn["retrieved"]}
            print("       sources: " + "; ".join(
                f"{c} ({sources[c]['location'] or sources[c]['doc']})" for c in answer["citations"]))
        if answer["refused"]:
            print(f"       (declined: {answer.get('refusal_reason') or 'out of scope'})")
        print()
        history += [{"role": "user", "content": question}, {"role": "assistant", "content": answer["answer"]}]
