"""Chapter/section-aware chunking for Pandora knowledge documents."""

import re
from dataclasses import dataclass

CHUNK_TARGET_CHARS = 1100
CHUNK_OVERLAP_CHARS = 150

_CHAPTER_RE = re.compile(r"^\s*(\d{1,2})\.\s+([A-Z][^\n]{3,80})$")
_SUBSECTION_RE = re.compile(r"^\s*(\d{1,2}\.\d{1,2})\s+([A-Z][^\n]{3,80})$")

EVIDENCE_LABELS = [
    "verified observation",
    "community tradition",
    "provisional interpretation",
    "modeled estimate",
    "disputed report",
]


@dataclass
class PageText:
    page_number: int
    text: str


@dataclass
class Chunk:
    text: str
    page_number: int
    section: str | None
    evidence_labels: list[str]
    chunk_index: int


def _detect_section(line: str, current: str | None) -> str | None:
    match = _SUBSECTION_RE.match(line) or _CHAPTER_RE.match(line)
    if match:
        return match.group(2).strip() if match.lastindex and match.lastindex >= 2 else line.strip()
    return current


def _detect_evidence_labels(text: str) -> list[str]:
    lowered = text.lower()
    return [label for label in EVIDENCE_LABELS if label in lowered]


def chunk_pages(pages: list[PageText]) -> list[Chunk]:
    """Greedily packs paragraphs into ~CHUNK_TARGET_CHARS chunks, tracking the
    originating page and nearest chapter/section heading for each chunk.
    """
    chunks: list[Chunk] = []
    buffer = ""
    buffer_page = pages[0].page_number if pages else 1
    current_section: str | None = None
    chunk_index = 0

    def flush() -> None:
        nonlocal buffer, chunk_index
        text = buffer.strip()
        if text:
            chunks.append(
                Chunk(
                    text=text,
                    page_number=buffer_page,
                    section=current_section,
                    evidence_labels=_detect_evidence_labels(text),
                    chunk_index=chunk_index,
                )
            )
            chunk_index += 1
        buffer = ""

    for page in pages:
        for raw_line in page.text.splitlines():
            line = raw_line.strip()
            if not line:
                continue
            current_section = _detect_section(line, current_section)

            if not buffer:
                buffer_page = page.page_number

            candidate = f"{buffer}\n{line}" if buffer else line
            if len(candidate) > CHUNK_TARGET_CHARS and buffer:
                overlap = buffer[-CHUNK_OVERLAP_CHARS:]
                flush()
                buffer = f"{overlap}\n{line}".strip()
                buffer_page = page.page_number
            else:
                buffer = candidate

    flush()
    return chunks
