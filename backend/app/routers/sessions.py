from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db.session import get_db
from app.deps import get_current_user
from app.models.chat import ChatMessage, ChatSession
from app.models.user import User
from app.schemas.chat import ChatMessageOut, ChatSessionOut, CreateSessionRequest
from app.services.cache import clear_session_memory

router = APIRouter(prefix="/sessions", tags=["sessions"])


async def _get_owned_session(db: AsyncSession, session_id: UUID, user: User) -> ChatSession:
    chat_session = await db.get(ChatSession, session_id)
    if chat_session is None or chat_session.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Chat session not found.")
    return chat_session


@router.get("", response_model=list[ChatSessionOut])
async def list_sessions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ChatSession]:
    result = await db.exec(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc())
    )
    return list(result.all())


@router.post("", response_model=ChatSessionOut, status_code=status.HTTP_201_CREATED)
async def create_session(
    payload: CreateSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSession:
    chat_session = ChatSession(
        user_id=current_user.id,
        title=payload.title or "New expedition",
    )
    db.add(chat_session)
    await db.commit()
    await db.refresh(chat_session)
    return chat_session


@router.get("/{session_id}/messages", response_model=list[ChatMessageOut])
async def get_messages(
    session_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ChatMessage]:
    await _get_owned_session(db, session_id, current_user)
    result = await db.exec(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return list(result.all())


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    chat_session = await _get_owned_session(db, session_id, current_user)
    messages = await db.exec(select(ChatMessage).where(ChatMessage.session_id == session_id))
    for message in messages.all():
        await db.delete(message)
    await db.delete(chat_session)
    await db.commit()
    await clear_session_memory(session_id)


@router.post("/{session_id}/touch", response_model=ChatSessionOut)
async def touch_session(
    session_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSession:
    chat_session = await _get_owned_session(db, session_id, current_user)
    chat_session.updated_at = datetime.utcnow()
    db.add(chat_session)
    await db.commit()
    await db.refresh(chat_session)
    return chat_session
