# ForgeAI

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

By default `openai/gpt-oss-120b` on Groq builds the agent (requirements, tests, patches), `qwen/qwen3.8-27b` on Groq judges it, and the agent itself is `llama3.1:8b` on local Ollama (`AGENT_PROVIDER=ollama`), so its answer calls don't use up Groq's free daily quota. Set `AGENT_PROVIDER=groq` to run the agent on `AGENT_MODEL` instead.
With `LLM_PROVIDER=ollama` everything runs locally (`llama3.1:8b` and `qwen2.5:7b`).
The judge is always a different model family from the agent. Every model call is cached on disk,
so a re-run with unchanged prompts costs nothing.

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

<!-- results filled in from runs/*/scorecard.json -->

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
- About 20-25 tests per run means wide confidence intervals. The holdout score is reported as N/M with a 95% interval for that reason.
- The judge model is not fully consistent with itself; the report states its agreement rate rather than hiding it.
- One run uses roughly 100-250 model calls. On Groq's free tier that fits in the daily token limit for a few runs a day.
- A scanned PDF with no text layer is marked unreadable and skipped; there is no OCR.

## Hosting

`Dockerfile` builds one container (FastAPI serving the React build) for Hugging Face Spaces. Set `GROQ_API_KEY` as a
Space secret. Set `FORGE_ACCESS_CODE` too: browsing the demo runs and chatting is open, but starting a new forge run
needs the code, so visitors can't use up the API quota.
