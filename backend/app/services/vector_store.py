"""Qdrant Cloud wrapper: collection lifecycle + dense-vector CRUD.

Keyword/BM25 scoring for hybrid search is handled separately in
app.services.bm25_index (pure-Python, no extra infra) and fused with these
dense results via RRF in app.services.retrieval.
"""

from typing import Any
from uuid import uuid4

from qdrant_client import AsyncQdrantClient, models

from app.core.config import get_settings

settings = get_settings()

_client: AsyncQdrantClient | None = None


def get_qdrant() -> AsyncQdrantClient:
    global _client
    if _client is None:
        _client = AsyncQdrantClient(
            url=settings.qdrant_url,
            api_key=settings.qdrant_api_key or None,
        )
    return _client


async def ensure_collection() -> None:
    client = get_qdrant()
    exists = await client.collection_exists(settings.qdrant_collection)
    if not exists:
        await client.create_collection(
            collection_name=settings.qdrant_collection,
            vectors_config=models.VectorParams(
                size=settings.embedding_dim,
                distance=models.Distance.COSINE,
            ),
        )
        await client.create_payload_index(
            collection_name=settings.qdrant_collection,
            field_name="document_id",
            field_schema=models.PayloadSchemaType.KEYWORD,
        )


async def upsert_chunks(
    vectors: list[list[float]],
    payloads: list[dict[str, Any]],
) -> list[str]:
    client = get_qdrant()
    ids = [str(uuid4()) for _ in vectors]
    points = [
        models.PointStruct(id=point_id, vector=vector, payload=payload)
        for point_id, vector, payload in zip(ids, vectors, payloads)
    ]
    await client.upsert(collection_name=settings.qdrant_collection, points=points)
    return ids


async def dense_search(
    query_vector: list[float],
    limit: int,
    document_ids: list[str] | None = None,
) -> list[dict[str, Any]]:
    client = get_qdrant()
    query_filter = None
    if document_ids:
        query_filter = models.Filter(
            must=[
                models.FieldCondition(
                    key="document_id",
                    match=models.MatchAny(any=document_ids),
                )
            ]
        )
    results = await client.query_points(
        collection_name=settings.qdrant_collection,
        query=query_vector,
        limit=limit,
        query_filter=query_filter,
        with_payload=True,
    )
    return [
        {"id": str(point.id), "score": point.score, **(point.payload or {})}
        for point in results.points
    ]


async def delete_document_chunks(document_id: str) -> None:
    client = get_qdrant()
    await client.delete(
        collection_name=settings.qdrant_collection,
        points_selector=models.FilterSelector(
            filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="document_id",
                        match=models.MatchValue(value=document_id),
                    )
                ]
            )
        ),
    )


async def scroll_all_chunks() -> list[dict[str, Any]]:
    """Fetches every chunk's payload (used to (re)build the in-memory BM25 index)."""
    client = get_qdrant()
    all_points: list[dict[str, Any]] = []
    offset = None
    while True:
        points, offset = await client.scroll(
            collection_name=settings.qdrant_collection,
            limit=256,
            offset=offset,
            with_payload=True,
            with_vectors=False,
        )
        all_points.extend(
            {"id": str(point.id), **(point.payload or {})} for point in points
        )
        if offset is None:
            break
    return all_points
