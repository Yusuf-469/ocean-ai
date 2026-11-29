from forgeai.core.schemas import Requirements, Topic
from forgeai.factory.tool_selector import Proposal, has_signal, vet


def hr_requirements() -> Requirements:
    return Requirements(
        agent_name="HR assistant", purpose="Answer HR policy questions for shore staff", audience="shore staff",
        tone="friendly", in_scope=["leave", "business travel", "code of conduct"],
        must_answer=[Topic(topic="annual leave"), Topic(topic="salary bands")],
    )


def procurement_requirements() -> Requirements:
    return Requirements(
        agent_name="Spares assistant", purpose="Find compatible spare parts by engine model", audience="buyers",
        tone="precise", capability_needs=["work out order totals for a given quantity", "find parts by part number"],
        must_answer=[Topic(topic="price"), Topic(topic="lead time")],
    )


def test_hr_agent_gets_no_weather_tool():
    proposals = [Proposal(name="weather", reason="staff travel", requirement_ref="business travel"),
                 Proposal(name="clock", reason="dates", requirement_ref="leave")]
    tools, decisions = vet(proposals, hr_requirements(), tables={})
    assert tools == []
    rejected = {d["tool"]: d["reason"] for d in decisions if not d["accepted"]}
    assert "weather" in rejected and "no requirement mentions" in rejected["weather"]


def test_procurement_gets_csv_lookup_and_calculator():
    proposals = [Proposal(name="calculator", reason="totals", requirement_ref="work out order totals")]
    tools, _ = vet(proposals, procurement_requirements(), tables={"catalogue.csv": ["part_no"]})
    assert {t.name for t in tools} == {"calculator", "csv_lookup"}


def test_csv_lookup_needs_a_csv():
    proposals = [Proposal(name="csv_lookup", reason="rows", requirement_ref="find parts by part number")]
    tools, decisions = vet(proposals, procurement_requirements(), tables={})
    assert tools == [] and decisions[0]["reason"] == "no CSV table among the documents"


def test_invented_requirement_reference_is_rejected():
    proposals = [Proposal(name="calculator", reason="x", requirement_ref="compute the CEO's bonus pool")]
    tools, decisions = vet(proposals, procurement_requirements(), tables={})
    assert tools == [] and "not in the requirements" in decisions[0]["reason"]


def customs_gap_requirements() -> Requirements:
    req = procurement_requirements()
    return req.model_copy(update={"capability_needs": [*req.capability_needs, "Calculate customs duty"],
                                  "unsupported_requests": ["Customs duty"]})


def test_unsupported_topic_cannot_be_a_tools_reason():
    only_the_gap = [Proposal(name="calculator", reason="Calculate customs duty",
                             requirement_ref="capability_needs: Calculate customs duty")]
    tools, decisions = vet(only_the_gap, customs_gap_requirements(), tables={})
    assert tools == [] and "documents support" in decisions[0]["reason"]

    gap_and_real_need = [Proposal(name="calculator", reason="Calculate customs duty",
                                  requirement_ref="Calculate customs duty, work out order totals")]
    tools, _ = vet(gap_and_real_need, customs_gap_requirements(), tables={})
    assert [t.name for t in tools] == ["calculator"]
    assert "customs" not in (tools[0].reason + tools[0].requirement_ref).lower()


def test_a_gap_is_not_a_signal_word_source():
    req = Requirements(agent_name="a", purpose="Answer import questions", audience="buyers", tone="plain",
                       capability_needs=["Calculate customs duty"], unsupported_requests=["Customs duty"])
    tools, decisions = vet([Proposal(name="calculator", reason="duty", requirement_ref="Calculate customs duty")],
                           req, tables={})
    assert tools == [] and "no requirement mentions" in decisions[0]["reason"]


def test_signals_match_word_starts_only():
    assert has_signal("give an accurate answer", ("rate",)) is None
    assert has_signal("the exchange rate today", ("rate",)) == "rate"


def test_citation_with_field_names_and_joined_requirements_still_counts():
    from forgeai.factory.tool_selector import ref_found

    text = "Calculate order totals for a quantity\nLook up records in catalogue.csv"
    assert ref_found("capability_needs: Calculate order totals, capability_needs: Calculate customs duty", text)
    assert not ref_found("capability_needs: Forecast the weather at sea", text)
