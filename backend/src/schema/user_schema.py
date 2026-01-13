from pydantic import BaseModel,EmailStr
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    is_superuser: Optional[bool] = False
