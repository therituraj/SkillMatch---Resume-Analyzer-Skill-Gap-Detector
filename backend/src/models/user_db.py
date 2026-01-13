from sqlalchemy import Column, String, Boolean, Integer, DateTime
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
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    resume_analyses = relationship("ResumeAnalysisDB", back_populates="user", cascade="all, delete")