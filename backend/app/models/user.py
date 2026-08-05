from datetime import datetime
from enum import Enum
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel


class SoulAnimal(str, Enum):
    TULKUN = "tulkun"
    SKIMWING = "skimwing"


class NaviRole(str, Enum):
    RESEARCHER = "researcher"
    GUARDIAN = "guardian"
    CITIZEN = "citizen"


class Gender(str, Enum):
    FEMALE = "female"
    MALE = "male"
    OTHER = "other"
    UNSPECIFIED = "unspecified"


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    navi_id: str = Field(unique=True, index=True, max_length=64)
    password_hash: str
    navi_name: str = Field(max_length=64)
    gender: Gender = Field(default=Gender.UNSPECIFIED)
    soul_animal: SoulAnimal
    role: NaviRole = Field(default=NaviRole.CITIZEN)
    created_at: datetime = Field(default_factory=datetime.utcnow)
