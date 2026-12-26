from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from src.models.user_db import UserDB
from src.schema.user_schema import UserCreate
from src.utils.auth import get_password_hash


class UserCRUD:

    @staticmethod
    def create_user(db: Session, user: UserCreate) -> UserDB:
        db_user = UserDB(
            email=user.email,
            full_name=user.full_name,
            hashed_password=get_password_hash(user.password),
        )
        db.add(db_user)
        db.flush()
        return db_user

    @staticmethod
    def get_user_by_email(db: Session, email: str) -> Optional[UserDB]:
        # Older accounts may have been stored with capitals.
        return db.query(UserDB).filter(func.lower(UserDB.email) == email.lower()).first()
