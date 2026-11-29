"""Settings come from the environment (and .env). Nothing else reads os.environ."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

# quiet the embedding library: no progress bars or Windows symlink warnings in run logs
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")

PROVIDERS = {
    "groq": "https://api.groq.com/openai/v1",
    "ollama": os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
}


@dataclass(frozen=True)
class Settings:
    provider: str  # the factory and the judge run here
    base_url: str
    api_key: str
    agent_model: str
    judge_model: str
    embed_model: str
    cache_dir: Path
    factory_model: str = ""  # writes requirements, tests and patches; empty = the agent model
    reasoning_effort: str = ""  # for the factory model; empty = provider default
    # the agent may run on its own provider (e.g. local Ollama, so it isn't held to Groq's daily quota)
    agent_provider: str = ""
    agent_base_url: str = ""
    agent_api_key: str = ""
    agent_reasoning: str = ""


def _endpoint(provider: str) -> tuple[str, str]:
    if provider not in PROVIDERS:
        raise SystemExit(f"providers must be one of {sorted(PROVIDERS)}, got '{provider}'")
    if provider == "ollama":
        return PROVIDERS["ollama"], "ollama"  # the endpoint ignores the key, the client library insists on one
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        raise SystemExit("GROQ_API_KEY is empty. Add it to .env, or set LLM_PROVIDER=ollama.")
    return PROVIDERS["groq"], api_key


def _agent_model(provider: str) -> str:
    if provider == "groq":
        return os.getenv("AGENT_MODEL", "openai/gpt-oss-20b")
    return os.getenv("OLLAMA_AGENT_MODEL", "qwen3:8b")  # graded demos; llama3.1:8b misused tools


def _reasoning(provider: str) -> str:
    # gpt-oss on Groq: reasoning tokens count against the quota, so keep them low
    return os.getenv("REASONING_EFFORT", "low") if provider == "groq" else ""


def load_settings() -> Settings:
    provider = os.getenv("LLM_PROVIDER", "groq").lower()
    agent_provider = os.getenv("AGENT_PROVIDER", provider).lower()
    base_url, api_key = _endpoint(provider)
    agent_base_url, agent_api_key = _endpoint(agent_provider)

    if provider == "groq":
        # a separate factory model also has its own free-tier daily token quota
        factory = os.getenv("FACTORY_MODEL", "openai/gpt-oss-120b")
        judge = os.getenv("JUDGE_MODEL", "qwen/qwen3.8-27b")
    else:
        factory = os.getenv("OLLAMA_FACTORY_MODEL", _agent_model("ollama"))
        judge = os.getenv("OLLAMA_JUDGE_MODEL", "qwen2.5:7b")

    return Settings(
        provider=provider,
        base_url=base_url,
        api_key=api_key,
        agent_model=_agent_model(agent_provider),
        judge_model=judge,
        factory_model=factory,
        reasoning_effort=_reasoning(provider),
        agent_provider=agent_provider,
        agent_base_url=agent_base_url,
        agent_api_key=agent_api_key,
        agent_reasoning=_reasoning(agent_provider),
        embed_model=os.getenv("EMBED_MODEL", "sentence-transformers/all-MiniLM-L6-v2"),
        cache_dir=Path(os.getenv("FORGE_CACHE", ROOT / ".cache")),
    )
