from uuid import UUID

from pydantic import BaseModel, Field

from app.models.user import Gender, NaviRole, SoulAnimal


class RegisterRequest(BaseModel):
    navi_id: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_\-]+$")
    password: str = Field(min_length=6, max_length=128)
    navi_name: str = Field(min_length=1, max_length=64)
    gender: Gender = Gender.UNSPECIFIED
    soul_animal: SoulAnimal
    role: NaviRole = NaviRole.CITIZEN


class LoginRequest(BaseModel):
    navi_id: str
    password: str


class NaviProfile(BaseModel):
    id: UUID
    navi_id: str
    navi_name: str
    gender: Gender
    soul_animal: SoulAnimal
    role: NaviRole


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    navi: NaviProfile
