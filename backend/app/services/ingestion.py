import io
from uuid import UUID, uuid4

from pypdf import PdfReader
from sqlmodel.ext.asyncio.session import AsyncSession

from app.models.document import Document, DocumentSource, DocumentStatus
from app.services import bm25_index, llm, vector_store
from app.services.chunking import PageText, chunk_pages

EMBED_BATCH_SIZE = 16


def extract_pages(file_bytes: bytes) -> list[PageText]:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages: list[PageText] = []
    for index, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if text.strip():
            pages.append(PageText(page_number=index, text=text))
    return pages


async def ingest_document(
    db: AsyncSession,
    filename: str,
    file_bytes: bytes,
    source: DocumentSource,
    uploaded_by: UUID | None,
) -> Document:
    document = Document(
        id=uuid4(),
        filename=filename,
        source=source,
        uploaded_by=uploaded_by,
        status=DocumentStatus.PROCESSING,
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)

    try:
        pages = extract_pages(file_bytes)
        chunks = chunk_pages(pages)
        if not chunks:
            raise ValueError("No extractable text found in this document.")

        await vector_store.ensure_collection()

        for batch_start in range(0, len(chunks), EMBED_BATCH_SIZE):
            batch = chunks[batch_start : batch_start + EMBED_BATCH_SIZE]
            vectors = await llm.embed_texts([chunk.text for chunk in batch])
            payloads = [
                {
                    "document_id": str(document.id),
                    "filename": filename,
                    "page": chunk.page_number,
                    "section": chunk.section,
                    "chunk_index": chunk.chunk_index,
                    "text": chunk.text,
                    "evidence_labels": chunk.evidence_labels,
                }
                for chunk in batch
            ]
            await vector_store.upsert_chunks(vectors, payloads)

        document.status = DocumentStatus.READY
        document.chunk_count = len(chunks)
        db.add(document)
        await db.commit()
        await db.refresh(document)

        await bm25_index.get_bm25_index().rebuild()
    except Exception as exc:  # noqa: BLE001 - surfaced to the caller via document status
        document.status = DocumentStatus.FAILED
        document.error_message = str(exc)[:500]
        db.add(document)
        await db.commit()
        await db.refresh(document)

    return document
