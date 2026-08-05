"""Thin wrapper around the Ollama API for chat generation (Gemma).

Works against Ollama Cloud (Turbo) using an API key, or a local Ollama
instance (leave OLLAMA_API_KEY blank and point OLLAMA_BASE_URL at
http://localhost:11434) — no code changes required either way.

Embeddings are handled separately by app.services.embeddings (local
fastembed), since Ollama Cloud's hosted embedding endpoint is not available
on the provisioned API key.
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
