from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import select

from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.deps import get_current_user
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, NaviProfile, RegisterRequest
from app.services.cache import check_login_rate_limit

router = APIRouter(prefix="/auth", tags=["auth"])


def _to_profile(user: User) -> NaviProfile:
    return NaviProfile(
        id=user.id,
        navi_id=user.navi_id,
        navi_name=user.navi_name,
        gender=user.gender,
        soul_animal=user.soul_animal,
        role=user.role,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> AuthResponse:
    existing = await db.exec(select(User).where(User.navi_id == payload.navi_id))
    if existing.first() is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "That Navi ID is already taken.")

    user = User(
        navi_id=payload.navi_id,
        password_hash=hash_password(payload.password),
        navi_name=payload.navi_name,
        gender=payload.gender,
        soul_animal=payload.soul_animal,
        role=payload.role,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id, user.navi_id)
    return AuthResponse(access_token=token, navi=_to_profile(user))


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> AuthResponse:
    allowed = await check_login_rate_limit(payload.navi_id)
    if not allowed:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS, "Too many login attempts. Try again shortly."
        )

    result = await db.exec(select(User).where(User.navi_id == payload.navi_id))
    user = result.first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid Navi ID or password.")

    token = create_access_token(user.id, user.navi_id)
    return AuthResponse(access_token=token, navi=_to_profile(user))


@router.get("/me", response_model=NaviProfile)
async def me(current_user: User = Depends(get_current_user)) -> NaviProfile:
    return _to_profile(current_user)
