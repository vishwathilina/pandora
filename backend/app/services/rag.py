"""Grounded, persona-aware, evidence-preserving answer generation.

Ties together hybrid retrieval (app.services.retrieval) and the Ollama Gemma
client (app.services.llm) into the response-builder pipeline described in the
plan: context assembly -> conflict/evidence-preserving prompt -> generation ->
citation attachment -> insufficient-evidence handling.
"""

from collections.abc import AsyncGenerator
from dataclasses import dataclass
from typing import Any

from app.models.user import NaviRole
from app.services import llm
from app.services.retrieval import RetrievedChunk, hybrid_search

INSUFFICIENT_EVIDENCE_MESSAGE = (
    "The available Pandora knowledge base does not contain sufficient evidence "
    "to answer this question."
)

# Below this fused RRF score, retrieved context is considered too weak to ground an answer.
MIN_FUSED_SCORE = 0.01

ROLE_INSTRUCTIONS = {
    NaviRole.RESEARCHER: (
        "This reader is a Researcher. Be technical and precise, include specific "
        "measurements, data points, and note confidence/uncertainty levels explicitly."
    ),
    NaviRole.GUARDIAN: (
        "This reader is a Guardian (field responder). Lead with clear, prioritized, "
        "actionable steps. Be concise and action-oriented; safety first."
    ),
    NaviRole.CITIZEN: (
        "This reader is a Citizen. Use plain, accessible language, avoid jargon, and "
        "briefly explain any technical terms you must use."
    ),
}

SYSTEM_PROMPT_TEMPLATE = """You are the Pandora Knowledge Guardian, an AI companion embodied \
as a Navi's soul-animal ({soul_animal}). You help guardians, researchers, and citizens of \
Pandora using ONLY the CONTEXT provided with each question.

Rules you must always follow:
1. Answer only using the provided CONTEXT. Never invent facts from outside knowledge.
2. Cite every claim using the bracketed source tags exactly as given in the context (e.g. [S1], [S2]).
3. The context labels some content as verified observation, community tradition, provisional \
interpretation, modeled estimate, or disputed report. Preserve these distinctions explicitly in \
your answer instead of flattening them into a single confident claim.
4. If sources disagree or conflict, describe the disagreement plainly rather than silently \
choosing one side.
5. If the CONTEXT does not contain enough information to answer, reply with exactly this \
sentence: "{fallback}" and briefly note what evidence is missing. Do not fabricate anything.
6. {role_instruction}
"""


@dataclass
class GenerationResult:
    insufficient_evidence: bool
    citations: list[dict[str, Any]]


def _build_context_block(chunks: list[RetrievedChunk]) -> str:
    lines = []
    for index, chunk in enumerate(chunks, start=1):
        labels = ", ".join(chunk.evidence_labels) if chunk.evidence_labels else "unlabeled"
        location = f"page {chunk.page}" if chunk.page else "unknown location"
        section = f", section \"{chunk.section}\"" if chunk.section else ""
        lines.append(
            f"[S{index}] Source: {chunk.filename} ({location}{section}). "
            f"Evidence: {labels}.\n{chunk.text}"
        )
    return "\n\n".join(lines)


def _citations_from_chunks(chunks: list[RetrievedChunk]) -> list[dict[str, Any]]:
    citations = []
    for index, chunk in enumerate(chunks, start=1):
        citations.append(
            {
                "tag": f"S{index}",
                "document": chunk.filename,
                "page": chunk.page,
                "section": chunk.section,
                "excerpt": chunk.text[:320],
                "evidence_labels": chunk.evidence_labels,
                "relevance_score": round(chunk.fused_score, 4),
            }
        )
    return citations


async def generate_answer_stream(
    question: str,
    role: NaviRole,
    soul_animal: str,
    history: list[dict[str, str]],
) -> AsyncGenerator[dict[str, Any], None]:
    """Yields {"type": "token", "content": str} chunks, then a final
    {"type": "done", "citations": [...], "insufficient_evidence": bool} event.
    """
    chunks = await hybrid_search(question)
    has_evidence = bool(chunks) and chunks[0].fused_score >= MIN_FUSED_SCORE

    if not has_evidence:
        yield {"type": "token", "content": INSUFFICIENT_EVIDENCE_MESSAGE}
        yield {"type": "done", "citations": [], "insufficient_evidence": True}
        return

    context_block = _build_context_block(chunks)
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        soul_animal=soul_animal,
        fallback=INSUFFICIENT_EVIDENCE_MESSAGE,
        role_instruction=ROLE_INSTRUCTIONS[role],
    )

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    messages.append(
        {
            "role": "user",
            "content": f"CONTEXT:\n{context_block}\n\nQUESTION: {question}",
        }
    )

    full_answer_parts: list[str] = []
    async for token in llm.stream_chat(messages):
        full_answer_parts.append(token)
        yield {"type": "token", "content": token}

    full_answer = "".join(full_answer_parts)
    insufficient = INSUFFICIENT_EVIDENCE_MESSAGE in full_answer
    citations = [] if insufficient else _citations_from_chunks(chunks)

    yield {"type": "done", "citations": citations, "insufficient_evidence": insufficient}
