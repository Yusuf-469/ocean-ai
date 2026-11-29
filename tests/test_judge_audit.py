import json

from forgeai.factory import judge_audit
from forgeai.pipeline import forge
from forgeai.retrieval.index import HashEmbedder
from tests.conftest import DEMOS
from tests.fakes import FakeModel


def test_sheet_from_a_real_run_never_shows_the_judges_verdict(tmp_path, settings):
    run = tmp_path / "hr"
    forge(DEMOS / "hr" / "docs", (DEMOS / "hr" / "brief.txt").read_text(), run, settings,
          responder=FakeModel(), embedder=HashEmbedder(), echo=False, max_iterations=0)
    sheet = judge_audit.sample_command([run], tmp_path / "audit", size=6).read_text(encoding="utf-8")
    cases = sheet.split("\n### ")[1:]
    assert len(cases) == len(json.loads((tmp_path / "audit" / judge_audit.KEY).read_text()))
    assert all("Your label: \n" in case and "judge" not in case.lower() for case in cases)


def test_score_splits_disagreements_by_direction_and_skips_blank_labels(tmp_path):
    key = [{"n": 1, "run": "hr", "case_id": "T-01", "judge_passed": True, "fact_recall": 1.0, "unsupported": []},
           {"n": 2, "run": "hr", "case_id": "T-02", "judge_passed": False, "fact_recall": 1.0,
            "unsupported": ["no early payment discount"]},
           {"n": 3, "run": "hr", "case_id": "T-03", "judge_passed": False, "fact_recall": 0.2, "unsupported": []},
           {"n": 4, "run": "hr", "case_id": "T-04", "judge_passed": True, "fact_recall": 1.0, "unsupported": []}]
    (tmp_path / judge_audit.KEY).write_text(json.dumps(key))
    (tmp_path / judge_audit.SHEET).write_text(
        "# sheet\n\n### 1. hr T-01\nYour label: pass\n\n### 2. hr T-02\nYour label: PASS - the terms say net 45\n\n"
        "### 3. hr T-03\nYour label: \n\n### 4. hr T-04\nYour label: fail - invents a fee\n")

    result = judge_audit.score(tmp_path)

    assert result["unlabelled"] == [3]  # a blank label must not borrow the next case's label
    assert (result["agree"], result["judge_too_strict"], result["judge_too_lenient"]) == (1, 1, 1)
    assert [d["your_note"] for d in result["disagreements"]] == ["the terms say net 45", "invents a fee"]
