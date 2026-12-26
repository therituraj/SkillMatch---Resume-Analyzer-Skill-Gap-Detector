from sqlalchemy import Column, String, Boolean, DateTime, Text, false, true
from src.utils.get_db import Base
from datetime import datetime
import uuid
from sqlalchemy.orm import relationship


class UserDB(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_superuser = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True, server_default=true(), nullable=False)
    # Set by an admin: lets this user run AI features on the admin's Groq key.
    can_use_shared_key = Column(Boolean, default=False, server_default=false(), nullable=False)
    groq_api_key_encrypted = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    resume_analyses = relationship("ResumeAnalysisDB", back_populates="user", cascade="all, delete")
    resumes = relationship("ResumeDB", back_populates="user", cascade="all, delete")
