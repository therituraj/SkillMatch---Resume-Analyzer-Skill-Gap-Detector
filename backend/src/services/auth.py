from sqlalchemy.orm import Session
from src.models.user_db import UserDB
from src.schema.user_schema import UserCreate
from src.utils.auth import get_password_hash
from datetime import datetime, timedelta
from typing import Optional, List

class UserCRUD:
    
    @staticmethod
    def create_user(db: Session, user: UserCreate) -> UserDB:
        """Create a new user"""
        hashed_password = get_password_hash(user.password)
        db_user = UserDB(
            email=user.email,
            full_name=user.full_name,
            hashed_password=hashed_password
        )
        print("UserDB",UserDB)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    
    @staticmethod
    def get_user_by_email(db: Session, email: str) -> Optional[UserDB]:
        """Get user by email"""
        return db.query(UserDB).filter(UserDB.email == email).first()
    
    @staticmethod
    def get_user_by_id(db: Session, user_id: str) -> Optional[UserDB]:
        """Get user by ID"""
        return db.query(UserDB).filter(UserDB.id == user_id).first()
    
    @staticmethod
    def get_all_users(db: Session, skip: int = 0, limit: int = 100) -> List[UserDB]:
        """Get all users with pagination"""
        return db.query(UserDB).offset(skip).limit(limit).all()
    
    @staticmethod
    def update_user(db: Session, user_id: str, **kwargs) -> Optional[UserDB]:
        """Update user fields"""
        db_user = db.query(UserDB).filter(UserDB.id == user_id).first()
        if db_user:
            for key, value in kwargs.items():
                if hasattr(db_user, key):
                    setattr(db_user, key, value)
            db_user.updated_at = datetime.utcnow()
            db.commit()
            db.refresh(db_user)
        return db_user
    
    @staticmethod
    def delete_user(db: Session, user_id: str) -> bool:
        """Delete a user"""
        db_user = db.query(UserDB).filter(UserDB.id == user_id).first()
        if db_user:
            db.delete(db_user)
            db.commit()
            return True
        return False
    
    @staticmethod
    def update_password(db: Session, user_id: str, new_password: str) -> Optional[UserDB]:
        """Update user password"""
        hashed_password = get_password_hash(new_password)
        return UserCRUD.update_user(db, user_id, hashed_password=hashed_password)