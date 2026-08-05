from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel


class ChatSessionOut(BaseModel):
    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime


class ChatMessageOut(BaseModel):
    id: UUID
    role: str
    content: str
    citations: list[dict[str, Any]]
    insufficient_evidence: bool
    created_at: datetime


class SendMessageRequest(BaseModel):
    content: str


class CreateSessionRequest(BaseModel):
    title: str | None = None
