"""Hybrid retrieval: dense (Qdrant) + keyword (BM25), fused with
Reciprocal Rank Fusion, then lightly reranked with lexical-overlap scoring.

This is the retrieval side of the RAG pipeline described in the plan.
"""

from dataclasses import dataclass
from typing import Any

from app.core.config import get_settings
from app.services import bm25_index, embeddings, vector_store

settings = get_settings()

RRF_K = 60


@dataclass
class RetrievedChunk:
    chunk_id: str
    text: str
    filename: str
    page: int | None
    section: str | None
    evidence_labels: list[str]
    dense_rank: int | None
    keyword_rank: int | None
    fused_score: float


def _rrf_fuse(
    dense_results: list[dict[str, Any]],
    keyword_results: list[dict[str, Any]],
) -> list[RetrievedChunk]:
    scores: dict[str, float] = {}
    payloads: dict[str, dict[str, Any]] = {}
    dense_ranks: dict[str, int] = {}
    keyword_ranks: dict[str, int] = {}

    for rank, item in enumerate(dense_results, start=1):
        scores[item["id"]] = scores.get(item["id"], 0.0) + 1.0 / (RRF_K + rank)
        payloads[item["id"]] = item
        dense_ranks[item["id"]] = rank

    for rank, item in enumerate(keyword_results, start=1):
        scores[item["id"]] = scores.get(item["id"], 0.0) + 1.0 / (RRF_K + rank)
        payloads.setdefault(item["id"], item)
        keyword_ranks[item["id"]] = rank

    fused = [
        RetrievedChunk(
            chunk_id=chunk_id,
            text=payloads[chunk_id].get("text", ""),
            filename=payloads[chunk_id].get("filename", "unknown"),
            page=payloads[chunk_id].get("page"),
            section=payloads[chunk_id].get("section"),
            evidence_labels=payloads[chunk_id].get("evidence_labels", []),
            dense_rank=dense_ranks.get(chunk_id),
            keyword_rank=keyword_ranks.get(chunk_id),
            fused_score=score,
        )
        for chunk_id, score in scores.items()
    ]
    fused.sort(key=lambda chunk: chunk.fused_score, reverse=True)
    return fused


async def hybrid_search(
    query: str,
    top_k: int | None = None,
    document_ids: list[str] | None = None,
) -> list[RetrievedChunk]:
    top_k = top_k or settings.retrieval_top_k
    fetch_limit = max(top_k * 3, 20)

    query_vector = await embeddings.embed_text(query)
    dense_results = await vector_store.dense_search(query_vector, fetch_limit, document_ids)

    index = bm25_index.get_bm25_index()
    if not index.is_ready:
        await index.rebuild()
    keyword_results = index.search(query, fetch_limit)
    if document_ids:
        keyword_results = [r for r in keyword_results if r.get("document_id") in document_ids]

    fused = _rrf_fuse(dense_results, keyword_results)
    return fused[:top_k]
