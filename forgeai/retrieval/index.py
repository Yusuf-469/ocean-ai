"""Hybrid retrieval: BM25 for exact terms, dense vectors for paraphrase.

Scores from the two retrievers live on different scales, so each is min-max
normalised over the candidate set before mixing:

    fused = bm25_weight * bm25_norm + (1 - bm25_weight) * dense_norm

Normalised scores always put the best hit at 1.0, which says nothing about
whether the best hit is any good. So each hit also keeps its raw cosine
similarity, and the runtime's refusal guard reads that absolute number.
"""

import re
import zlib
from dataclasses import dataclass
from functools import lru_cache

import faiss
import numpy as np
from rank_bm25 import BM25Okapi

from forgeai.core.schemas import Chunk

TOKEN = re.compile(r"[a-z0-9]+(?:[-./][a-z0-9]+)*")
STOPWORDS = set(
    "a an and are as at be by can do does for from has have how i if in is it of on or "
    "our should that the their this to was what when where which who will with you your".split()
)


def tokenize(text: str) -> list[str]:
    return [t for t in TOKEN.findall(text.lower()) if t not in STOPWORDS]


class Embedder:
    """sentence-transformers, loaded once per process. Vectors come back L2-normalised."""

    def __init__(self, model_name: str):
        self.model_name = model_name
        self._cache: dict[str, np.ndarray] = {}

    @property
    def model(self):
        return _load_model(self.model_name)

    def encode(self, texts: list[str]) -> np.ndarray:
        missing = [t for t in dict.fromkeys(texts) if t not in self._cache]
        if missing:
            vectors = self.model.encode(missing, batch_size=32, normalize_embeddings=True, show_progress_bar=False)
            self._cache.update(zip(missing, np.asarray(vectors, dtype="float32")))
        return np.stack([self._cache[t] for t in texts]) if texts else np.zeros((0, 1), dtype="float32")


@lru_cache(maxsize=2)
def _load_model(name: str):
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(name, device="cpu")


class HashEmbedder:
    """Offline stand-in for tests: bag of hashed tokens. Same interface, no download."""

    def __init__(self, dims: int = 256):
        self.dims = dims

    def encode(self, texts: list[str]) -> np.ndarray:
        out = np.zeros((len(texts), self.dims), dtype="float32")
        for row, text in enumerate(texts):
            for token in tokenize(text):
                out[row, zlib.crc32(token.encode()) % self.dims] += 1.0
        norms = np.linalg.norm(out, axis=1, keepdims=True)
        return out / np.where(norms == 0, 1, norms)


@dataclass
class Hit:
    chunk: Chunk
    score: float  # fused, 0..1 within this query
    dense: float  # raw cosine similarity
    bm25: float  # raw BM25 score

    def as_dict(self) -> dict:
        return {
            "chunk_id": self.chunk.id,
            "doc": self.chunk.doc,
            "location": self.chunk.location,
            "score": round(self.score, 4),
            "dense": round(self.dense, 4),
            "bm25": round(self.bm25, 3),
        }


class HybridIndex:
    def __init__(self, chunks: list[Chunk], embedder):
        if not chunks:
            raise ValueError("cannot build an index with no chunks; every document was empty or unreadable")
        self.chunks = chunks
        self.by_id = {c.id: c for c in chunks}
        self.embedder = embedder
        self.bm25 = BM25Okapi([tokenize(c.text) or ["_"] for c in chunks])
        vectors = embedder.encode([c.text for c in chunks])
        self.faiss = faiss.IndexFlatIP(vectors.shape[1])  # inner product == cosine on unit vectors
        self.faiss.add(vectors)

    def search(self, query: str, top_k: int = 5, bm25_weight: float = 0.4, per_doc_cap: int = 0) -> list[Hit]:
        pool = min(len(self.chunks), max(top_k * 4, 20))
        query_vector = self.embedder.encode([query])
        dense_scores, dense_ids = self.faiss.search(query_vector, pool)
        dense = {int(i): float(s) for i, s in zip(dense_ids[0], dense_scores[0]) if i >= 0}

        bm25_all = self.bm25.get_scores(tokenize(query) or ["_"])
        bm25_top = np.argsort(bm25_all)[::-1][:pool]
        candidates = set(dense) | {int(i) for i in bm25_top if bm25_all[i] > 0}

        missing = [i for i in candidates if i not in dense]
        if missing:  # cosine for BM25-only candidates, so every hit has both numbers
            vectors = self.embedder.encode([self.chunks[i].text for i in missing])
            for i, value in zip(missing, vectors @ query_vector[0]):
                dense[i] = float(value)

        ids = sorted(candidates)
        dense_norm = _minmax([dense[i] for i in ids])
        bm25_norm = _minmax([float(bm25_all[i]) for i in ids])
        hits = [
            Hit(self.chunks[i], bm25_weight * b + (1 - bm25_weight) * d, dense[i], float(bm25_all[i]))
            for i, d, b in zip(ids, dense_norm, bm25_norm)
        ]
        hits.sort(key=lambda h: h.score, reverse=True)

        if per_doc_cap:
            per_doc: dict[str, int] = {}
            capped = []
            for hit in hits:
                if per_doc.get(hit.chunk.doc, 0) < per_doc_cap:
                    capped.append(hit)
                    per_doc[hit.chunk.doc] = per_doc.get(hit.chunk.doc, 0) + 1
            hits = capped
        return hits[:top_k]


def _minmax(values: list[float]) -> list[float]:
    if not values:
        return []
    low, high = min(values), max(values)
    if high - low < 1e-9:
        return [1.0 if high > 0 else 0.0 for _ in values]
    return [(v - low) / (high - low) for v in values]
