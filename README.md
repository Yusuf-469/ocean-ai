# ForgeAI

## Demo video
- Latest: [docs/demo-latest.mp4](docs/demo-latest.mp4) (3:26), a full walkthrough of the current version: the voyage landing page, the step-by-step demo replay, the quality lab, both certificates and live chat.
- As submitted: [docs/demo.mp4](docs/demo.mp4) (4:01), the walkthrough recorded for the deadline.

State at the 8:00 AM deadline: tag `submission-2026-11-30`. Later commits are UI polish and optimisation, plus the hand-labelled judge audit; none of them change the demo runs' results.

## Run it on your own brief
```bash
python -m forgeai run path/to/your/docs --brief path/to/brief.txt --out runs/my-agent --auto
```

## Hosted app
- [forgeai-seven-pied.vercel.app](https://forgeai-seven-pied.vercel.app): the full interface over the two recorded demo runs.
- [Live chat with the two agents](https://ocean-ai-kevw6zb4qxvskg8gzxnuyw.streamlit.app) (Streamlit). It answers on
  `openai/gpt-oss-20b`, not the graded `qwen3:8b`, so answers can differ from the scored ones.

Starting new runs needs the backend; run it locally (below).

ForgeAI takes a one-paragraph brief and a folder of documents, and builds a working, tested agent from them:
a system prompt, retrieval settings, the tools it needs (and only those), an output contract and its own test set.
Then it grades the agent, repairs what fails, and ships it with a report that says what still doesn't work.

The idea behind it: a factory built on a small open model will make mistakes at every stage, so every stage that
can be checked by code is checked by code. The interviewer, the test author and the judge are all treated as
witnesses that might be wrong.

## Quick start

```bash
python -m venv .venv
.venv\Scripts\activate            # source .venv/bin/activate on macOS/Linux
pip install -r requirements.txt
copy .env.example .env            # cp on macOS/Linux; then add GROQ_API_KEY, or set LLM_PROVIDER=ollama
```

Forge an agent from the terminal:

```bash
python -m forgeai run demos/hr/docs --brief demos/hr/brief.txt --out runs/my-hr --auto
python -m forgeai chat runs/my-hr
```

- `--auto` answers the clarifying questions from the documents and lists every assumption in the report.
  Leave it out to answer them yourself.
- `--review` pauses after the requirements so you can edit `requirements.json` before the agent is built.
- `--resume` continues a run from its last completed stage; `--from-stage test_forge` redoes a stage and the ones after it.

Web app (the same pipeline, with a live view of each run):

```bash
cd web && npm install && npm run build && cd ..
uvicorn api.app:app --port 8000      # open http://localhost:8000
```

Tests run offline with a scripted fake model, no network or API key needed:

```bash
pytest
```

### Models

| Role | Model | Where | Settings |
|---|---|---|---|
| Factory: requirements, tests, prompt sections, patches | `openai/gpt-oss-120b` | Groq | `FACTORY_MODEL` |
| Agent: the forged assistant itself | `qwen3:8b` | local Ollama | `AGENT_PROVIDER=ollama`, `OLLAMA_AGENT_MODEL` |
| Judge: grades answers, reviews drafted tests | `qwen/qwen3.8-27b` | Groq | `JUDGE_MODEL` |

**Why three models on three quotas.** Groq's free tier allows each model 200k tokens a day. One procurement run
needed 589k agent tokens (the agent answers ~36 tests per pass, over a baseline and up to 3 repair passes), 126k
judge tokens and a few thousand factory tokens. No single free model can carry that, so the work is split by role:
the agent runs locally with no daily cap, and the factory and the judge each have their own Groq quota. The judge and
the agent are both Qwen models (a 27B judge, an 8B agent), so the judge may favour answers like its own; each report
says so, and the consistency checks below are the guard. A second judge from another family (`gpt-oss-120b`)
re-graded the same 49 answers and agreed on 46 (95% interval 83–98%). In all 3 disagreements the Qwen judge was the
stricter one, so there is no sign it favours the Qwen agent (`runs/judge_audit/cross_judge.json`). The first runs used `llama3.1:8b`, a different family, but
it misused tools and misread the documents (see Demo runs).

`AGENT_PROVIDER=groq` runs the agent on `AGENT_MODEL` (`openai/gpt-oss-20b` by default) instead, which fits a few
chats a day but not a full run. With `LLM_PROVIDER=ollama` everything runs locally (`qwen3:8b` and `qwen2.5:7b`).
Every model call is cached on disk, so a re-run with unchanged prompts costs nothing.

## How a run works

| Stage | What happens | Written to the run folder |
|---|---|---|
| Intake | Inventories the documents (pages, rows, headings, unreadable files), asks at most 5 clarifying questions | `inventory.json`, `requirements.json` |
| Data readiness | Grades each requested topic as supported / partial / unsupported, with a quote from the documents | `data_readiness.json` |
| Blueprint | Writes the prompt sections, sets retrieval by rules, picks tools | `agent_v0.json`, `tool_decisions.json` |
| Test forge | Generates the test set from the documents and splits it into dev and holdout | `evalset.json`, `evalset_dropped.json` |
| Quality lab | Runs the agent on every test and judges it | `results_iter0.json` |
| Repair loop | Classifies failures, applies one targeted patch, keeps it only if it helps (max 3) | `iteration_log.json`, `agent_v1.json`… |
| Ship | Scorecard and honest report | `agent.json`, `scorecard.json`, `report.md` |

Every stage also appends to `events.jsonl` (what the web app shows) and `traces.jsonl`
(every model call: role, prompt version, tokens, latency, cache hit).

## The checks that keep it honest

1. **Readiness quotes are verified.** A "supported" grade needs a sentence copied from a retrieved passage, and code checks
   it is really there (fuzzy match, but every number must match exactly). No quote, no coverage.
2. **Gaps become refusals.** Topics the documents can't support are written into the refusal policy by code, and get their own tests.
3. **Tools need a reason.** The model proposes tools, each citing a requirement. Code rejects a tool if the cited requirement
   doesn't exist, or if no requirement mentions what the tool is for. A CSV in the folder adds `csv_lookup` by rule.
4. **Retrieval numbers come from rules,** based on document sizes and types, not from the model.
5. **Test facts are verified.** Every expected fact must appear in the passage it came from. Calculation answers are recomputed
   by code. A second model (the judge) reviews each test: it drops facts the question doesn't need, and drops "must refuse"
   tests that the documents can actually answer.
6. **Dev and holdout.** The repair loop only ever sees dev failures, and stops on dev only. Holdout is measured and reported, never used.
7. **The judge is checked too.** Deterministic checks run first (contract, refusal, retrieval, citations, exact fact match).
   The model judge gives a binary fact checklist, not a score, and the report shows how often it agrees with itself on a
   re-judged sample and with the exact-match code.
8. **Citations and refusals are enforced at runtime.** Citations to passages that weren't retrieved are stripped. If nothing
   relevant is retrieved and no tool applies, the runtime refuses without asking the model.
9. **Patches must earn their place.** A patch is kept only if it fixes more dev tests than it breaks; otherwise it's rolled back
   and logged. One patch per iteration, so every score change has one cause.
10. **Outages are not failures.** If the model server can't be reached, the run stops and can be resumed; it is never scored as the agent's fault.
11. **A perfect score is a warning,** not a result.

## Requirements map

| # | Requirement | Where |
|---|---|---|
| 1 | Intake interviewer (≤5 questions, CLI dialogue, requirements doc) | `forgeai/factory/intake.py`, `forgeai/cli.py` |
| 2 | Groundability guard | `forgeai/factory/groundability.py` |
| 3 | Agent generator (prompt, chunking/retrieval, tools, output contract) | `forgeai/factory/generator.py`, `forgeai/factory/tool_selector.py` |
| 4 | Eval generator (≥20 generated cases; prompts committed) | `forgeai/factory/evalgen.py`, `forgeai/prompts/evalgen_*.txt` |
| 5 | Judge with bias defences | `forgeai/factory/judge.py`, `forgeai/prompts/judge_checklist.txt` |
| 6 | Critic-optimizer loop, max 3 iterations, every change logged | `forgeai/factory/critic.py`, `optimizer.py`, `loop.py` |
| 7 | Honest reporting | `forgeai/factory/report.py` → `runs/*/report.md` |
| 8 | Generic chat runner for any definition | `forgeai/runtime/agent.py`, `python -m forgeai chat`, web chat |
| 9 | Two full demonstrations | `runs/hr/`, `runs/procurement/` (inputs and synthesis prompts in `demos/`) |

Tool registry: `forgeai/tools/` (CSV lookup with validated filters instead of model-written code, an AST calculator
with no `eval()`, open-meteo weather, a clock). All factory prompts are versioned files in `forgeai/prompts/`, and the
version hash of each prompt is stamped into what it produced.

## Demo runs

Both demos use documents written for a fictional ship manager, Northwind Marine. The synthesis prompts are in
`demos/*/synthesis_prompt.txt`. Each brief deliberately asks for one thing the documents don't cover.

Results, from `runs/*/scorecard.json`. Holdout is never used for repairs; the interval is a 95% Wilson interval.

| Run | Tests | Dev before → after repairs | Holdout before → after | Repairs | All tests passed |
|---|---|---|---|---|---|
| HR policy assistant | 37 (26 dev, 11 holdout) | 19/26 → 21/26 | 8/11 → **7/11** (35–85%) | 2 tried, 1 kept (grounding rules) | 28/37 |
| Spare-parts procurement | 36 (25 dev, 11 holdout) | 19/25 → 19/25 | 7/11 → **7/11** (35–85%) | 2 tried, 0 kept | 26/36 |

**Why the agent model changed.** The first runs used `llama3.1:8b`, kept in `runs/before-qwen3/`. Reading every failure
showed most were the model, not the pipeline: it searched the parts table for supplier terms that are in the PDFs and
answered "no matching records", picked the wrong catalogue row, and misread policy text. Re-running the quality lab
and repair loop with `qwen3:8b` on the **same tests and the same holdout** gave:

| Run | llama3.1:8b final | qwen3:8b final |
|---|---|---|
| HR | dev 20/26, holdout 5/11, 25/37 overall | dev 21/26, holdout 7/11, 28/37 overall |
| Procurement | dev 12/25, holdout 7/11, 19/36 overall | dev 19/25, holdout 7/11, 26/36 overall |

The holdout gain is two questions for HR and none for procurement, within the width of an 11-question interval. In
HR the kept repair raised dev (19 → 21) while holdout fell by one (8 → 7); the loop judges repairs on dev only, so it
kept it, and the report says so.

- Procurement attaches `csv_lookup` and `calculator`, but `qwen3:8b` mostly answers from catalogue rows that retrieval
  already supplies: only 2 of 36 answers called a tool (29 with llama), and 2 of its 4 calculation tests pass (3 with
  llama). HR attaches no tools, because no requirement needs one.
- Each brief asks for one thing its documents don't cover (salary bands, customs duty). Both are found by the readiness
  check, written into the refusal policy, and declined at runtime.
- Judge consistency on a re-judged sample: HR 28/29 fact verdicts and 10/11 grounding verdicts agree; procurement 31/31
  and 9/9. Where code found a fact verbatim, the judge agreed 31/31 (HR) and 43/43 (procurement).
- The full reports, every test, every patch and every model call are in the run folders.

## Project layout

```
forgeai/
  core/        schemas, model client (retries, cache, JSON repair), prompt registry, run log
  ingest/      loaders (PDF, DOCX, TXT/MD, CSV, JSON) and chunking
  retrieval/   hybrid BM25 + dense (FAISS) search
  factory/     the stages: intake, groundability, generator, tool selector, evalgen, judge, critic, optimizer, loop, report
  tools/       csv_lookup, calculator, weather, clock
  runtime/     the generic agent runner and terminal chat
  prompts/     every prompt the factory sends, versioned
api/           FastAPI: runs, live events (SSE), artifacts, chat
web/           React app: yard, new run, workspace, quality lab, release certificate, chat
demos/         briefs, documents and synthesis prompts
runs/          the committed demo runs
tests/         offline tests with a scripted fake model
```

## Limitations

- The tests are written by a small model from the same documents the agent reads, so they share some of its blind spots.
  They measure retrieval and faithfulness well, and real users' phrasing less well.
- 36–37 tests per run leaves 11 in holdout, so a 95% interval spans about 50 points (35–85% for both runs). The
  holdout scores are honest but can't separate small improvements, and both sit below their dev scores (7/11 against
  21/26 and 19/25).
- The repair menu is small. Two rewrites used up every patch for the remaining failure types in both runs; HR kept one
  (dev up, holdout down one), procurement kept none.
- The judge model is not fully consistent with itself; the report states its agreement rate rather than hiding it.
  I hand-labelled a blind sample of 20 of its verdicts (`runs/judge_audit/audit_sheet.md`, scored with
  `python -m forgeai audit runs/hr runs/procurement --score`): the judge agreed with me on 19/20 (95% interval
  76–99%). The one miss was too strict, failing an HR answer that had both key facts; it was never too lenient.
  `--cross-judge` re-grades the stored answers with `gpt-oss-120b`: 46/49 agree, and the 3 differences are all the
  Qwen judge failing what gpt-oss passed, including that same HR answer.
- An uncached run takes about 20 minutes and most of a day's free judge quota (126k of 200k tokens), so a fresh
  run on a new brief fits once a day on the free tier. Cached re-runs are instant.
- The agent runs on local Ollama (`qwen3:8b`). A hosted copy has to use `AGENT_PROVIDER=groq` for chat, and can't afford new
  full runs on the free tier.
- A scanned PDF with no text layer is marked unreadable and skipped; there is no OCR.

## Hosting

- **Interface (Vercel):** `python -m api.export_static` snapshots the finished runs into `web/public/data/`, and
  `npm run build:static` builds the React app to read them instead of the API (`web/vercel.json` sets the build).
- **Live chat (Streamlit Community Cloud):** `streamlit_app.py`, Python 3.11, secret `GROQ_API_KEY`. Neither host can
  reach a local Ollama, so hosted chat answers on Groq (`openai/gpt-oss-20b`), not the graded `qwen3:8b`.

Starting new runs needs the full backend, which runs locally (a `Dockerfile` is included but not deployed).
