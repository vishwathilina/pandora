from datetime import datetime
from enum import Enum
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel


class DocumentSource(str, Enum):
    PRELOADED = "preloaded"
    UPLOAD = "upload"


class DocumentStatus(str, Enum):
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"


class Document(SQLModel, table=True):
    __tablename__ = "documents"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    filename: str
    source: DocumentSource = Field(default=DocumentSource.UPLOAD)
    uploaded_by: UUID | None = Field(default=None, foreign_key="users.id")
    status: DocumentStatus = Field(default=DocumentStatus.PROCESSING)
    chunk_count: int = Field(default=0)
    error_message: str | None = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
