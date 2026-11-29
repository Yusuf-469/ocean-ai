from datetime import date

import pandas as pd
import pytest

from forgeai.tools import calculator, clock, csv_lookup
from forgeai.tools.registry import run_tool

TABLE = pd.DataFrame({
    "part_no": ["NW-INJ-1361", "NW-FLT-1003", "NW-FLT-1007"],
    "engine_model": ["6L32", "6S50MC-C", "6S50MC-C"],
    "unit_price_usd": ["742.10", "76.57", "61.40"],
})


def test_calculator_does_arithmetic():
    assert calculator.calculate("12 * 48.5 + 120") == 702.0
    assert calculator.format_number(702.0) == "702"
    assert calculator.format_number(2 / 3) == "0.67"


@pytest.mark.parametrize("expression", ["__import__('os')", "open('x')", "a + 1", "2 ** 999999", "[1, 2]"])
def test_calculator_rejects_anything_but_numbers(expression):
    with pytest.raises((ValueError, SyntaxError)):
        calculator.calculate(expression)


def test_csv_lookup_filters_and_selects():
    out = csv_lookup.run({"filters": [{"column": "engine_model", "op": "equals", "value": "6s50mc-c"}],
                          "columns": ["part_no"]}, {"tables": {"catalogue.csv": TABLE}})
    assert out["matched"] == 2
    assert out["rows"] == [{"part_no": "NW-FLT-1003"}, {"part_no": "NW-FLT-1007"}]


def test_csv_lookup_numeric_filter():
    out = csv_lookup.run({"filters": [{"column": "UNIT_PRICE_USD", "op": "lt", "value": "100"}]},
                         {"tables": {"catalogue.csv": TABLE}})
    assert out["matched"] == 2


def test_csv_lookup_unknown_column_is_an_error_not_a_crash():
    out = run_tool("csv_lookup", {"filters": [{"column": "salary", "op": "equals", "value": "x"}]},
                   {"tables": {"catalogue.csv": TABLE}}, allowed=["csv_lookup"])
    assert "unknown column" in out["error"]


def test_tools_outside_the_definition_cannot_run():
    out = run_tool("weather", {"location": "Mumbai"}, {}, allowed=["calculator"])
    assert "not available" in out["error"]


def test_clock_counts_days():
    out = clock.run({"days_until": "2026-12-25"}, {"today": date(2026, 11, 26)})
    assert out["days_until"] == 29


def test_csv_lookup_accepts_filters_sent_as_a_json_string():
    # llama3.1:8b sends array arguments as strings; this crashed the tool before
    out = csv_lookup.run({"filters": '[{"column": "engine_model", "op": "equals", "value": "6s50mc-c"}]',
                          "columns": '["part_no"]'}, {"tables": {"catalogue.csv": TABLE}})
    assert out["matched"] >= 1 and list(out["rows"][0]) == ["part_no"]
    bad = run_tool("csv_lookup", {"filters": "part_no is NW-1"}, {"tables": {"catalogue.csv": TABLE}}, allowed=["csv_lookup"])
    assert "must be a list" in bad["error"]


def test_filter_without_an_op_matches_text_inside_the_cell():
    # gpt-oss-20b left out "op" and asked for "Starting air valve"; the cell is "Starting air valve, 6S50MC-C"
    out = csv_lookup.run({"filters": [{"column": "engine_model", "value": "6S50"}]}, {"tables": {"catalogue.csv": TABLE}})
    assert out["matched"] == 2  # "equals" would have matched nothing
