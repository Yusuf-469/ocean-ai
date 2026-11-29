"""One small client for every model call in ForgeAI.

Groq and Ollama both speak the OpenAI chat API, so switching provider is a
base URL change. On top of the raw call this adds the things a small, flaky
model needs: retries, a disk cache, JSON extraction with one repair attempt,
and a trace line per call so a run can report its own cost.
"""

import hashlib
import json
import re
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Callable

from pydantic import BaseModel, ValidationError

THINK_BLOCK = re.compile(r"<think>.*?</think>", re.DOTALL)
MAX_ATTEMPTS = 6  # with the waits below, ~90s: enough to outlast a per-minute token limit


class LLMError(RuntimeError):
    """The model answered, but not with something usable (e.g. invalid JSON twice)."""


class ProviderError(LLMError):
    """The model could not be reached at all. Never score this as an agent failure."""


# A responder takes the message list and returns the reply text. Tests pass a
# plain function instead of talking to a server.
Responder = Callable[[list[dict]], str]


class LLM:
    def __init__(
        self,
        model: str,
        *,
        base_url: str = "",
        api_key: str = "",
        cache_dir: Path | None = None,
        reasoning_effort: str = "",
        responder: Responder | None = None,
        on_trace: Callable[[dict], None] | None = None,
    ):
        self.model = model
        self.cache_dir = cache_dir
        # reasoning models count thinking against max_tokens and the rate limit; "low" keeps both in check
        self.reasoning_effort = reasoning_effort
        self.on_trace = on_trace
        self._responder = responder
        self._client = None
        if responder is None:
            from openai import OpenAI

            self._client = OpenAI(base_url=base_url, api_key=api_key, timeout=120, max_retries=0)

    # ---- plain text -------------------------------------------------------

    def chat(
        self,
        messages: list[dict],
        *,
        temperature: float = 0.0,
        max_tokens: int = 800,
        json_mode: bool = False,
        role: str = "",
        prompt_id: str = "",
    ) -> str:
        params = {"temperature": temperature, "max_tokens": max_tokens, "json": json_mode}
        key = self._cache_key(messages, params)
        cached = self._read_cache(key)
        if cached is not None:
            self._trace(role, prompt_id, cached["usage"], 0, cached=True)
            return cached["text"]

        from openai import BadRequestError

        started = time.perf_counter()
        extra = {"response_format": {"type": "json_object"}} if json_mode else {}
        try:
            message, usage = self._call_with_retries(messages, temperature, max_tokens, extra,
                                                     no_retry=(BadRequestError,) if json_mode else ())
        except BadRequestError as error:
            # Groq rejects a reply that isn't valid JSON with a 400 and returns the reply itself.
            # That is a bad answer, not an outage: hand it back so chat_json's repair step runs.
            body = error.body if isinstance(error.body, dict) else {}
            message, usage = SimpleNamespace(content=str(body.get("failed_generation") or "")), {}
        latency_ms = int((time.perf_counter() - started) * 1000)
        text = THINK_BLOCK.sub("", message.content or "").strip()

        self._write_cache(key, {"text": text, "usage": usage})
        self._trace(role, prompt_id, usage, latency_ms, cached=False)
        return text

    # ---- native tool calling ----------------------------------------------

    def chat_tools(
        self,
        messages: list[dict],
        tools: list[dict],
        *,
        temperature: float = 0.0,
        max_tokens: int = 800,
        role: str = "",
        prompt_id: str = "",
    ) -> dict | None:
        """One turn with the provider's own tool calling.

        Returns {"tool": name, "input": {...}} if the model called a tool, {"text": reply} if it
        answered, or None if the provider rejected the turn (Groq answers 400 when a small model
        writes a malformed tool call). On None the caller falls back to the JSON action format.
        """
        from openai import BadRequestError

        params = {"temperature": temperature, "max_tokens": max_tokens, "tools": tools}
        key = self._cache_key(messages, params)
        cached = self._read_cache(key)
        if cached is not None:
            self._trace(role, prompt_id, cached["usage"], 0, cached=True)
            return cached["reply"]

        started = time.perf_counter()
        try:
            message, usage = self._call_with_retries(messages, temperature, max_tokens,
                                                     {"tools": tools, "tool_choice": "auto"},
                                                     no_retry=(BadRequestError,))
        except BadRequestError:
            return None
        latency_ms = int((time.perf_counter() - started) * 1000)

        reply = {"text": THINK_BLOCK.sub("", message.content or "").strip()}
        if message.tool_calls:
            call = message.tool_calls[0].function
            try:
                arguments = json.loads(call.arguments or "{}")
            except json.JSONDecodeError:
                arguments = call.arguments  # run_tool reports a non-object input as a tool error
            reply = {"tool": call.name, "input": arguments}

        self._write_cache(key, {"reply": reply, "usage": usage})
        self._trace(role, prompt_id, usage, latency_ms, cached=False)
        return reply

    # ---- structured output ------------------------------------------------

    def chat_json(self, messages: list[dict], schema: type[BaseModel] | None = None, **kwargs) -> dict:
        """Ask for JSON, validate it, and give the model one chance to fix a bad reply."""
        reply = self.chat(messages, json_mode=True, **kwargs)
        try:
            return _validate(reply, schema)
        except (ValueError, ValidationError) as first_error:
            repair = messages + [
                {"role": "assistant", "content": reply},
                {
                    "role": "user",
                    "content": "That reply was not valid. Problem: "
                    f"{str(first_error)[:500]}\nRespond again with only the corrected JSON object.",
                },
            ]
            reply = self.chat(repair, json_mode=True, **kwargs)
            try:
                return _validate(reply, schema)
            except (ValueError, ValidationError) as second_error:
                raise LLMError(f"model returned invalid JSON twice: {second_error}") from second_error

    # ---- internals --------------------------------------------------------

    def _call_with_retries(self, messages, temperature, max_tokens, extra, no_retry=()) -> tuple[object, dict]:
        """Return the reply message and token usage. Errors in `no_retry` are raised at once."""
        if self._responder is not None:
            text = self._responder(messages)
            return SimpleNamespace(content=text, tool_calls=None), {"prompt_tokens": 0, "completion_tokens": 0}

        if self.reasoning_effort:
            extra = {**extra, "reasoning_effort": self.reasoning_effort}
        last_error: Exception | None = None
        for attempt in range(MAX_ATTEMPTS):
            try:
                response = self._client.chat.completions.create(
                    model=self.model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    **extra,
                )
                usage = response.usage
                return response.choices[0].message, {
                    "prompt_tokens": getattr(usage, "prompt_tokens", 0) or 0,
                    "completion_tokens": getattr(usage, "completion_tokens", 0) or 0,
                }
            except no_retry:
                raise
            except Exception as error:  # rate limits, timeouts, dropped connections
                last_error = error
                time.sleep(_wait_seconds(error, attempt))
        raise ProviderError(f"{self.model} unreachable after {MAX_ATTEMPTS} attempts: {last_error}")

    def _cache_key(self, messages, params) -> str:
        params = {**params, "reasoning_effort": self.reasoning_effort} if self.reasoning_effort else params
        blob = json.dumps({"model": self.model, "messages": messages, "params": params}, sort_keys=True)
        return hashlib.sha256(blob.encode()).hexdigest()

    def _read_cache(self, key: str) -> dict | None:
        if not self.cache_dir:
            return None
        path = self.cache_dir / key[:2] / f"{key}.json"
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None

    def _write_cache(self, key: str, value: dict) -> None:
        if not self.cache_dir:
            return
        path = self.cache_dir / key[:2] / f"{key}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value), encoding="utf-8")

    def _trace(self, role, prompt_id, usage, latency_ms, cached) -> None:
        if self.on_trace:
            self.on_trace(
                {
                    "role": role,
                    "prompt_id": prompt_id,
                    "model": self.model,
                    "tokens_in": usage.get("prompt_tokens", 0),
                    "tokens_out": usage.get("completion_tokens", 0),
                    "latency_ms": latency_ms,
                    "cached": cached,
                }
            )


def _wait_seconds(error: Exception, attempt: int) -> float:
    """Back off exponentially, but never retry sooner than a rate limit's retry-after says."""
    backoff = min(2**attempt * 2, 30)
    headers = getattr(getattr(error, "response", None), "headers", None) or {}
    try:
        return max(backoff, min(float(headers.get("retry-after", 0)), 60))
    except (TypeError, ValueError):
        return backoff


def extract_json(text: str) -> dict:
    """Pull the first JSON object out of a reply, tolerating code fences and chatter."""
    text = THINK_BLOCK.sub("", text).strip()
    try:
        value = json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start == -1 or end <= start:
            raise ValueError("no JSON object found in the reply")
        value = json.loads(text[start : end + 1])
    if not isinstance(value, dict):
        raise ValueError("expected a JSON object, got " + type(value).__name__)
    return value


def _validate(reply: str, schema: type[BaseModel] | None) -> dict:
    data = extract_json(reply)
    return schema.model_validate(data).model_dump() if schema else data
