from pathlib import Path

import pytest

from forgeai.config import Settings
from forgeai.core.run import RunContext
from forgeai.factory.workshop import open_workshop
from forgeai.retrieval.index import HashEmbedder
from tests.fakes import FakeModel

DEMOS = Path(__file__).resolve().parent.parent / "demos"


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(provider="fake", base_url="", api_key="", agent_model="fake-agent", judge_model="fake-judge",
                    embed_model="hash", cache_dir=tmp_path / "cache")


@pytest.fixture
def workshop(tmp_path, settings):
    ctx = RunContext(tmp_path / "run", echo=False)
    return open_workshop(ctx, settings, responder=FakeModel(), embedder=HashEmbedder())
