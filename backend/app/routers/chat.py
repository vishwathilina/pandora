import json
import logging
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db.session import get_db
from app.deps import get_current_user
from app.models.chat import ChatMessage, ChatSession, MessageRole
from app.models.user import User
from app.schemas.chat import SendMessageRequest
from app.services.cache import append_session_memory, get_session_memory
from app.services.rag import generate_answer_stream

router = APIRouter(prefix="/chat", tags=["chat"])
logger = logging.getLogger(__name__)

MAX_HISTORY_TURNS = 6
GENERATION_FAILURE_MESSAGE = (
    "I lost the current for a moment and could not reach my thoughts. Please try asking again."
)


def _sse(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"


def _auto_title(content: str) -> str:
    words = content.strip().split()
    title = " ".join(words[:8])
    return title[:60] if title else "New expedition"


@router.post("/{session_id}/message")
async def send_message(
    session_id: UUID,
    payload: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    chat_session = await db.get(ChatSession, session_id)
    if chat_session is None or chat_session.user_id != current_user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Chat session not found.")

    question = payload.content.strip()
    if not question:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Message cannot be empty.")

    user_message = ChatMessage(session_id=session_id, role=MessageRole.USER, content=question)
    db.add(user_message)

    is_first_message = chat_session.title == "New expedition"
    if is_first_message:
        chat_session.title = _auto_title(question)
    chat_session.updated_at = datetime.utcnow()
    db.add(chat_session)
    await db.commit()

    await append_session_memory(session_id, "user", question)
    cached_history = await get_session_memory(session_id)
    history = [
        {"role": entry["role"], "content": entry["content"]}
        for entry in cached_history[-(MAX_HISTORY_TURNS * 2) : -1]
    ]

    async def event_stream():
        answer_parts: list[str] = []
        citations: list[dict] = []
        insufficient_evidence = False
        generation_failed = False

        try:
            async for event in generate_answer_stream(
                question=question,
                role=current_user.role,
                soul_animal=current_user.soul_animal.value,
                history=history,
            ):
                if event["type"] == "token":
                    answer_parts.append(event["content"])
                    yield _sse({"type": "token", "content": event["content"]})
                elif event["type"] == "done":
                    citations = event["citations"]
                    insufficient_evidence = event["insufficient_evidence"]
        except Exception:
            logger.exception("Generation failed for session %s", session_id)
            generation_failed = True
            answer_parts = [GENERATION_FAILURE_MESSAGE]
            citations = []
            insufficient_evidence = False
            yield _sse({"type": "token", "content": GENERATION_FAILURE_MESSAGE})

        full_answer = "".join(answer_parts)

        assistant_message = ChatMessage(
            session_id=session_id,
            role=MessageRole.ASSISTANT,
            content=full_answer,
            citations=citations,
            insufficient_evidence=insufficient_evidence,
        )
        db.add(assistant_message)
        await db.commit()
        await db.refresh(assistant_message)

        await append_session_memory(session_id, "assistant", full_answer)

        yield _sse(
            {
                "type": "done",
                "message_id": str(assistant_message.id),
                "citations": citations,
                "insufficient_evidence": insufficient_evidence,
                "session_title": chat_session.title,
                "generation_failed": generation_failed,
            }
        )

    return StreamingResponse(event_stream(), media_type="text/event-stream")
