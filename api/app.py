"""HTTP API for the web app. It only reads what runs wrote to disk, plus starts
runs and chats. Start it with:  uvicorn api.app:app --port 8000
"""

import asyncio
import hmac
import io
import json
import os
import re
import shutil
import tempfile
import time
import zipfile
from collections import defaultdict, deque
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from api import runs as live_runs
from forgeai.config import ROOT, load_settings
from forgeai.core.llm import LLM, ProviderError
from forgeai.core.run import STAGES
from forgeai.ingest.loaders import load_folder
from forgeai.retrieval.index import Embedder
from forgeai.runtime.agent import Agent

RUNS = ROOT / "runs"
DEMOS = ROOT / "demos"
WEB = ROOT / "web" / "dist"
ALLOWED_TYPES = {".pdf", ".docx", ".txt", ".md", ".csv", ".tsv", ".json"}
MAX_FILES = 12
MAX_FILE_BYTES = 15 * 1024 * 1024
SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9_-]{0,80}$")
SAFE_ARTIFACT = re.compile(r"^[a-z0-9_]+\.(json|jsonl|md|txt)$")
CHAT_LIMIT = 20  # questions per minute per visitor
ACTIVE_WINDOW = 120  # seconds since the last event before a CLI run counts as stopped

app = FastAPI(title="ForgeAI", docs_url="/api/docs", openapi_url="/api/openapi.json")
_agents: dict[str, Agent] = {}
_chat_log: dict[str, deque] = defaultdict(deque)


# ---- runs -------------------------------------------------------------------------


@app.get("/api/runs")
def list_runs() -> list[dict]:
    RUNS.mkdir(exist_ok=True)
    rows = [summary(d) for d in RUNS.iterdir() if (d / "events.jsonl").exists()]
    return sorted(rows, key=lambda r: r["started"] or "", reverse=True)


@app.get("/api/runs/{run_id}")
def get_run(run_id: str) -> dict:
    return summary(run_path(run_id))


