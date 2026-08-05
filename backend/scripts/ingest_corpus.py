"""One-off script to seed the shared knowledge base with the Pandora RAG
knowledge corpus PDF. Run from the backend/ directory with the venv active:

    python scripts/ingest_corpus.py [path-to-pdf]

Requires DATABASE_URL, QDRANT_URL/QDRANT_API_KEY, and OLLAMA_* env vars to be
configured (via .env) and reachable.
"""

import asyncio
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[1]))

from sqlmodel import select  # noqa: E402

from app.db.session import AsyncSessionLocal  # noqa: E402
from app.models.document import Document, DocumentSource, DocumentStatus  # noqa: E402
from app.services.ingestion import ingest_document  # noqa: E402

DEFAULT_PDF = Path(__file__).resolve().parents[2] / "Pandora_RAG_Knowledge_2026.pdf"


async def main() -> None:
    pdf_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    if not pdf_path.exists():
        raise SystemExit(f"PDF not found: {pdf_path}")

    async with AsyncSessionLocal() as db:
        existing = await db.exec(
            select(Document).where(
                Document.filename == pdf_path.name,
                Document.source == DocumentSource.PRELOADED,
            )
        )
        existing_doc = existing.first()
        if existing_doc is not None:
            if existing_doc.status == DocumentStatus.READY:
                print(f"'{pdf_path.name}' is already ingested as a preloaded document. Skipping.")
                return
            print(
                f"Re-ingesting '{pdf_path.name}' (previous status: {existing_doc.status})..."
            )
            await db.delete(existing_doc)
            await db.commit()

        print(f"Ingesting {pdf_path.name} as the base knowledge corpus...")
        document = await ingest_document(
            db=db,
            filename=pdf_path.name,
            file_bytes=pdf_path.read_bytes(),
            source=DocumentSource.PRELOADED,
            uploaded_by=None,
        )
        print(f"Done. status={document.status} chunks={document.chunk_count}")
        if document.error_message:
            print(f"error: {document.error_message}")


if __name__ == "__main__":
    asyncio.run(main())
