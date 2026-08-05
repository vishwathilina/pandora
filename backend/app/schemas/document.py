from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.document import DocumentSource, DocumentStatus


class DocumentOut(BaseModel):
    id: UUID
    filename: str
    source: DocumentSource
    status: DocumentStatus
    chunk_count: int
    error_message: str | None
    created_at: datetime
