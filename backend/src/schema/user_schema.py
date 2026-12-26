from datetime import datetime
from typing import Annotated, Optional

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints

Email = Annotated[EmailStr, AfterValidator(str.lower)]
Password = Annotated[str, Field(min_length=8, max_length=128)]
FullName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
ApiKey = Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=300)]


class UserCreate(BaseModel):
    email: Email
    password: Password
    full_name: FullName


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    is_superuser: bool


class ProfileUpdate(BaseModel):
    full_name: FullName


class PasswordChange(BaseModel):
    current_password: str
    new_password: Password


class ApiKeyIn(BaseModel):
    api_key: ApiKey


class AiAccess(BaseModel):
    available: bool
    source: Optional[str]  # own | shared
    remaining_today: Optional[int]
    own_key: Optional[str]  # masked


class AdminUser(User):
    is_active: bool
    can_use_shared_key: bool
    has_own_key: bool
    analyses: int
    resumes: int
    created_at: datetime


class AdminUserUpdate(BaseModel):
    is_active: Optional[bool] = None
    is_superuser: Optional[bool] = None
    can_use_shared_key: Optional[bool] = None
