from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from src.utils.get_db import Base


class ResumeAnalysisDB(Base):
    """Store resume analysis results"""
    __tablename__ = "resume_analyses"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    report_id = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)  # NULL = guest
    # queued -> the worker's steps -> done | error
    status = Column(String, nullable=False, default="queued", server_default="done")
    title = Column(String, nullable=True)
    role = Column(String, nullable=True)
    job_description = Column(Text, nullable=True)
    resume_text = Column(Text, nullable=True)
    score = Column(Float, nullable=False, default=0)
    matching_percentage = Column(Integer, nullable=False, default=0)
    completeness = Column(Integer, nullable=False, default=0)
    experience_match = Column(Integer, nullable=False, default=0)
    ats_score = Column(Integer, nullable=True)
    ats_checks = Column(JSON, nullable=True)
    verdict = Column(JSON, nullable=True)
    ai_review = Column(JSON, nullable=True)
    matching_skills = Column(JSON, nullable=False, default=list)
    missing_skills = Column(JSON, nullable=False, default=list)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("UserDB", back_populates="resume_analyses")
    suggestions = relationship("SuggestionDB", back_populates="analysis", cascade="all, delete-orphan")


class SuggestionDB(Base):
    """Store suggestions for resume improvement"""
    __tablename__ = "suggestions"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    analysis_id = Column(String, ForeignKey("resume_analyses.id", ondelete="CASCADE"), nullable=False, index=True)
    
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    analysis = relationship("ResumeAnalysisDB", back_populates="suggestions")
