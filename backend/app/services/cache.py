"""Upstash Redis (REST) wrapper used for login rate-limiting and short-term
conversation memory caching, per the plan's caching layer.
"""

import json
import time
from typing import Any
from uuid import UUID

from upstash_redis.asyncio import Redis

from app.core.config import get_settings

settings = get_settings()

_client: Redis | None = None


def get_redis() -> Redis | None:
    global _client
    if not settings.upstash_redis_rest_url or not settings.upstash_redis_rest_token:
        return None
    if _client is None:
        _client = Redis(
            url=settings.upstash_redis_rest_url,
            token=settings.upstash_redis_rest_token,
        )
    return _client


LOGIN_RATE_LIMIT_WINDOW_SECONDS = 60
LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 8
SESSION_MEMORY_TTL_SECONDS = 60 * 60 * 6  # 6 hours
SESSION_MEMORY_MAX_MESSAGES = 12


async def check_login_rate_limit(navi_id: str) -> bool:
    """Returns True if the login attempt is allowed, False if rate-limited.

    Falls back to "allowed" when Redis isn't configured, so local dev works
    without Upstash credentials.
    """
    redis = get_redis()
    if redis is None:
        return True

    key = f"login_attempts:{navi_id}"
    attempts = await redis.incr(key)
    if attempts == 1:
        await redis.expire(key, LOGIN_RATE_LIMIT_WINDOW_SECONDS)
    return attempts <= LOGIN_RATE_LIMIT_MAX_ATTEMPTS


async def get_session_memory(session_id: UUID) -> list[dict[str, Any]]:
    redis = get_redis()
    if redis is None:
        return []
    raw = await redis.get(f"session_memory:{session_id}")
    if not raw:
        return []
    try:
        return json.loads(raw)
    except (TypeError, ValueError):
        return []


async def append_session_memory(session_id: UUID, role: str, content: str) -> None:
    redis = get_redis()
    if redis is None:
        return
    history = await get_session_memory(session_id)
    history.append({"role": role, "content": content, "ts": time.time()})
    history = history[-SESSION_MEMORY_MAX_MESSAGES:]
    await redis.set(
        f"session_memory:{session_id}",
        json.dumps(history),
        ex=SESSION_MEMORY_TTL_SECONDS,
    )


async def clear_session_memory(session_id: UUID) -> None:
    redis = get_redis()
    if redis is None:
        return
    await redis.delete(f"session_memory:{session_id}")
