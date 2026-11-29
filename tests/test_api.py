from types import SimpleNamespace

from fastapi.testclient import TestClient

import api.app as server
from forgeai.core.llm import ProviderError


def test_chat_says_which_model_is_down_instead_of_a_bare_500(monkeypatch):
    def unreachable(question, history):
        raise ProviderError("connection refused")

    agent = SimpleNamespace(ask=unreachable, llm=SimpleNamespace(model="llama3.1:8b"))
    monkeypatch.setattr(server, "load_agent", lambda run_id: agent)
    response = TestClient(server.app).post("/api/agents/hr/chat", json={"question": "leave?"})
    assert response.status_code == 503
    assert "llama3.1:8b" in response.json()["detail"] and "Ollama" in response.json()["detail"]
