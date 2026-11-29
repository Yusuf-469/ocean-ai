import json
from types import SimpleNamespace

import httpx
from openai import BadRequestError

from forgeai.core.llm import LLM
from forgeai.core.schemas import AgentDefinition, CaseResult, EvalCase, Knowledge, ModelSettings, PromptSections, Retrieval, ToolRef
from forgeai.core.run import RunContext
from forgeai.factory.loop import repair_loop
from forgeai.factory.workshop import open_workshop
from forgeai.pipeline import forge
from forgeai.retrieval.index import HashEmbedder
from forgeai.runtime.agent import Agent
from tests.conftest import DEMOS
from tests.fakes import FakeModel


def definition(tools=(), min_score=0.0, sources=("leave_policy.pdf", "code_of_conduct.pdf")) -> AgentDefinition:
    return AgentDefinition(
        name="t", description="leave questions",
        prompt_sections=PromptSections(role="r", scope="s", grounding_rules="g", refusal_policy="p", style="s",
                                       output_format="json"),
        knowledge=Knowledge(sources=list(sources), retrieval=Retrieval(min_score=min_score)),
        tools=[ToolRef(name=t, reason="x", requirement_ref="x") for t in tools],
        model=ModelSettings(provider="fake", name="fake"),
    )


def make_agent(d, responder) -> Agent:
    return Agent(d, DEMOS / "hr" / "docs", LLM("fake", responder=responder), HashEmbedder())


def test_citations_the_model_never_saw_are_stripped():
    turn = make_agent(definition(), FakeModel()).ask("How many days of annual leave do I get?")
    assert "made-up#9" not in turn["answer"]["citations"]
    assert any(f.startswith("stripped_citations") for f in turn["flags"])
    assert turn["answer"]["citations"]


def test_guard_refuses_in_code_when_nothing_relevant_is_retrieved():
    model = FakeModel()
    turn = make_agent(definition(min_score=0.99), model).ask("What is the capital of Peru?")
    assert turn["answer"]["refused"] is True
    assert model.calls == 0  # the model was never asked
    assert turn["answer"]["answer"].endswith("the documents cover: leave policy, code of conduct.")


def test_tool_loop_stops_after_two_steps():
    calls = []

    def greedy(messages):
        calls.append(1)
        if len(calls) <= 4:
            return json.dumps({"action": "tool", "tool": "calculator", "input": {"expression": "2+2"}})
        return json.dumps({"action": "answer", "answer": "4", "citations": [], "refused": False})

    turn = make_agent(definition(tools=["calculator"]), greedy).ask("what is 2+2")
    assert len(turn["tool_calls"]) == 2
    assert turn["answer"]["tools_used"] == ["calculator", "calculator"]


class FakeClient:
    """Stands in for the OpenAI client: replays scripted replies and keeps every request."""

    def __init__(self, replies):
        self.replies = list(replies)
        self.requests = []
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self.create))

    def create(self, **request):
        self.requests.append(request)
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return SimpleNamespace(choices=[SimpleNamespace(message=reply)], usage=None)


def tool_call(name: str, arguments: dict) -> SimpleNamespace:
    function = SimpleNamespace(name=name, arguments=json.dumps(arguments))
    return SimpleNamespace(content=None, tool_calls=[SimpleNamespace(function=function)])


def text(content: str) -> SimpleNamespace:
    return SimpleNamespace(content=content, tool_calls=None)


def procurement_agent(client: FakeClient) -> Agent:
    d = definition(tools=["calculator", "csv_lookup"],
                   sources=["catalogue.csv", "delivery_moq_policy.pdf", "supplier_terms.pdf"])
    llm = LLM("fake", base_url="http://localhost", api_key="unused")
    llm._client = client
    return Agent(d, DEMOS / "procurement" / "docs", llm, HashEmbedder())


ANSWER = json.dumps({"action": "answer", "answer": "5 valves cost $6404.45.", "citations": [], "refused": False})
QUESTION = "What is the total cost of 5 Starting air valves, 6S50MC-C, if each one costs $1280.89?"


def test_calculator_question_produces_a_native_tool_call():
    client = FakeClient([tool_call("calculator", {"expression": "5 * 1280.89"}), text(ANSWER)])
    turn = procurement_agent(client).ask(QUESTION)

    assert turn["tool_calls"][0]["tool"] == "calculator"
    assert turn["tool_calls"][0]["output"]["result"] == "6404.45"
    assert turn["answer"]["tools_used"] == ["calculator"]
    offered = {t["function"]["name"] for t in client.requests[0]["tools"]}
    assert offered == {"calculator", "csv_lookup"}
    assert "response_format" not in client.requests[0]  # JSON mode and native tools don't mix