@app.get("/api/runs/{run_id}/events")
async def stream_events(run_id: str, request: Request) -> StreamingResponse:
    """Server-sent events: replay everything written so far, then follow the file."""
    path = run_path(run_id) / "events.jsonl"

    async def follow():
        offset = 0
        while True:
            if await request.is_disconnected():
                return
            finished = False
            if path.exists():
                with open(path, encoding="utf-8") as handle:
                    handle.seek(offset)
                    for line in handle:
                        if not line.endswith("\n"):
                            break  # a half-written line; read it next round
                        offset += len(line.encode("utf-8"))
                        yield f"data: {line.strip()}\n\n"
                        finished = finished or '"run.completed"' in line or '"stage.failed"' in line
            if finished or not is_active(path.parent):
                yield "event: end\ndata: {}\n\n"
                return
            await asyncio.sleep(0.5)

    return StreamingResponse(follow(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.get("/api/runs/{run_id}/artifacts")
def list_artifacts(run_id: str) -> list[str]:
    return sorted(p.name for p in run_path(run_id).iterdir() if p.is_file() and SAFE_ARTIFACT.match(p.name))


@app.get("/api/runs/{run_id}/artifacts/{name}")
def read_artifact(run_id: str, name: str):
    if not SAFE_ARTIFACT.match(name):
        raise HTTPException(400, "not an artifact name")
    path = run_path(run_id) / name
    if not path.exists():
        raise HTTPException(404, f"{name} has not been written yet")
    text = path.read_text(encoding="utf-8")
    if name.endswith(".json"):
        return JSONResponse(json.loads(text))
    if name.endswith(".jsonl"):
        return JSONResponse([json.loads(line) for line in text.splitlines() if line.strip()])
    return PlainTextResponse(text)


@app.get("/api/runs/{run_id}/download")
def download(run_id: str) -> StreamingResponse:
    folder = run_path(run_id)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in folder.rglob("*"):
            if path.is_file():
                archive.write(path, path.relative_to(folder))
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/zip",
                             headers={"Content-Disposition": f'attachment; filename="{run_id}.zip"'})


@app.post("/api/runs")
async def start_run(brief: str = Form(...), mode: str = Form("auto"), review: bool = Form(False),
                    demo: str = Form(""), access_code: str = Form(""),
                    files: list[UploadFile] = File(default=[])) -> dict:
    required = os.getenv("FORGE_ACCESS_CODE", "")
    if required and not hmac.compare_digest(access_code.encode(), required.encode()):
        raise HTTPException(403, "Starting a forge run on this server needs an access code. "
                                 "The demo runs and agent chat are open to everyone.")
    brief = brief.strip()
    if not 20 <= len(brief) <= 4000:
        raise HTTPException(400, "Write a brief of a few sentences (20 to 4000 characters).")

    run_id = make_run_id(brief)
    run_dir = RUNS / run_id
    staging = run_dir / "docs"
    staging.mkdir(parents=True)
    if demo:
        source = DEMOS / safe_id(demo) / "docs"
        if not source.is_dir():
            raise HTTPException(404, "unknown demo")
        for path in source.iterdir():
            shutil.copy2(path, staging / path.name)
    else:
        await save_uploads(files, staging)

    try:
        live_runs.start(run_dir, staging, brief, interactive=(mode == "interactive"), review=review)
    except RuntimeError as busy:
        shutil.rmtree(run_dir, ignore_errors=True)
        raise HTTPException(409, str(busy)) from busy
    return {"run_id": run_id}


class Answers(BaseModel):
    answers: dict[str, str] = Field(default_factory=dict)


@app.post("/api/runs/{run_id}/answers")
def answer_questions(run_id: str, body: Answers) -> dict:
    live = live_runs.get(safe_id(run_id))
    if not live or not live.running:
        raise HTTPException(409, "this run is not waiting for answers")
    live.answers.put({k: v[:1000] for k, v in body.answers.items()})
    return {"ok": True}


@app.post("/api/runs/{run_id}/approve")
def approve_requirements(run_id: str, edited: dict | None = None) -> dict:
    live = live_runs.get(safe_id(run_id))
    if not live or not live.running:
        raise HTTPException(409, "this run is not waiting for approval")
    if edited:
        from forgeai.core.schemas import Requirements

        requirements = Requirements.model_validate(edited)  # reject malformed edits before the run reads them
        (live.run_dir / "requirements.json").write_text(requirements.model_dump_json(indent=2), encoding="utf-8")
    live.approval.put(True)
    return {"ok": True}


@app.post("/api/inventory")
async def inventory(files: list[UploadFile] = File(...)) -> list[dict]:
    """Inspect uploads before a run starts, so unreadable files show up front."""
    with tempfile.TemporaryDirectory() as folder:
        await save_uploads(files, Path(folder))
        return [d.record.model_dump() for d in load_folder(Path(folder))]


@app.get("/api/demos")
def demos() -> list[dict]:
    out = []
    for folder in sorted(DEMOS.iterdir()):
        if (folder / "brief.txt").exists():
            out.append({"id": folder.name, "brief": (folder / "brief.txt").read_text(encoding="utf-8").strip(),
                        "files": sorted(p.name for p in (folder / "docs").iterdir())})
    return out


# ---- agents -------------------------------------------------------------------------


@app.get("/api/agents")
def list_agents() -> list[dict]:
    out = []
    for run in list_runs():
        path = RUNS / run["run_id"] / "agent.json"
        if path.exists():
            d = json.loads(path.read_text(encoding="utf-8"))
            out.append({"run_id": run["run_id"], "name": d["name"], "description": d["description"],
                        "version": d["version"], "tools": [t["name"] for t in d["tools"]],
                        "sources": d["knowledge"]["sources"], "holdout": run["holdout"]})
    return out


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    history: list[dict] = Field(default_factory=list, max_length=12)


@app.post("/api/agents/{run_id}/chat")
def chat(run_id: str, body: ChatRequest, request: Request) -> dict:
    rate_limit(request.client.host if request.client else "unknown")
    agent = load_agent(run_id)
    history = [{"role": m.get("role"), "content": str(m.get("content", ""))[:2000]}
               for m in body.history if m.get("role") in ("user", "assistant")]
    try:
        return agent.ask(body.question, history)
    except ProviderError as error:  # say what failed and what to do, not a bare 500
        model = agent.llm.model
        raise HTTPException(503, f"The agent's model ({model}) didn't respond. If it runs on Ollama, check that "
                                 "Ollama is running; otherwise try again in a minute.") from error


class Flag(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    answer: str = Field(default="", max_length=4000)
    note: str = Field(default="", max_length=500)


@app.post("/api/agents/{run_id}/flag")
def flag_answer(run_id: str, body: Flag) -> dict:
    """A flagged answer becomes a test case candidate for the next run (failures become tests)."""
    path = run_path(run_id) / "evalset_feedback.json"
    items = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    items.append({**body.model_dump(), "flagged_at": datetime.now().isoformat(timespec="seconds")})
    path.write_text(json.dumps(items, indent=2), encoding="utf-8")
    return {"ok": True, "count": len(items)}


# ---- helpers --------------------------------------------------------------------------


def summary(run_dir: Path) -> dict:
    events = []
    path = run_dir / "events.jsonl"
    if path.exists():
        events = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    started = next((e for e in events if e["type"] == "run.started"), {})
    stages = {s: "pending" for s in STAGES}
    for e in events:
        if e["type"] == "stage.started":
            stages[e["stage"]] = "running"
        elif e["type"] == "stage.completed":
            stages[e["stage"]] = "passed"
        elif e["type"] == "stage.failed":
            stages[e["stage"]] = "failed"
    failed = any(v == "failed" for v in stages.values())
    completed = any(e["type"] == "run.completed" for e in events)
    active = is_active(run_dir) and not completed and not failed
    status = "shipped" if completed else "failed" if failed else "running" if active else "stopped"

    name = holdout = None
    iterations = 0
    if (run_dir / "requirements.json").exists():
        name = json.loads((run_dir / "requirements.json").read_text(encoding="utf-8")).get("agent_name")
    if (run_dir / "scorecard.json").exists():
        card = json.loads((run_dir / "scorecard.json").read_text(encoding="utf-8"))
        holdout = card["final"]["holdout"]
        iterations = len(card["iterations"]) - 1
    return {"run_id": run_dir.name, "name": name or run_dir.name, "status": status, "stages": stages,
            "started": started.get("ts"), "brief": started.get("brief", ""), "mode": started.get("mode"),
            "holdout": holdout, "iterations": iterations, "live": active}


def is_active(run_dir: Path) -> bool:
    """Started here and still going, or (for CLI runs) its event log was written very recently."""
    live = live_runs.get(run_dir.name)
    if live and live.running:
        return True
    events = run_dir / "events.jsonl"
    return events.exists() and time.time() - events.stat().st_mtime < ACTIVE_WINDOW


def run_path(run_id: str) -> Path:
    path = RUNS / safe_id(run_id)
    if not path.is_dir():
        raise HTTPException(404, "no such run")
    return path


def safe_id(value: str) -> str:
    if not SAFE_ID.match(value):
        raise HTTPException(400, "bad id")
    return value


def make_run_id(brief: str) -> str:
    words = re.findall(r"[a-z]+", brief.lower())
    slug = "-".join(w for w in words if len(w) > 3)[:30].strip("-") or "run"
    return f"{datetime.now():%Y%m%d-%H%M%S}-{slug}"


async def save_uploads(files: list[UploadFile], target: Path) -> None:
    if not files:
        raise HTTPException(400, "Add at least one document.")
    if len(files) > MAX_FILES:
        raise HTTPException(400, f"At most {MAX_FILES} files per run.")
    used: set[str] = set()
    for upload in files:
        original = Path(upload.filename or "file").name
        suffix = Path(original).suffix.lower()
        if suffix not in ALLOWED_TYPES:
            raise HTTPException(400, f"{original}: only {', '.join(sorted(ALLOWED_TYPES))} files are accepted")
        stem = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(original).stem).strip("._")[:60] or "document"
        name = f"{stem}{suffix}"
        while name in used:
            name = f"{stem}_{len(used)}{suffix}"
        used.add(name)
        data = await upload.read(MAX_FILE_BYTES + 1)
        if len(data) > MAX_FILE_BYTES:
            raise HTTPException(400, f"{original} is larger than {MAX_FILE_BYTES // 1_000_000} MB")
        (target / name).write_bytes(data)


def load_agent(run_id: str) -> Agent:
    if run_id not in _agents:
        path = run_path(run_id) / "agent.json"
        if not path.exists():
            raise HTTPException(404, "this run has not shipped an agent yet")
        settings = load_settings()
        llm = LLM(settings.agent_model, base_url=settings.agent_base_url, api_key=settings.agent_api_key,
                  cache_dir=settings.cache_dir / "llm", reasoning_effort=settings.agent_reasoning)
        _agents[run_id] = Agent.from_file(path, llm, Embedder(settings.embed_model))
    return _agents[run_id]


def rate_limit(visitor: str) -> None:
    now = time.monotonic()
    log = _chat_log[visitor]
    while log and now - log[0] > 60:
        log.popleft()
    if len(log) >= CHAT_LIMIT:
        raise HTTPException(429, "Too many questions in a minute. Wait a moment and try again.")
    log.append(now)


# ---- the React app ------------------------------------------------------------------

if WEB.exists():
    app.mount("/assets", StaticFiles(directory=WEB / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        file = (WEB / path).resolve()
        if path and file.is_file() and WEB.resolve() in file.parents:
            return FileResponse(file)
        return FileResponse(WEB / "index.html")
