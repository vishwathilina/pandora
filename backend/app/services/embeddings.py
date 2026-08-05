"""Local dense-vector embeddings via fastembed (ONNX, CPU-only, no external API).

Ollama Cloud's hosted `/api/embed` endpoint returned 401 Unauthorized for the
provisioned API key (embeddings are apparently not included in this Cloud
plan), so embeddings are produced locally instead. Ollama Cloud is still used
for chat generation (see app.services.llm). Model weights are downloaded
once from Hugging Face on first use and cached under the process's home dir.
"""

import asyncio
from typing import TYPE_CHECKING

from app.core.config import get_settings

if TYPE_CHECKING:
    from fastembed import TextEmbedding

settings = get_settings()

_model: "TextEmbedding | None" = None
_lock = asyncio.Lock()


def _load_model() -> "TextEmbedding":
    from fastembed import TextEmbedding

    return TextEmbedding(model_name=settings.embedding_model)


async def _get_model() -> "TextEmbedding":
    global _model
    if _model is None:
        async with _lock:
            if _model is None:
                _model = await asyncio.to_thread(_load_model)
    return _model


async def embed_text(text: str) -> list[float]:
    vectors = await embed_texts([text])
    return vectors[0]


async def embed_texts(texts: list[str]) -> list[list[float]]:
    model = await _get_model()

    def _run() -> list[list[float]]:
        return [vector.tolist() for vector in model.embed(texts)]

    return await asyncio.to_thread(_run)
