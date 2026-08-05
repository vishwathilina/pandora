from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central runtime configuration, sourced from environment variables / .env."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    app_name: str = "Pandora Knowledge Guardian"
    environment: Literal["development", "production"] = "development"
    cors_origins: str = "http://localhost:3000"

    # Auth
    jwt_secret: str = "change-me-in-env"
    jwt_algorithm: str = "HS256"
    jwt_expires_minutes: int = 60 * 24 * 7  # 7 days

    # Neon Postgres
    database_url: str = "postgresql+asyncpg://user:password@localhost:5432/pandora"

    # Upstash Redis (REST API)
    upstash_redis_rest_url: str = ""
    upstash_redis_rest_token: str = ""

    # Qdrant Cloud
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str = ""
    qdrant_collection: str = "pandora_chunks"

    # Ollama (Cloud or local) — chat generation only. Ollama Cloud's hosted
    # embedding endpoint returned 401 (unauthorized) for the provisioned key,
    # so dense-vector embeddings are produced locally instead (see
    # `embedding_model` below / app.services.embeddings).
    ollama_base_url: str = "https://ollama.com"
    ollama_api_key: str = ""
    ollama_chat_model: str = "gemma4:31b"

    # Local dense-vector embeddings via fastembed (ONNX, CPU, no external API).
    embedding_model: str = "BAAI/bge-small-en-v1.5"
    embedding_dim: int = 384

    # Retrieval
    retrieval_top_k: int = 8
    rerank_top_k: int = 5

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