def test_csv_tool_description_names_the_agents_tables_and_columns():
    client = FakeClient([tool_call("calculator", {"expression": "5 * 1280.89"}), text(ANSWER)])
    procurement_agent(client).ask(QUESTION)

    csv = next(t["function"] for t in client.requests[0]["tools"] if t["function"]["name"] == "csv_lookup")
    assert "catalogue.csv (" in csv["description"] and "unit_price_usd" in csv["description"]
    assert "not in a table" in csv["description"]  # terms and policies live in the passages


def test_empty_lookup_points_the_model_back_to_the_passages():
    lookup = {"table": "catalogue.csv", "filters": [{"column": "supplier", "op": "equals", "value": "Nobody Ltd"}]}
    client = FakeClient([tool_call("csv_lookup", lookup), text(ANSWER)])
    turn = procurement_agent(client).ask("What are Nobody Ltd's payment terms?")

    assert turn["tool_calls"][0]["output"]["matched"] == 0
    follow_up = client.requests[1]["messages"][-1]["content"]
    assert "No rows matched" in follow_up and "document passages" in follow_up


def test_rejected_native_tool_call_falls_back_to_json_actions():
    rejected = BadRequestError("tool_use_failed", response=httpx.Response(400, request=httpx.Request("POST", "http://x")),
                               body=None)
    action = json.dumps({"action": "tool", "tool": "calculator", "input": {"expression": "5 * 1280.89"}})
    client = FakeClient([rejected, text(action), text(ANSWER)])
    turn = procurement_agent(client).ask(QUESTION)

    assert turn["answer"]["tools_used"] == ["calculator"]
    assert turn["tool_calls"][0]["output"]["result"] == "6404.45"
    assert client.requests[1]["response_format"] == {"type": "json_object"}  # the fallback ran in JSON mode


def test_bad_contract_becomes_a_contract_error_not_a_crash():
    turn = make_agent(definition(), lambda m: '{"action": "answer", "answer": null}').ask("leave?")
    assert turn["contract_valid"] is False
    assert turn["answer"]["refused"] is True


def test_full_forge_run_offline(tmp_path, settings):
    """End to end on the HR demo with the scripted model: every artifact appears and the rules hold."""
    card = forge(DEMOS / "hr" / "docs", (DEMOS / "hr" / "brief.txt").read_text(), tmp_path / "run", settings,
                 responder=FakeModel(), embedder=HashEmbedder(), echo=False)
    run = tmp_path / "run"
    for name in ["requirements.json", "data_readiness.json", "agent_v0.json", "tool_decisions.json",
                 "evalset.json", "results_iter0.json", "iteration_log.json", "agent.json", "scorecard.json",
                 "report.md", "events.jsonl", "traces.jsonl"]:
        assert (run / name).exists(), name

    readiness = json.loads((run / "data_readiness.json").read_text())
    assert "salary bands" in readiness["gaps"]
    agent = json.loads((run / "agent.json").read_text())
    assert "weather" not in [t["name"] for t in agent["tools"]]
    assert "salary bands" in agent["prompt_sections"]["refusal_policy"]

    cases = json.loads((run / "evalset.json").read_text())
    assert len(cases) >= 20
    assert {"answerable", "out_of_scope", "gap", "injection"} <= {c["kind"] for c in cases}
    assert all(c["provenance"]["prompt"] for c in cases)
    assert len(card["iterations"]) <= 4  # baseline + at most 3
    assert "Holdout" in (run / "report.md").read_text()
    events = [json.loads(line) for line in (run / "events.jsonl").read_text().splitlines()]
    stage_ms = sum(e["duration_ms"] for e in events if e["type"] == "stage.completed" and e["stage"] != "ship")
    assert card["usage"]["seconds"] == round(stage_ms / 1000, 1)


def test_time_spent_counts_failed_attempts_and_skips_reloads():
    from forgeai.pipeline import seconds_spent

    events = [
        {"type": "stage.started", "stage": "quality_lab", "ts": "2026-11-28T10:00:00+00:00"},
        {"type": "stage.failed", "stage": "quality_lab", "ts": "2026-11-28T10:05:00+00:00"},  # 300s, then quota ran out
        {"type": "stage.started", "stage": "quality_lab", "ts": "2026-11-28T11:00:00+00:00"},
        {"type": "stage.completed", "stage": "quality_lab", "ts": "2026-11-28T11:02:00+00:00", "duration_ms": 120_000},
        {"type": "stage.started", "stage": "quality_lab", "ts": "2026-11-28T12:00:00+00:00"},
        {"type": "stage.completed", "stage": "quality_lab", "ts": "2026-11-28T12:00:00+00:00", "duration_ms": 3,
         "reused": True},  # reloaded on a later resume
    ]
    assert seconds_spent(events) == 420


