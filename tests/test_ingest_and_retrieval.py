from pathlib import Path

from forgeai.core.schemas import Chunking
from forgeai.ingest.chunking import chunk_docs, split_text
from forgeai.ingest.loaders import load_folder, usable
from forgeai.retrieval.index import HashEmbedder, HybridIndex
from tests.conftest import DEMOS


def test_bad_files_are_recorded_not_fatal(tmp_path: Path):
    (tmp_path / "good.txt").write_text("Annual leave is 24 working days per year for shore staff.")
    (tmp_path / "scan.pdf").write_bytes(b"%PDF-1.4 not really a pdf")
    (tmp_path / "blank.txt").write_text("   ")
    (tmp_path / "copy.txt").write_text("Annual leave is 24 working days per year for shore staff.")
    status = {d.record.name: d.record.status for d in load_folder(tmp_path)}
    assert status["scan.pdf"] == "unreadable" and status["blank.txt"] == "empty"
    assert sorted([status["copy.txt"], status["good.txt"]]) == ["ok", "skipped"]  # one copy kept


def test_split_text_respects_size():
    text = " ".join(f"Sentence number {i} is here." for i in range(200))
    chunks = split_text(text, size=300, overlap=50)
    assert len(chunks) > 5
    assert all(len(c) <= 360 for c in chunks)


def test_csv_rows_become_one_chunk_each():
    docs = usable(load_folder(DEMOS / "procurement" / "docs"))
    chunks = chunk_docs(docs, Chunking())
    rows = [c for c in chunks if c.doc == "catalogue.csv"]
    table = next(d for d in docs if d.table is not None)
    assert len(rows) == len(table.table)
    assert rows[0].text.startswith("part_no: NW-")


def test_hybrid_search_finds_an_exact_part_number():
    docs = usable(load_folder(DEMOS / "procurement" / "docs"))
    index = HybridIndex(chunk_docs(docs, Chunking()), HashEmbedder())
    part = next(c for c in index.chunks if c.doc == "catalogue.csv").text.split(";")[0].split(": ")[1]
    hits = index.search(f"price of {part}", top_k=3)
    assert part in hits[0].chunk.text


def test_per_doc_cap_limits_one_document():
    docs = usable(load_folder(DEMOS / "procurement" / "docs"))
    index = HybridIndex(chunk_docs(docs, Chunking()), HashEmbedder())
    hits = index.search("fuel injector nozzle price", top_k=6, per_doc_cap=2)
    assert sum(h.chunk.doc == "catalogue.csv" for h in hits) <= 2
