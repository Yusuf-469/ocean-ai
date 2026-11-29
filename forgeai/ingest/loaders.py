"""Read a folder of documents without ever crashing on a bad file.

A scanned PDF, an empty file or an unknown format becomes a DocRecord with a
status explaining why, and the run carries on. The inventory is what the
interviewer and the data readiness report read.
"""

import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path

import pandas as pd

from forgeai.core.schemas import DocRecord

TEXT_TYPES = {".txt", ".md", ".markdown", ".rst"}
MAX_PAGES = 200
MAX_ROWS = 5000
MAX_BYTES = 20 * 1024 * 1024


@dataclass
class LoadedDoc:
    record: DocRecord
    pages: list[str] = field(default_factory=list)  # text per page (one entry for plain text)
    table: pd.DataFrame | None = None


def load_folder(folder: Path) -> list[LoadedDoc]:
    docs = []
    for path in sorted(folder.iterdir()):
        if path.is_file() and not path.name.startswith("."):
            docs.append(load_file(path))
    _mark_duplicates(docs)
    return docs


def load_file(path: Path) -> LoadedDoc:
    kind = path.suffix.lower().lstrip(".") or "unknown"
    record = DocRecord(name=path.name, kind=kind, status="ok")
    if path.stat().st_size > MAX_BYTES:
        record.status, record.detail = "skipped", f"larger than {MAX_BYTES // 1_000_000} MB"
        return LoadedDoc(record)

    record.sha256 = hashlib.sha256(path.read_bytes()).hexdigest()
    try:
        doc = _read(path, record)
    except Exception as error:  # a broken file must not stop the run
        record.status, record.detail = "unreadable", f"{type(error).__name__}: {error}"[:200]
        return LoadedDoc(record)

    text = "\n".join(doc.pages)
    record.chars = len(text)
    if doc.table is None and len(text.strip()) < 20:
        record.status = "empty"
        record.detail = "no extractable text (scanned or blank?)"
    record.headings = _headings(text)
    return doc


def _read(path: Path, record: DocRecord) -> LoadedDoc:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        pages = [(page.extract_text() or "") for page in reader.pages[:MAX_PAGES]]
        record.pages = len(reader.pages)
        if record.pages > MAX_PAGES:
            record.detail = f"only the first {MAX_PAGES} of {record.pages} pages were read"
        return LoadedDoc(record, pages=pages)

    if suffix == ".docx":
        import docx

        document = docx.Document(str(path))
        lines = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                lines.append(" | ".join(cell.text.strip() for cell in row.cells))
        record.pages = 1
        return LoadedDoc(record, pages=["\n".join(lines)])

    if suffix in (".csv", ".tsv"):
        table = pd.read_csv(path, sep="\t" if suffix == ".tsv" else ",", nrows=MAX_ROWS, dtype=str).fillna("")
        table.columns = [str(c).strip() for c in table.columns]
        record.rows, record.columns = len(table), list(table.columns)
        return LoadedDoc(record, pages=[table.to_csv(index=False)], table=table)

    if suffix == ".json":
        record.pages = 1
        return LoadedDoc(record, pages=[path.read_text(encoding="utf-8", errors="replace")])

    if suffix in TEXT_TYPES or _looks_like_text(path):
        record.pages = 1
        return LoadedDoc(record, pages=[path.read_text(encoding="utf-8", errors="replace")])

    record.status, record.detail = "skipped", "unsupported file type"
    return LoadedDoc(record)


def _looks_like_text(path: Path) -> bool:
    sample = path.read_bytes()[:2048]
    return b"\x00" not in sample and len(sample) > 0


def _headings(text: str) -> list[str]:
    """Short lines that look like titles: numbered, markdown, or Title Case without a full stop."""
    found = []
    for line in text.splitlines():
        line = line.strip()
        if not 3 <= len(line) <= 80 or line.endswith((".", ",", ";")):
            continue
        if line.startswith("#") or re.match(r"^\d+(\.\d+)*[.)]?\s+[A-Z]", line) or line.istitle():
            found.append(line.lstrip("# ").strip())
    return found[:25]


def _mark_duplicates(docs: list[LoadedDoc]) -> None:
    seen: dict[str, str] = {}
    for doc in docs:
        digest = doc.record.sha256
        if digest and digest in seen and doc.record.status == "ok":
            doc.record.status = "skipped"
            doc.record.detail = f"identical to {seen[digest]}"
        elif digest:
            seen.setdefault(digest, doc.record.name)


def usable(docs: list[LoadedDoc]) -> list[LoadedDoc]:
    return [d for d in docs if d.record.status == "ok"]
