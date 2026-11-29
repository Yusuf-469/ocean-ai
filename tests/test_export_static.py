import json

from api import export_static


def test_export_writes_what_the_static_app_reads(tmp_path, monkeypatch):
    monkeypatch.setattr(export_static, "OUT", tmp_path)
    export_static.main(["procurement", "hr"])
    runs = json.loads((tmp_path / "runs.json").read_text(encoding="utf-8"))
    assert {r["run_id"] for r in runs} == {"procurement", "hr"}  # only the runs asked for
    card = json.loads((tmp_path / "runs/procurement/artifacts/scorecard.json").read_text(encoding="utf-8"))
    assert card["final"]["holdout"]["total"] == 11
    assert (tmp_path / "runs/procurement/artifacts/report.md").read_text(encoding="utf-8").strip()
    assert (tmp_path / "runs/procurement/events.jsonl").stat().st_size > 0
    assert json.loads((tmp_path / "runs/procurement/artifacts/traces.json").read_text(encoding="utf-8"))
    assert not list(tmp_path.rglob("*.json.json"))
