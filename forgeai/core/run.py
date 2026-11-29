"""Everything a run writes goes through here: artifacts, events and traces.

runs/<id>/events.jsonl is the single source of truth for progress. The CLI
prints from it and the web UI replays it, so neither can show a step that
didn't happen.
"""

import json
import threading
from datetime import datetime, timezone
from pathlib import Path

from pydantic import BaseModel

STAGES = ["intake", "requirements", "blueprint", "test_forge", "quality_lab", "repair_loop", "ship"]


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class Budget:
    """Counts calls and tokens. The loop asks it whether another iteration is affordable."""

    def __init__(self, max_calls: int, max_tokens: int):
        self.max_calls = max_calls
        self.max_tokens = max_tokens
        self.calls = 0
        self.tokens = 0

    def add(self, trace: dict) -> None:
        if not trace["cached"]:
            self.calls += 1
            self.tokens += trace["tokens_in"] + trace["tokens_out"]

    @property
    def exhausted(self) -> bool:
        return self.calls >= self.max_calls or self.tokens >= self.max_tokens


class RunContext:
    def __init__(self, run_dir: Path, budget: Budget | None = None, echo: bool = True):
        self.dir = run_dir
        self.dir.mkdir(parents=True, exist_ok=True)
        self.budget = budget or Budget(max_calls=1500, max_tokens=3_000_000)
        self.echo = echo
        self.current_stage = ""
        self.current_role = ""
        self._lock = threading.Lock()

    @property
    def run_id(self) -> str:
        return self.dir.name

    # ---- events -----------------------------------------------------------

    def emit(self, type_: str, **fields) -> None:
        event = {"type": type_, "ts": now(), **fields}
        self._append("events.jsonl", event)
        if self.echo and type_ in ("stage.started", "stage.log", "stage.decision", "stage.failed", "iteration.completed"):
            print(_format_event(event), flush=True)

    def log(self, message: str, level: str = "info") -> None:
        self.emit("stage.log", stage=self.current_stage, level=level, message=message)

    def decision(self, decision: str, reason: str) -> None:
        self.emit("stage.decision", stage=self.current_stage, decision=decision, reason=reason)

    def trace(self, entry: dict) -> None:
        entry = {"stage": self.current_stage, **entry, "role": entry.get("role") or self.current_role}
        self.budget.add(entry)
        self._append("traces.jsonl", {"ts": now(), **entry})

    # ---- artifacts --------------------------------------------------------

    def save(self, name: str, data: BaseModel | dict | list | str) -> Path:
        path = self.dir / name
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(data, str):
            path.write_text(data, encoding="utf-8")
        else:
            if isinstance(data, BaseModel):
                data = data.model_dump(mode="json")
            path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        self.emit("stage.artifact", stage=self.current_stage, name=name, path=str(path))
        return path

    def load(self, name: str):
        return json.loads((self.dir / name).read_text(encoding="utf-8"))

    def has(self, name: str) -> bool:
        return (self.dir / name).exists()

    def read_events(self) -> list[dict]:
        path = self.dir / "events.jsonl"
        if not path.exists():
            return []
        return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]

    def completed_stages(self) -> set[str]:
        return {e["stage"] for e in self.read_events() if e["type"] == "stage.completed"}

    def _append(self, name: str, row: dict) -> None:
        with self._lock, open(self.dir / name, "a", encoding="utf-8") as handle:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")


def _format_event(event: dict) -> str:
    stage = event.get("stage", "")
    clock = event["ts"][11:19]
    if event["type"] == "stage.started":
        return f"\n== {stage} =="
    if event["type"] == "stage.decision":
        return f"{clock} {stage:<12} DECISION {event['decision']}: {event['reason']}"
    if event["type"] == "stage.failed":
        return f"{clock} {stage:<12} FAILED {event['error']}"
    if event["type"] == "iteration.completed":
        verdict = "accepted" if event["accepted"] else "rolled back"
        return (
            f"{clock} repair_loop  iteration {event['iteration']}: {event['patch_summary']} -> "
            f"dev {event['dev']}, holdout {event['holdout']} ({verdict})"
        )
    level = event.get("level", "info")
    marker = "" if level == "info" else f"{level.upper()} "
    return f"{clock} {stage:<12} {marker}{event['message']}"
