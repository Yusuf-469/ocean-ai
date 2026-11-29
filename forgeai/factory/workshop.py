"""The shared kit every factory stage works with: the run, two models, the embedder."""

from dataclasses import dataclass

from pydantic import BaseModel

from forgeai.config import Settings
from forgeai.core.llm import LLM, Responder
from forgeai.core.prompts import get_prompt
from forgeai.core.run import RunContext
from forgeai.retrieval.index import Embedder


@dataclass
class Workshop:
    ctx: RunContext
    settings: Settings
    llm: LLM  # the agent's own model: the forged agent runs on it
    factory: LLM  # writes requirements, test cases, prompt sections and patches
    judge: LLM  # a separate, larger model, used only for grading
    embedder: object

    def ask(self, prompt_id: str, schema: type[BaseModel] | None = None, *, model: LLM | None = None,
            temperature: float = 0.0, max_tokens: int = 900, **values) -> dict:
        """Fill a registered prompt, call the model in JSON mode, return the validated dict."""
        prompt = get_prompt(prompt_id)
        self.ctx.current_role = prompt.role
        return (model or self.factory).chat_json(
            [{"role": "user", "content": prompt.fill(**values)}],
            schema,
            temperature=temperature,
            max_tokens=max_tokens,
            role=prompt.role,
            prompt_id=prompt.stamp,
        )


def open_workshop(ctx: RunContext, settings: Settings, responder: Responder | None = None,
                  judge_responder: Responder | None = None, embedder=None) -> Workshop:
    common = {"base_url": settings.base_url, "api_key": settings.api_key,
              "cache_dir": settings.cache_dir / "llm", "on_trace": ctx.trace}
    return Workshop(
        ctx=ctx,
        settings=settings,
        llm=LLM(settings.agent_model, responder=responder, base_url=settings.agent_base_url,
                api_key=settings.agent_api_key, reasoning_effort=settings.agent_reasoning,
                cache_dir=common["cache_dir"], on_trace=ctx.trace),
        factory=LLM(settings.factory_model or settings.agent_model, responder=responder,
                    reasoning_effort=settings.reasoning_effort, **common),
        judge=LLM(settings.judge_model, responder=judge_responder or responder, **common),
        embedder=embedder or Embedder(settings.embed_model),
    )
