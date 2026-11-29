from types import SimpleNamespace

import httpx
import pytest
from openai import BadRequestError
from pydantic import BaseModel

from forgeai.core.llm import LLM, LLMError, extract_json
from forgeai.core.prompts import all_prompts, get_prompt


class Answer(BaseModel):
    value: int


def test_extract_json_survives_fences_and_thinking():
    assert extract_json('<think>hmm</think>```json\n{"a": 1}\n```') == {"a": 1}
    assert extract_json('Sure! Here it is: {"a": {"b": 2}} hope that helps') == {"a": {"b": 2}}
    with pytest.raises(ValueError):
        extract_json("no json here")


def test_one_repair_attempt_then_success():
    replies = iter(['{"value": "not a number"}', '{"value": 3}'])
    llm = LLM("fake", responder=lambda messages: next(replies))
    assert llm.chat_json([{"role": "user", "content": "x"}], Answer) == {"value": 3}


def test_two_bad_replies_raise_a_clear_error():
    llm = LLM("fake", responder=lambda messages: "nope")
    with pytest.raises(LLMError, match="invalid JSON twice"):
        llm.chat_json([{"role": "user", "content": "x"}], Answer)


def test_provider_json_rejection_is_a_bad_reply_not_an_outage():
    # Groq answers 400 when JSON mode output doesn't parse, and sends the raw reply back.
    rejected = BadRequestError("json_validate_failed", body={"failed_generation": 'Here: {"value": 2}'},
                               response=httpx.Response(400, request=httpx.Request("POST", "http://x")))
    requests = []

    def create(**request):
        requests.append(request)
        raise rejected

    llm = LLM("fake", base_url="http://localhost", api_key="unused")
    llm._client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))
    assert llm.chat_json([{"role": "user", "content": "x"}], Answer) == {"value": 2}
    assert len(requests) == 1  # not retried as if the provider were down


def test_cache_returns_the_same_reply_without_calling_again(tmp_path):
    calls = []
    traces = []

    def responder(messages):
        calls.append(1)
        return '{"value": 1}'

    llm = LLM("fake", responder=responder, cache_dir=tmp_path, on_trace=traces.append)
    message = [{"role": "user", "content": "same"}]
    llm.chat(message)
    llm.chat(message)
    assert len(calls) == 1
    assert [t["cached"] for t in traces] == [False, True]


def test_every_prompt_file_is_registered_and_asks_for_json():
    prompts = all_prompts()
    assert len(prompts) >= 15
    for prompt in prompts:
        assert prompt.role, prompt.id
        if prompt.id not in ("runtime_tools", "runtime_protocol"):
            assert "JSON" in prompt.body, f"{prompt.id} must mention JSON (Groq JSON mode requires it)"


def test_prompt_stamp_changes_with_the_text():
    prompt = get_prompt("judge_checklist")
    assert prompt.stamp.startswith("judge_checklist@v1:")
    with pytest.raises(KeyError):
        prompt.fill(question="only one of several placeholders")


def test_rate_limit_retry_waits_at_least_as_long_as_the_provider_asks():
    from forgeai.core.llm import _wait_seconds

    limited = SimpleNamespace(response=SimpleNamespace(headers={"retry-after": "20"}))
    assert _wait_seconds(limited, attempt=0) == 20
    assert _wait_seconds(limited, attempt=4) == 30  # backoff is longer by then
    assert _wait_seconds(RuntimeError("dropped"), attempt=1) == 4
