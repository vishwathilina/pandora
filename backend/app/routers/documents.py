from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db.session import get_db
from app.deps import get_current_user
from app.models.document import Document, DocumentSource
from app.models.user import User
from app.schemas.document import DocumentOut
from app.services.ingestion import ingest_document

router = APIRouter(prefix="/documents", tags=["documents"])

MAX_UPLOAD_BYTES = 20 * 1024 * 1024


@router.get("", response_model=list[DocumentOut])
async def list_documents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Document]:
    result = await db.exec(select(Document).order_by(Document.created_at.desc()))
    return list(result.all())


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Document:
    if file.content_type not in ("application/pdf", "application/x-pdf"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only PDF documents are supported.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File exceeds the 20MB upload limit.")

    document = await ingest_document(
        db=db,
        filename=file.filename or "untitled.pdf",
        file_bytes=file_bytes,
        source=DocumentSource.UPLOAD,
        uploaded_by=current_user.id,
    )
    return document
