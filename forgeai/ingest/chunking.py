"""Split documents into retrievable chunks.

Prose: split on paragraphs first, then sentences, packing pieces up to `size`
characters with `overlap` characters carried into the next chunk.
Tables: one chunk per row, written as "column: value" pairs, so a part number
or an employee grade is an exact keyword BM25 can hit.
"""

import re

from forgeai.core.schemas import Chunk, Chunking
from forgeai.ingest.loaders import LoadedDoc

SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


def chunk_docs(docs: list[LoadedDoc], settings: Chunking) -> list[Chunk]:
    chunks: list[Chunk] = []
    for doc in docs:
        if doc.table is not None:
            chunks.extend(_row_chunks(doc))
        else:
            chunks.extend(_prose_chunks(doc, settings.size, settings.overlap))
    return chunks


def _row_chunks(doc: LoadedDoc) -> list[Chunk]:
    name = doc.record.name
    rows = []
    for index, row in enumerate(doc.table.to_dict(orient="records"), start=1):
        text = "; ".join(f"{column}: {value}" for column, value in row.items() if str(value).strip())
        rows.append(Chunk(id=f"{name}#r{index}", doc=name, text=text, location=f"row {index}"))
    return rows


def _prose_chunks(doc: LoadedDoc, size: int, overlap: int) -> list[Chunk]:
    name = doc.record.name
    chunks = []
    for page_number, page in enumerate(doc.pages, start=1):
        location = f"page {page_number}" if len(doc.pages) > 1 else ""
        for piece in split_text(page, size, overlap):
            chunks.append(Chunk(id=f"{name}#{len(chunks) + 1}", doc=name, text=piece, location=location))
    return chunks


def split_text(text: str, size: int, overlap: int) -> list[str]:
    text = re.sub(r"[ \t]+", " ", text).strip()
    if not text:
        return []

    pieces = []
    for paragraph in re.split(r"\n\s*\n", text):
        paragraph = paragraph.strip()
        if len(paragraph) <= size:
            pieces.append(paragraph)
        else:
            pieces.extend(_split_long(paragraph, size))

    chunks, current = [], ""
    for piece in pieces:
        if current and len(current) + len(piece) + 2 > size:
            chunks.append(current)
            tail = current[-overlap:] if overlap else ""
            # start the carried-over tail at a word boundary
            current = (tail[tail.find(" ") + 1 :] if " " in tail else tail) + "\n" + piece
        else:
            current = f"{current}\n\n{piece}" if current else piece
    if current:
        chunks.append(current)
    return [c.strip() for c in chunks if c.strip()]


def _split_long(paragraph: str, size: int) -> list[str]:
    out, current = [], ""
    for sentence in SENTENCE_END.split(paragraph):
        if len(sentence) > size:  # one enormous "sentence": hard cut
            out.extend(sentence[i : i + size] for i in range(0, len(sentence), size))
            continue
        if current and len(current) + len(sentence) + 1 > size:
            out.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        out.append(current)
    return out
