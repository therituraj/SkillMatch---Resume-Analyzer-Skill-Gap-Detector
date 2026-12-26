import logging
import os
import uuid
from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from src.models.resume_analysis import ResumeAnalysisDB
from src.models.user_db import UserDB
from src.queue.tasks import analyze_resume
from src.schema.resume_analyze_schema import AnalysisResult, Suggestion
from src.services import activity
from src.utils import config

logger = logging.getLogger(__name__)


class ResumeAnalysisCRUD:

    @staticmethod
    def submit(db: Session, *, user: Optional[UserDB], role: str, job_description: str, expertise: str = "",
               resume_text: str = "", file: Optional[bytes] = None, extension: str = "",
               title: str, ip_hash: Optional[str] = None) -> ResumeAnalysisDB:
        """Save the job and hand it to the Celery worker."""
        job = ResumeAnalysisDB(
            report_id=str(uuid.uuid4()), user_id=user.id if user else None, status="queued", title=title,
            role=role, job_description=job_description, resume_text=resume_text or None,
            matching_skills=[], missing_skills=[],
        )
        db.add(job)
        activity.log(db, "analysis_submitted", user.id if user else None, title if user else None, ip_hash)

        path = None
        if file is not None:
            os.makedirs(config.TEMP_DIR, exist_ok=True)
            # Never use the uploaded name in a path: it can contain "../".
            path = os.path.join(config.TEMP_DIR, f"{job.report_id}{extension}")
            with open(path, "wb") as f:
                f.write(file)
        db.commit()
        try:
            analyze_resume.delay(job.report_id, path, expertise)
        except Exception:
            logger.exception("Could not queue analysis")
            if path:
                os.remove(path)
            job.status = "error"
            job.message = "The analysis queue is not available."
            db.commit()
            raise HTTPException(503, "The analysis queue is not available. Please try again in a moment.")
        return job

    @staticmethod
    def get_report(db: Session, report_id: str, user: Optional[UserDB]) -> ResumeAnalysisDB:
        """A user's own report, or a guest report, which anyone holding its random id may open."""
        report = db.query(ResumeAnalysisDB).filter(ResumeAnalysisDB.report_id == report_id).first()
        if report is None or (report.user_id is not None and (user is None or report.user_id != user.id)):
            raise HTTPException(404, "Analysis not found.")
        return report

    @staticmethod
    def get_user_analyses(db: Session, user_id: str, skip: int, limit: int) -> List[ResumeAnalysisDB]:
        return (
            db.query(ResumeAnalysisDB).filter(ResumeAnalysisDB.user_id == user_id)
            .order_by(ResumeAnalysisDB.created_at.desc()).offset(skip).limit(limit).all()
        )

    @staticmethod
    def count_user_analyses(db: Session, user_id: str) -> int:
        return db.query(ResumeAnalysisDB).filter(ResumeAnalysisDB.user_id == user_id).count()

    @staticmethod
    def convert_to_pydantic(analysis: ResumeAnalysisDB) -> AnalysisResult:
        return AnalysisResult(
            score=analysis.score,
            matchingSkills=analysis.matching_skills,
            missingSkills=analysis.missing_skills,
            suggestions=[Suggestion(title=s.title, description=s.description) for s in analysis.suggestions],
            matchingPercentage=analysis.matching_percentage,
            completeness=analysis.completeness,
            experienceMatch=analysis.experience_match,
            message=analysis.message or "",
            atsScore=analysis.ats_score,
            atsChecks=analysis.ats_checks or [],
            verdict=analysis.verdict,
        )
