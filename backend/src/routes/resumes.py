import re
from typing import Annotated, List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from src.models.admin import JobRoleDB
from src.models.resume import ResumeDB
from src.models.user_db import UserDB
from src.schema.resume_analyze_schema import AiReview
from src.schema.resume_schema import ResumeCreate, ResumeData, ResumeOut, ResumeSummary, ResumeUpdate
from src.services import activity, ai, latex
from src.services.resume_analysis import ResumeAnalysisCRUD
from src.utils.auth import get_current_user
from src.utils.get_db import get_db

router = APIRouter(prefix="/api/v1/resumes", tags=["Resume Builder"])


class ReviewRequest(BaseModel):
    job_description: Annotated[str, Field(max_length=30_000)] = ""


class AnalyzeRequest(BaseModel):
    job_description: Annotated[str, Field(min_length=1, max_length=30_000)]
    role: str


def own_resume(resume_id: str, db: Session = Depends(get_db), user: UserDB = Depends(get_current_user)) -> ResumeDB:
    resume = db.get(ResumeDB, resume_id)
    if resume is None or resume.user_id != user.id:
        raise HTTPException(404, "Resume not found.")
    return resume


def _tex(resume: ResumeDB) -> str:
    try:
        return latex.render(ResumeData.model_validate(resume.data), resume.template)
    except latex.ResumeRenderError as error:
        raise HTTPException(422, str(error))


def _pdf(resume: ResumeDB) -> bytes:
    try:
        return latex.compile_pdf(_tex(resume))
    except latex.ResumeRenderError as error:
        raise HTTPException(422, str(error))


def _attachment(resume: ResumeDB, extension: str) -> dict[str, str]:
    name = re.sub(r"[^A-Za-z0-9._-]+", "_", resume.title).strip("._") or "resume"
    return {"Content-Disposition": f'attachment; filename="{name}.{extension}"'}


@router.get("", response_model=List[ResumeSummary])
def list_resumes(db: Session = Depends(get_db), user: UserDB = Depends(get_current_user)):
    return db.query(ResumeDB).filter(ResumeDB.user_id == user.id).order_by(ResumeDB.updated_at.desc()).all()


@router.post("", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
def create_resume(body: ResumeCreate, db: Session = Depends(get_db), user: UserDB = Depends(get_current_user)):
    resume = ResumeDB(user_id=user.id, title=body.title, template=body.template, data=body.data.model_dump())
    db.add(resume)
    activity.log(db, "resume_created", user.id, body.title)
    db.commit()
    return resume


@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(resume: ResumeDB = Depends(own_resume)):
    return resume


@router.put("/{resume_id}", response_model=ResumeOut)
def update_resume(body: ResumeUpdate, resume: ResumeDB = Depends(own_resume), db: Session = Depends(get_db)):
    for name, value in body.model_dump(exclude_none=True).items():
        setattr(resume, name, value)
    db.commit()
    return resume


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(resume: ResumeDB = Depends(own_resume), db: Session = Depends(get_db)):
    activity.log(db, "resume_deleted", resume.user_id, resume.title)
    db.delete(resume)
    db.commit()


@router.get("/{resume_id}/pdf")
def resume_pdf(resume: ResumeDB = Depends(own_resume)):
    return Response(_pdf(resume), media_type="application/pdf", headers=_attachment(resume, "pdf"))


@router.get("/{resume_id}/tex")
def resume_tex(resume: ResumeDB = Depends(own_resume)):
    return Response(_tex(resume), media_type="application/x-tex", headers=_attachment(resume, "tex"))


@router.post("/{resume_id}/ai-review", response_model=AiReview)
def ai_review(body: ReviewRequest, resume: ResumeDB = Depends(own_resume), db: Session = Depends(get_db),
              user: UserDB = Depends(get_current_user)):
    fields = ai.resume_fields(ResumeData.model_validate(resume.data))
    if not fields:
        raise HTTPException(400, "Fill in your summary, experience or projects first.")
    return ai.review_fields(db, user, "Review builder resume", fields, body.job_description)


@router.post("/{resume_id}/analyze", status_code=status.HTTP_202_ACCEPTED)
def analyze(body: AnalyzeRequest, resume: ResumeDB = Depends(own_resume), db: Session = Depends(get_db),
            user: UserDB = Depends(get_current_user)):
    """Run the compiled PDF through the same background analysis as an upload."""
    if not db.query(JobRoleDB).filter(JobRoleDB.name == body.role).first():
        raise HTTPException(400, "Unknown job role.")
    job = ResumeAnalysisCRUD.submit(
        db, user=user, role=body.role, job_description=body.job_description.replace("\x00", ""),
        file=_pdf(resume), extension=".pdf", title=resume.title,
    )
    return {"job_id": job.report_id}
