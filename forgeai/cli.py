"""Command line.

    python -m forgeai run demos/hr/docs --brief demos/hr/brief.txt --out runs/hr --auto
    python -m forgeai run demos/hr/docs --brief demos/hr/brief.txt --out runs/hr --resume
    python -m forgeai chat runs/hr
    python -m forgeai search demos/hr/docs "carry forward leave"
"""

import argparse
import sys
from pathlib import Path

from forgeai.config import load_settings
from forgeai.core.run import STAGES


def main(argv: list[str] | None = None) -> int:
    # Windows consoles default to cp1252; a model's non-breaking hyphen in a log line must not end the run
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(prog="forgeai", description="Build, test and repair an agent from a brief.")
    commands = parser.add_subparsers(dest="command", required=True)

    run = commands.add_parser("run", help="forge an agent from a folder of documents and a brief")
    run.add_argument("docs", type=Path)
    run.add_argument("--brief", required=True, help="a file with the brief, or the brief text itself")
    run.add_argument("--out", type=Path, required=True, help="run folder, e.g. runs/hr")
    run.add_argument("--auto", action="store_true", help="answer clarifying questions from the documents")
    run.add_argument("--review", action="store_true", help="pause so you can edit requirements.json")
    run.add_argument("--resume", action="store_true", help="continue from the last completed stage")
    run.add_argument("--from-stage", choices=STAGES, help="redo this stage and the ones after it")
    run.add_argument("--iterations", type=int, default=3, choices=[0, 1, 2, 3])

    chat = commands.add_parser("chat", help="talk to a forged agent")
    chat.add_argument("agent", type=Path, help="a run folder or an agent definition .json")

    search = commands.add_parser("search", help="try hybrid retrieval over a folder")
    search.add_argument("docs", type=Path)
    search.add_argument("query")

    audit = commands.add_parser("audit", help="hand-check the LLM judge on a blind sample of its verdicts")
    audit.add_argument("runs", type=Path, nargs="+", help="finished run folders, e.g. runs/hr runs/procurement")
    audit.add_argument("--out", type=Path, default=Path("runs/judge_audit"))
    audit.add_argument("--size", type=int, default=20)
    audit.add_argument("--score", action="store_true", help="compare your labels with the judge")
    audit.add_argument("--cross-judge", action="store_true",
                       help="re-grade the stored answers with the factory model (another family) and compare judges")

    args = parser.parse_args(argv)
    if args.command == "run":
        return _run(args)
    if args.command == "audit":
        return _audit(args)
    if args.command == "chat":
        from forgeai.runtime.cli_chat import chat_loop

        return chat_loop(args.agent, load_settings())
    return _search(args)


def _run(args) -> int:
    from forgeai.pipeline import forge

    if not args.docs.is_dir():
        print(f"{args.docs} is not a folder", file=sys.stderr)
        return 2
    brief_path = Path(args.brief)
    brief = brief_path.read_text(encoding="utf-8").strip() if brief_path.is_file() else args.brief.strip()
    if len(brief) < 20:
        print("The brief is too short to build from; write a few sentences.", file=sys.stderr)
        return 2

    ask = None if args.auto else _ask_in_terminal
    review = _review_in_terminal if args.review else None
    card = forge(args.docs, brief, args.out, load_settings(), ask_user=ask, review_requirements=review,
                 resume=args.resume, from_stage=args.from_stage, max_iterations=args.iterations)
    h = card["final"]["holdout"]
    print(f"\nDone. Holdout {h['passed']}/{h['total']} (95% interval {h['ci95'][0]:.0%}-{h['ci95'][1]:.0%}). "
          f"Report: {args.out / 'report.md'}\nChat with it: python -m forgeai chat {args.out}")
    return 0


def _audit(args) -> int:
    from forgeai.factory import judge_audit

    if args.cross_judge:
        r = judge_audit.cross_judge(args.runs, args.out, load_settings())
        print(f"{r['first_judge']} and {r['second_judge']} agree on {r['agree']}/{r['cases']} answers "
              f"(95% interval {r['ci95'][0]:.0%}-{r['ci95'][1]:.0%}); only {r['first_judge']} passed "
              f"{r['only_first_passed']}, only {r['second_judge']} passed {r['only_second_passed']}. "
              f"Skipped (judge error): {len(r['skipped'])}.")
        return 0
    if not args.score:
        sheet = judge_audit.sample_command(args.runs, args.out, args.size)
        print(f"Label every case in {sheet}, then run: python -m forgeai audit {' '.join(map(str, args.runs))} "
              f"--out {args.out} --score")
        return 0
    result = judge_audit.score(args.out)
    print(f"Judge agrees with you on {result['agree']}/{result['labelled']} "
          f"(95% interval {result['ci95'][0]:.0%}-{result['ci95'][1]:.0%}); "
          f"too strict {result['judge_too_strict']}, too lenient {result['judge_too_lenient']}.")
    if result["unlabelled"]:
        print(f"Unlabelled: {result['unlabelled']}")
    return 0


def _ask_in_terminal(question) -> str:
    print(f"\n? {question.text}\n  ({question.why})")
    return input("  your answer (Enter to let ForgeAI decide): ")


def _review_in_terminal(path: Path) -> None:
    print(f"\nRequirements are in {path}. Edit and save the file if you want changes, then press Enter.")
    input()


def _search(args) -> int:
    from forgeai.core.schemas import Chunking
    from forgeai.ingest.chunking import chunk_docs
    from forgeai.ingest.loaders import load_folder, usable
    from forgeai.retrieval.index import Embedder, HybridIndex

    index = HybridIndex(chunk_docs(usable(load_folder(args.docs)), Chunking()), Embedder(load_settings().embed_model))
    for hit in index.search(args.query, top_k=5):
        print(f"{hit.score:.2f} (cosine {hit.dense:.2f})  {hit.chunk.id}\n    {hit.chunk.text[:160]!r}")
    return 0
