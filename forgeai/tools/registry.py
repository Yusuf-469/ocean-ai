"""The four tools the factory can attach, and the one way to run them.

Each tool lists `signals`: words that must show up in the requirements before
the tool selector will let it through. That is the veto that stops an HR
agent from getting a weather tool just because a model suggested one.
"""

from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeout
from dataclasses import dataclass
from typing import Callable

from forgeai.tools import calculator, clock, csv_lookup, weather

TIMEOUT_SECONDS = 10
_pool = ThreadPoolExecutor(max_workers=4)


@dataclass(frozen=True)
class ToolSpec:
    name: str
    description: str
    usage: str  # an example input, shown to the agent
    signals: tuple[str, ...]
    run: Callable[[dict, dict], dict]
    parameters: dict  # JSON schema of the input, for the provider's native tool calling

    def as_function(self, note: str = "") -> dict:
        """note: agent-specific detail appended to the description, e.g. the agent's own table columns."""
        return {"type": "function", "function": {"name": self.name, "description": f"{self.description} {note}".strip(),
                                                 "parameters": self.parameters}}


def _string(description: str) -> dict:
    return {"type": "string", "description": description}


TOOLS: dict[str, ToolSpec] = {
    "csv_lookup": ToolSpec(
        name="csv_lookup",
        description="Find rows in a CSV table by filtering columns. Use for exact records: part numbers, prices, stock, lists.",
        usage='{"table": "<file.csv>", "filters": [{"column": "<col>", "op": "equals|contains|gt|gte|lt|lte", "value": "<v>"}], "columns": ["<col>"], "limit": 5}',
        signals=(),  # gated on a CSV actually existing, see tool_selector
        run=csv_lookup.run,
        parameters={
            "type": "object",
            "properties": {
                "table": _string("CSV file name, e.g. catalogue.csv"),
                "filters": {"type": "array", "items": {
                    "type": "object",
                    "properties": {"column": _string("column name"),
                                   "op": {"type": "string", "enum": ["equals", "contains", "gt", "gte", "lt", "lte"],
                                          "description": "defaults to contains"},
                                   "value": _string("value to compare with")},
                    "required": ["column", "value"]}},
                "columns": {"type": "array", "items": {"type": "string"}, "description": "columns to return"},
                "limit": {"type": "integer", "description": "maximum rows to return"},
            },
            "required": ["filters"],
        },
    ),
    "calculator": ToolSpec(
        name="calculator",
        description="Exact arithmetic. Use for totals, quantities, differences, percentages. Never do maths in your head.",
        usage='{"expression": "12 * 48.50 + 120"}',
        signals=(
            "calculat", "total", "cost", "price", "sum", "multiply", "percent", "how many", "quantity",
            "amount", "budget", "reimburs", "allowance", "rate", "number of", "compute", "arithmetic",
        ),
        run=calculator.run,
        parameters={"type": "object", "properties": {"expression": _string("arithmetic, e.g. 12 * 48.50 + 120")},
                    "required": ["expression"]},
    ),
    "weather": ToolSpec(
        name="weather",
        description="Current weather for a named place (temperature, wind, precipitation).",
        usage='{"location": "Rotterdam"}',
        signals=("weather", "forecast", "temperature", "wind", "rain", "storm", "sea state", "climate"),
        run=weather.run,
        parameters={"type": "object", "properties": {"location": _string("place name, e.g. Rotterdam")},
                    "required": ["location"]},
    ),
    "clock": ToolSpec(
        name="clock",
        description="Today's date and days until a given date (YYYY-MM-DD).",
        usage='{"days_until": "2026-12-25"}',
        signals=(
            "today", "current date", "days until", "days left", "deadline", "this year", "how long until",
            "expire", "expiry", "due date", "how many days",
        ),
        run=clock.run,
        parameters={"type": "object", "properties": {"days_until": _string("optional target date, YYYY-MM-DD")}},
    ),
}


def run_tool(name: str, arguments: dict, context: dict, allowed: list[str]) -> dict:
    """Run a tool and always return a dict. Errors come back as {"error": ...}, never raise."""
    if name not in allowed:
        return {"error": f"tool '{name}' is not available to this agent"}
    if not isinstance(arguments, dict):
        return {"error": "tool input must be a JSON object"}
    future = _pool.submit(TOOLS[name].run, arguments, context)
    try:
        return future.result(timeout=TIMEOUT_SECONDS)
    except FutureTimeout:
        return {"error": f"{name} timed out after {TIMEOUT_SECONDS}s"}
    except Exception as error:
        return {"error": f"{type(error).__name__}: {error}"[:300]}
