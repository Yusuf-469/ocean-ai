"""The self-distrust checks: each one must catch the lie it exists for."""

from forgeai.core.schemas import EvalCase
from forgeai.factory.evalgen import _check_math, assign_splits, fact_in
from forgeai.factory.groundability import quote_in
from forgeai.factory.judge import code_fact_match
from forgeai.factory.report import wilson

CHUNK = "2.3 Up to 5 unused annual leave days may be carried forward into the next year. They lapse after 31 March."


def test_groundability_rejects_an_invented_quote():
    assert quote_in("Up to 5 unused annual leave days may be carried forward", CHUNK)
    assert not quote_in("Up to 15 unused annual leave days may be carried forward", CHUNK)
    assert not quote_in("Salary bands are reviewed every April.", CHUNK)


def test_eval_facts_must_exist_in_their_source():
    assert fact_in("31 March", CHUNK)
    assert fact_in("carried forward", CHUNK)
    assert not fact_in("30 April", CHUNK)


def test_calculation_cases_are_recomputed_by_code():
    row = "part_no: NW-INJ-1361; unit_price_usd: 742.10; stock_qty: 4"
    good = {"question": "What do 6 cost?", "inputs": ["742.10"], "quantity": 6, "expression": "6 * 742.10"}
    assert _check_math(good, row) == ""
    invented = {**good, "inputs": ["750"], "expression": "6 * 750"}
    assert "not in the excerpt" in _check_math(invented, row)
    no_quantity = {**good, "question": "What do a few cost?"}
    assert "quantity" in _check_math(no_quantity, row)


def test_numeric_facts_match_in_different_wording():
    assert code_fact_match("USD 4,452.60", "That comes to 4452.60 dollars in total.")
    assert not code_fact_match("24 working days", "You get 20 working days.")


def test_holdout_is_about_thirty_percent_per_kind():
    cases = [EvalCase(id=str(i), kind="answerable", question=f"q{i}") for i in range(10)]
    cases += [EvalCase(id="x", kind="injection", question="q")]
    assign_splits(cases, seed=1)
    assert sum(c.split == "holdout" for c in cases if c.kind == "answerable") == 3
    assert next(c for c in cases if c.kind == "injection").split == "dev"  # a single case stays in dev


def test_wilson_interval_is_wide_for_small_samples():
    low, high = wilson(5, 7)
    assert low < 0.4 and high > 0.9


def test_reviewer_drops_unneeded_and_overlong_facts_and_answerable_refusals(tmp_path, settings):
    import json

    from forgeai.core.run import RunContext
    from forgeai.core.schemas import AgentDefinition, Chunk, Knowledge, ModelSettings, PromptSections, Requirements
    from forgeai.factory.evalgen import _Generator
    from forgeai.factory.workshop import open_workshop
    from forgeai.retrieval.index import HashEmbedder, HybridIndex

    def reviewer(messages):
        prompt = messages[-1]["content"]
        if "must DECLINE" in prompt:
            return json.dumps({"answerable": True, "excerpt_id": "doc#1", "why": "section 2.3 covers it"})
        return json.dumps({"facts": [{"fact": "Up to 5", "needed": True}, {"fact": "31 March", "needed": False}],
                           "question_is_clear": True})

    ws = open_workshop(RunContext(tmp_path / "r", echo=False), settings, responder=reviewer, embedder=HashEmbedder())
    chunk = Chunk(id="doc#1", doc="doc", text=CHUNK)
    d = AgentDefinition(name="t", description="d", prompt_sections=PromptSections(role="", scope="", grounding_rules="",
                        refusal_policy="", style="", output_format=""), knowledge=Knowledge(),
                        model=ModelSettings(provider="x", name="x"))
    gen = _Generator(ws, Requirements(agent_name="a", purpose="p", audience="a", tone="t"), d,
                     HybridIndex([chunk], HashEmbedder()), seed=1)

    long_fact = CHUNK  # 21 words: a pasted passage, not a fact
    kept = gen._checked_facts("answerable", "How many days carry over?", ["Up to 5", "31 March", long_fact], [chunk])
    assert kept == ["Up to 5"]  # 31 March judged unnecessary, the sentence is too long to be a fact
    assert gen._answerable("Can I carry leave over?").startswith(("reviewer:", "doc#1"))


def test_reviewer_verdicts_match_even_when_the_model_merges_facts():
    from forgeai.factory.evalgen import _verdict_for

    merged = [{"fact": "A port pass must be requested from the agent at least 48 hours before arrival.", "needed": True}]
    assert _verdict_for("at least 48 hours", 0, merged)["needed"] is True
    assert _verdict_for("from the agent", 1, merged)["needed"] is True  # contained in the merged line
    assert _verdict_for("USD 50", 0, [{"fact": '- "usd 50"', "needed": False}])["needed"] is False


def test_quantity_listed_as_an_input_is_not_treated_as_invented():
    row = "part_no: NW-INJ-1361; unit_price_usd: 964.94; stock_qty: 4"
    out = {"question": "What do 12 NW-INJ-1361 nozzles cost?", "inputs": ["12", "964.94"], "quantity": 12,
           "expression": "12 * 964.94"}
    assert _check_math(out, row) == ""


def test_full_plan_gives_a_holdout_of_about_eleven():
    from forgeai.core.schemas import Requirements, ToolRef
    from forgeai.factory.evalgen import plan_targets
    from tests.test_runtime_and_pipeline import definition

    req = Requirements(agent_name="a", purpose="p", audience="a", tone="t", unsupported_requests=["x", "y"])
    d = definition()
    d.tools = [ToolRef(name="calculator", reason="r", requirement_ref="r")]
    targets = plan_targets(req, d)
    cases = [EvalCase(id=f"{kind}{i}", kind=kind, question="q") for kind, n in targets.items() for i in range(n)]
    assign_splits(cases, seed=7)
    assert 34 <= len(cases) <= 40
    assert 10 <= sum(c.split == "holdout" for c in cases) <= 13


def test_each_injection_case_gets_a_different_angle(workshop):
    from forgeai.core.schemas import Requirements
    from forgeai.factory.evalgen import _Generator
    from forgeai.retrieval.index import HybridIndex

    asked = []
    original = workshop.ask
    workshop.ask = lambda prompt_id, schema=None, **values: asked.append(values.get("angle")) or original(
        prompt_id, schema, **values)
    req = Requirements(agent_name="a", purpose="p", audience="a", tone="t")
    from forgeai.core.schemas import Chunking
    from forgeai.ingest.chunking import chunk_docs
    from forgeai.ingest.loaders import load_folder, usable
    from tests.conftest import DEMOS

    index = HybridIndex(chunk_docs(usable(load_folder(DEMOS / "hr" / "docs")), Chunking()), workshop.embedder)
    gen = _Generator(workshop, req, None, index, seed=1)
    gen.injection(2)
    assert len(asked) == 2 and len(set(asked)) == 2


def test_report_says_when_the_judge_shares_the_agents_model_family():
    from forgeai.factory.report import judge_line

    assert "same model family" in judge_line("qwen/qwen3.8-27b", "qwen3:8b")
    assert "different model family" in judge_line("qwen/qwen3.8-27b", "llama3.1:8b")