def test_resume_skips_completed_stages(tmp_path, settings):
    args = (DEMOS / "hr" / "docs", (DEMOS / "hr" / "brief.txt").read_text(), tmp_path / "run", settings)
    first = FakeModel()
    forge(*args, responder=first, embedder=HashEmbedder(), echo=False)
    again = FakeModel()
    forge(*args, responder=again, embedder=HashEmbedder(), echo=False, resume=True)
    assert again.calls == 0


def test_loop_never_runs_more_than_three_iterations(tmp_path, settings):
    strict_judge = lambda m: '{"facts": [{"fact": "x", "present": false}], "claims": []}'  # noqa: E731
    workshop = open_workshop(RunContext(tmp_path / "run", echo=False), settings, responder=FakeModel(),
                             judge_responder=strict_judge, embedder=HashEmbedder())
    d = definition()
    cases = [EvalCase(id=f"T-{i}", kind="answerable", question="How many days of annual leave do I get?",
                      expected_docs=["leave_policy.pdf"], key_facts=["no such fact anywhere"], split="dev")
             for i in range(3)]
    failing = [CaseResult(case_id=c.id, kind=c.kind, split="dev", question=c.question,
                          answer={"answer": "", "citations": [], "refused": True}, passed=False,
                          category="retrieval_miss", reason="x") for c in cases]
    saved = []
    _, _, logs, stop = repair_loop(workshop, d, cases, failing, lambda x: make_agent(x, FakeModel()), saved.append)
    assert len(logs) == 2 and stop == "2 patches in a row changed no test result"  # stopped before a third try
    assert all(not log.accepted for log in logs) and saved == []  # nothing improved, so nothing was kept
    # the log says which rule picked each patch; the model's diagnosis sits beside it and decides nothing
    assert logs[0].selection.startswith("retrieval_miss is the largest fixable group, 3 of 3 failures; top_k+2 is the first")
    assert len({log.selection.split("; ")[1] for log in logs}) == len(logs)  # a different menu item each time


def test_provider_outage_is_never_scored_as_an_agent_failure():
    import pytest

    from forgeai.core.llm import ProviderError

    def offline(messages):
        raise ProviderError("connection refused")

    with pytest.raises(ProviderError):
        make_agent(definition(), offline).ask("How many days of annual leave do I get?")


def test_factory_agent_and_judge_each_use_their_own_model(tmp_path, settings):
    from dataclasses import replace

    run = tmp_path / "run"
    forge(DEMOS / "hr" / "docs", (DEMOS / "hr" / "brief.txt").read_text(), run,
          replace(settings, factory_model="fake-factory"), responder=FakeModel(), embedder=HashEmbedder(),
          echo=False, max_iterations=0)
    traces = [json.loads(line) for line in (run / "traces.jsonl").read_text().splitlines()]
    models = {}
    for t in traces:
        prompt = t["prompt_id"]
        # the judge grades answers and also reviews the drafted test cases (a second model family)
        kind = "agent" if prompt.startswith("agent") else "judge" if "judge" in prompt or "review" in prompt else "factory"
        models.setdefault(kind, set()).add(t["model"])
    assert models == {"agent": {"fake-agent"}, "judge": {"fake-judge"}, "factory": {"fake-factory"}}
    cases = json.loads((run / "evalset.json").read_text())
    assert {c["provenance"]["generator_model"] for c in cases} == {"fake-factory"}


def test_selection_says_when_a_bigger_group_was_skipped(workshop):
    from forgeai.factory.loop import _next_patch

    def failure(i, category):
        return CaseResult(case_id=f"T-{i}", kind="answerable", split="dev", question="q",
                          answer={"answer": "a", "citations": [], "refused": False}, category=category)

    failures = [failure(1, "hallucination"), failure(2, "hallucination"), failure(3, "prompt_defect")]
    tried = {"rewrite:grounding_rules", "temperature=0"}  # hallucination's whole menu
    _, _, _, selection = _next_patch(workshop, definition(), failures, tried)
    assert selection.startswith("prompt_defect is the largest group with a patch left (hallucination 2: menu used up)")
