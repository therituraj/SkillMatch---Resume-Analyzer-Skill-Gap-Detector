import os
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from src.models.admin import JobRoleDB
from src.models.resume_analysis import ResumeAnalysisDB
from src.models.user_db import UserDB
from src.schema.resume_analyze_schema import (
    AiReview, AnalysisListItem, AnalysisListResponse, AnalysisResponse, JobStatus,
)
from src.schema.resume_schema import ResumeData
from src.services import activity, ai
from src.services.extract import ALLOWED_EXTENSIONS
from src.services.resume_analysis import ResumeAnalysisCRUD
from src.utils.auth import get_current_user, get_optional_current_user
from src.utils.config import MAX_UPLOAD_BYTES
from src.utils.get_db import get_db

submit_router = APIRouter(prefix="/api", tags=["Resume Analysis"])
router = APIRouter(prefix="/api/v1/resume-analysis", tags=["Resume Analysis"])


@submit_router.get("/roles")
def get_roles(db: Session = Depends(get_db)):
    roles = db.query(JobRoleDB).order_by(JobRoleDB.display_name).all()
    return {"roles": [{"name": r.name, "display_name": r.display_name} for r in roles]}


@submit_router.get("/guest-limit")
def get_guest_limit(request: Request, db: Session = Depends(get_db)):
    return {"remaining": activity.guest_remaining(db, activity.hash_ip(request))}


@submit_router.post("/analyze-resume", status_code=status.HTTP_202_ACCEPTED)
def analyze_resume(
    request: Request,
    resume_file: Optional[UploadFile] = File(None),
    resume_text: str = Form("", max_length=50_000),
    job_description: str = Form(..., min_length=1, max_length=30_000),
    expertise: str = Form("", max_length=5_000),
    role: str = Form(...),
    db: Session = Depends(get_db),
    user: Optional[UserDB] = Depends(get_optional_current_user),
):
    if not db.query(JobRoleDB).filter(JobRoleDB.name == role).first():
        raise HTTPException(400, "Unknown job role.")

    content, extension, title = None, "", "Pasted resume"
    if resume_file and resume_file.filename:
        extension = os.path.splitext(resume_file.filename)[1].lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(400, "Upload a PDF, DOCX or TXT file.")
        content = resume_file.file.read(MAX_UPLOAD_BYTES + 1)
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "The file is larger than 5 MB.")
        title = os.path.basename(resume_file.filename.replace("\x00", ""))[:200]
    elif not resume_text.strip():
        raise HTTPException(400, "Upload a resume or paste its text.")

    ip_hash = None
    if user is None:
        ip_hash = activity.hash_ip(request)
        activity.check_guest_limit(db, ip_hash)
    job = ResumeAnalysisCRUD.submit(
        db, user=user, role=role, job_description=job_description.replace("\x00", ""), expertise=expertise,
        resume_text="" if content is not None else resume_text.replace("\x00", ""), file=content, extension=extension,
        title=title, ip_hash=ip_hash,
    )
    return {"message": "Resume analysis started", "job_id": job.report_id}


def _response(analysis: ResumeAnalysisDB) -> AnalysisResponse:
    return AnalysisResponse(
        id=analysis.id,
        report_id=analysis.report_id,
        status=analysis.status,
        title=analysis.title,
        role=analysis.role,
        result=ResumeAnalysisCRUD.convert_to_pydantic(analysis),
        resume_text=analysis.resume_text,
        ai_review=analysis.ai_review,
        created_at=analysis.created_at,
    )


@router.get("", response_model=AnalysisListResponse)
def get_user_analyses(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    user: UserDB = Depends(get_current_user),
):
    analyses = ResumeAnalysisCRUD.get_user_analyses(db, user.id, skip, limit)
    return AnalysisListResponse(
        total=ResumeAnalysisCRUD.count_user_analyses(db, user.id),
        analyses=[AnalysisListItem.model_validate(a, from_attributes=True) for a in analyses],
    )


@router.get("/report/{report_id}", response_model=AnalysisResponse)
def get_report(
    report_id: str, db: Session = Depends(get_db), user: Optional[UserDB] = Depends(get_optional_current_user)
):
    return _response(ResumeAnalysisCRUD.get_report(db, report_id, user))


@router.get("/report/{report_id}/status", response_model=JobStatus)
def get_status(
    report_id: str, db: Session = Depends(get_db), user: Optional[UserDB] = Depends(get_optional_current_user)
):
    report = ResumeAnalysisCRUD.get_report(db, report_id, user)
    return JobStatus(status=report.status, message=report.message)


@router.delete("/report/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(report_id: str, db: Session = Depends(get_db), user: UserDB = Depends(get_current_user)):
    report = ResumeAnalysisCRUD.get_report(db, report_id, user)
    if report.user_id != user.id:
        raise HTTPException(404, "Analysis not found.")
    db.delete(report)
    db.commit()


def _finished_own_report(db: Session, report_id: str, user: UserDB) -> ResumeAnalysisDB:
    report = ResumeAnalysisCRUD.get_report(db, report_id, user)
    if report.status != "done" or not report.resume_text:
        raise HTTPException(409, "This analysis has no saved resume text. Run a new analysis to use AI on it.")
    return report


@router.post("/report/{report_id}/ai-review", response_model=AiReview)
def ai_review(report_id: str, db: Session = Depends(get_db), user: UserDB = Depends(get_current_user)):
    """AI rewrites for single lines of the resume. An edit's id is its line number in resume_text."""
    report = _finished_own_report(db, report_id, user)
    fields = {str(i): line for i, line in enumerate(report.resume_text.split("\n"))}
    report.ai_review = ai.review_fields(db, user, "Review uploaded resume", fields, report.job_description or "")
    db.commit()
    return report.ai_review


class ImportRequest(BaseModel):
    # The resume with the AI edits the user accepted. Defaults to the text as analysed.
    text: Annotated[Optional[str], Field(max_length=50_000)] = None


@router.post("/report/{report_id}/to-builder", response_model=ResumeData)
def to_builder(report_id: str, body: ImportRequest, db: Session = Depends(get_db),
               user: UserDB = Depends(get_current_user)):
    """The analysed resume as builder data."""
    report = _finished_own_report(db, report_id, user)
    return ai.import_resume(db, user, body.text or report.resume_text)
