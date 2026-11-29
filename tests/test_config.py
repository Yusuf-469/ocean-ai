from forgeai.config import load_settings


def test_agent_can_run_on_ollama_while_factory_and_judge_stay_on_groq(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.setenv("AGENT_PROVIDER", "ollama")
    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("OLLAMA_AGENT_MODEL", "llama3.1:8b")
    s = load_settings()
    assert (s.agent_provider, s.agent_model, s.agent_api_key, s.agent_reasoning) == ("ollama", "llama3.1:8b", "ollama", "")
    assert s.agent_base_url.startswith("http://localhost:11434")
    assert (s.provider, s.api_key, s.reasoning_effort) == ("groq", "test-key", "low")


def test_agent_follows_the_main_provider_by_default(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "groq")
    monkeypatch.delenv("AGENT_PROVIDER", raising=False)
    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("AGENT_MODEL", "openai/gpt-oss-20b")
    s = load_settings()
    assert (s.agent_provider, s.agent_base_url, s.agent_api_key) == ("groq", s.base_url, "test-key")
