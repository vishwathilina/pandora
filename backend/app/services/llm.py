"""Thin wrapper around the Ollama API for chat (Gemma) and embeddings.

Works against Ollama Cloud (Turbo) using an API key, or a local Ollama
instance (leave OLLAMA_API_KEY blank and point OLLAMA_BASE_URL at
http://localhost:11434) — no code changes required either way.
"""

from collections.abc import AsyncGenerator

import httpx

from app.core.config import get_settings

settings = get_settings()


def _headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    if settings.ollama_api_key:
        headers["Authorization"] = f"Bearer {settings.ollama_api_key}"
    return headers


async def embed_text(text: str) -> list[float]:
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            f"{settings.ollama_base_url}/api/embed",
            headers=_headers(),
            json={"model": settings.ollama_embed_model, "input": text},
        )
        response.raise_for_status()
        data = response.json()
        embeddings = data.get("embeddings") or [data.get("embedding")]
        return embeddings[0]


async def embed_texts(texts: list[str]) -> list[list[float]]:
    async with httpx.AsyncClient(timeout=120) as client:
        response = await client.post(
            f"{settings.ollama_base_url}/api/embed",
            headers=_headers(),
            json={"model": settings.ollama_embed_model, "input": texts},
        )
        response.raise_for_status()
        data = response.json()
        return data.get("embeddings", [])


async def stream_chat(messages: list[dict[str, str]]) -> AsyncGenerator[str, None]:
    """Streams response text chunks from Ollama's /api/chat endpoint."""
    import json

    async with httpx.AsyncClient(timeout=180) as client:
        async with client.stream(
            "POST",
            f"{settings.ollama_base_url}/api/chat",
            headers=_headers(),
            json={
                "model": settings.ollama_chat_model,
                "messages": messages,
                "stream": True,
            },
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line.strip():
                    continue
                try:
                    chunk = json.loads(line)
                except ValueError:
                    continue
                content = chunk.get("message", {}).get("content", "")
                if content:
                    yield content
                if chunk.get("done"):
                    break


async def chat_completion(messages: list[dict[str, str]]) -> str:
    """Non-streaming helper, used for internal checks (e.g. groundedness)."""
    parts = []
    async for chunk in stream_chat(messages):
        parts.append(chunk)
    return "".join(parts)
