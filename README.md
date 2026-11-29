# ForgeAI

## Demo video
[docs/demo.mp4](docs/demo.mp4) (3–8 min)

## Run it on your own brief
```bash
python -m forgeai run path/to/your/docs --brief path/to/brief.txt --out runs/my-agent --auto
```

## Hosted app
[forgeai-seven-pied.vercel.app](https://forgeai-seven-pied.vercel.app): the full interface over the two recorded demo runs.
Starting runs and live chat need the backend; run it locally (below).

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
| Agent: the forged assistant itself | `llama3.1:8b` | local Ollama | `AGENT_PROVIDER=ollama`, `OLLAMA_AGENT_MODEL` |
| Judge: grades answers, reviews drafted tests | `qwen/qwen3.8-27b` | Groq | `JUDGE_MODEL` |

**Why three models on three quotas.** Groq's free tier allows each model 200k tokens a day. One procurement run
needed 589k agent tokens (the agent answers ~36 tests per pass, over a baseline and up to 3 repair passes), 126k
judge tokens and a few thousand factory tokens. No single free model can carry that, so the work is split by role:
the agent runs locally with no daily cap, and the factory and the judge each have their own Groq quota. The judge is
also a different model family from the agent, so it doesn't grade its own kind of answer.

`AGENT_PROVIDER=groq` runs the agent on `AGENT_MODEL` (`openai/gpt-oss-20b` by default) instead, which fits a few
chats a day but not a full run. With `LLM_PROVIDER=ollama` everything runs locally (`llama3.1:8b` and `qwen2.5:7b`).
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

| Run | Tests | Dev before → after | Holdout before → after | Repairs | Stopped because |
|---|---|---|---|---|---|
| HR policy assistant | 37 (26 dev, 11 holdout) | 20/26 → 20/26 | **5/11** (21–72%) | 2 tried, 0 kept | no untried patch left for the remaining failures |
| Spare-parts procurement | 36 (25 dev, 11 holdout) | 11/25 → 12/25 | 6/11 → **7/11** (35–85%) | 3 tried, 1 kept (style section) | 3-iteration limit |

- Procurement attaches `csv_lookup` and `calculator`; 3 of its 4 calculation tests pass, and 29 of 36 answers used a tool.
  HR attaches no tools, because no requirement needs one.
- Each brief asks for one thing its documents don't cover (salary bands, customs duty). Both are found by the readiness
  check, written into the refusal policy, and declined at runtime.
- Judge consistency on a re-judged sample: HR 28/29 fact verdicts and 11/11 grounding verdicts agree; procurement 33/34
  and 9/10. Where code found a fact verbatim, the judge agreed 34/35 (HR) and 27/27 (procurement).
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
- 36–37 tests per run leaves 11 in holdout, so a 95% interval spans about 50 points (HR 21–72%, procurement 35–85%).
  The holdout scores are honest but can't separate small improvements, and HR's holdout (5/11) is well below its dev
  score (20/26).
- The repair menu is small. In HR, two rewrites used up every patch for the remaining failure types, so the loop stopped
  after two iterations with nothing kept.
- The judge model is not fully consistent with itself; the report states its agreement rate rather than hiding it.
  A hand-labelled audit sample is in `runs/judge_audit/` (`python -m forgeai audit ... --score`).
- An uncached run takes about 20 minutes and most of a day's free judge quota (126k of 200k tokens), so a fresh
  run on a new brief fits once a day on the free tier. Cached re-runs are instant.
- The agent runs on local Ollama. A hosted copy has to use `AGENT_PROVIDER=groq` for chat, and can't afford new
  full runs on the free tier.
- A scanned PDF with no text layer is marked unreadable and skipped; there is no OCR.

## Hosting

**Free showcase (Streamlit Community Cloud).** `streamlit_app.py` shows the two demo runs (scores, iterations,
release report) and chats with their shipped agents. Deploy it from share.streamlit.io with Python 3.11 and the
secret `GROQ_API_KEY`. Community Cloud serves only the Streamlit port, so the React app and new runs stay local.

**The real UI, free (Vercel).** `python -m api.export_static` snapshots the finished runs into `web/public/data/`;
`npm run build:static` builds the React app to read them instead of the API. Import the repo on Vercel with root
directory `web` (`web/vercel.json` sets the build). Every page, the 3D forge line and the release certificates work;
new runs and live chat need the backend, so those pages say so (set `VITE_CHAT_URL` to link the Streamlit chat).

**Full app (Docker).** `Dockerfile` builds one container (FastAPI serving the React build) on port 7860 for any
Docker host (Hugging Face Docker Spaces now need a paid plan). Set `GROQ_API_KEY`, and `FORGE_ACCESS_CODE` so
visitors can browse and chat but can't start runs that use up the API quota.

Neither host can reach a local Ollama, so hosted chat answers on Groq (`openai/gpt-oss-20b`). The scores on the
committed certificates were measured with `llama3.1:8b`; hosted chat
uses the same agent definitions on a different model, so its answers can differ from the graded ones.
