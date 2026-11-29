"""Background forge runs for the web app.

Each run is a thread calling the same `forge()` the CLI uses. When the web
form asked to answer clarifying questions, the thread waits for the answers
(or the requirements approval) on a per-run mailbox, and falls back to
ForgeAI's own decisions after a timeout so a closed browser tab can't hang it.
"""

import queue
import threading
import traceback
from pathlib import Path

from forgeai.config import load_settings
from forgeai.factory.intake import Question
from forgeai.pipeline import forge

ANSWER_TIMEOUT = 600  # seconds to wait for a person before deciding automatically


class LiveRun:
    def __init__(self, run_dir: Path):
        self.run_dir = run_dir
        self.answers: queue.Queue[dict] = queue.Queue()
        self.approval: queue.Queue[bool] = queue.Queue()
        self.thread: threading.Thread | None = None

    @property
    def running(self) -> bool:
        return bool(self.thread and self.thread.is_alive())


_live: dict[str, LiveRun] = {}
_lock = threading.Lock()


def start(run_dir: Path, docs_dir: Path, brief: str, interactive: bool, review: bool) -> LiveRun:
    live = LiveRun(run_dir)
    with _lock:
        if any(r.running for r in _live.values()):
            raise RuntimeError("Another forge run is in progress. Wait for it to finish (one run at a time).")
        _live[run_dir.name] = live

    pending: dict[str, str] = {}

    def ask_user(question: Question) -> str:
        if not pending:  # the first question of the batch: wait for the whole form
            try:
                pending.update(live.answers.get(timeout=ANSWER_TIMEOUT))
            except queue.Empty:
                pending["__timeout__"] = ""
        return pending.get(question.id, "")

    def review_requirements(path: Path) -> None:
        try:
            live.approval.get(timeout=ANSWER_TIMEOUT)
        except queue.Empty:
            pass

    def work() -> None:
        try:
            forge(docs_dir, brief, run_dir, load_settings(), ask_user=ask_user if interactive else None,
                  review_requirements=review_requirements if review else None, echo=False)
        except BaseException:  # the failure is already in events.jsonl; keep the trace for debugging
            (run_dir / "error.log").write_text(traceback.format_exc(), encoding="utf-8")

    live.thread = threading.Thread(target=work, name=f"forge-{run_dir.name}", daemon=True)
    live.thread.start()
    return live


def get(run_id: str) -> LiveRun | None:
    return _live.get(run_id)
