"""In-process BM25 keyword index over all ingested chunks.

Qdrant handles the dense/semantic side of retrieval; this module provides the
keyword side of the hybrid pipeline (kept dependency-light — no ONNX/fastembed
requirement) so that app.services.retrieval can fuse both via RRF, satisfying
the "hybrid search using semantic and keyword retrieval" requirement.

The index is rebuilt from Qdrant payloads whenever a document is ingested or
deleted, and cached in-process. For the corpus sizes in scope for this
project (a few thousand chunks), rebuilding is fast enough to do eagerly.
"""

import re
from dataclasses import dataclass

from rank_bm25 import BM25Okapi

from app.services import vector_store

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> list[str]:
    return _TOKEN_RE.findall(text.lower())


@dataclass
class Bm25Entry:
    chunk_id: str
    payload: dict


class Bm25Index:
    def __init__(self) -> None:
        self._bm25: BM25Okapi | None = None
        self._entries: list[Bm25Entry] = []

    async def rebuild(self) -> None:
        chunks = await vector_store.scroll_all_chunks()
        self._entries = [Bm25Entry(chunk_id=chunk["id"], payload=chunk) for chunk in chunks]
        corpus = [_tokenize(entry.payload.get("text", "")) for entry in self._entries]
        self._bm25 = BM25Okapi(corpus) if corpus else None

    def search(self, query: str, limit: int) -> list[dict]:
        if self._bm25 is None or not self._entries:
            return []
        scores = self._bm25.get_scores(_tokenize(query))
        ranked = sorted(zip(scores, self._entries), key=lambda pair: pair[0], reverse=True)
        results = []
        for score, entry in ranked[:limit]:
            if score <= 0:
                continue
            results.append({"id": entry.chunk_id, "score": float(score), **entry.payload})
        return results

    @property
    def is_ready(self) -> bool:
        return self._bm25 is not None


_index = Bm25Index()


def get_bm25_index() -> Bm25Index:
    return _index
