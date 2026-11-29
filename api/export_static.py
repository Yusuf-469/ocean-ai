"""Snapshot what the API serves for the finished runs, so the React app can be hosted as static files.

    python -m api.export_static        # writes web/public/data/, then: cd web && npm run build:static

Every file is the API's own response, produced by the same functions, so the hosted pages show exactly
what the local app shows. Re-run it after a new demo run.
"""

import json
import shutil

from api.app import ROOT, demos, list_agents, list_artifacts, list_runs, read_artifact, run_path

OUT = ROOT / "web" / "public" / "data"


def write(path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(data if isinstance(data, str) else json.dumps(data, ensure_ascii=False), encoding="utf-8")


def main() -> None:
    shutil.rmtree(OUT, ignore_errors=True)
    runs = [r for r in list_runs() if r["status"] == "shipped"]
    write(OUT / "runs.json", runs)
    write(OUT / "demos.json", demos())
    write(OUT / "agents.json", [a for a in list_agents() if a["run_id"] in {r["run_id"] for r in runs}])
    for run in runs:
        rid, folder = run["run_id"], OUT / "runs" / run["run_id"]
        write(folder / "summary.json", run)
        names = list_artifacts(rid)
        write(folder / "artifacts.json", names)
        for name in names:
            response = read_artifact(rid, name)
            # .json and .jsonl both come back as JSON; md/txt as text, kept under their own name
            write(folder / "artifacts" / (name if name.endswith((".md", ".txt")) else f"{name}.json"),
                  response.body.decode("utf-8"))
        shutil.copy(run_path(rid) / "events.jsonl", folder / "events.jsonl")
    print(f"wrote {len(runs)} runs to {OUT}")


if __name__ == "__main__":
    main()
