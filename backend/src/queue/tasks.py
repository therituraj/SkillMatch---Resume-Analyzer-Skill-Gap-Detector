import logging
import os
from typing import Optional

from kombu import Exchange

import src.models  # noqa: F401
from src.models.admin import JobRoleDB
from src.models.resume_analysis import ResumeAnalysisDB, SuggestionDB
from src.queue.celery_app import celery_app
from src.services import analyzer
from src.services.extract import ExtractedResume, ResumeError, extract_file, tidy_lines
from src.utils.get_db import SessionLocal

logger = logging.getLogger(__name__)
job_updates = Exchange("job_updates", type="fanout", durable=False)


def publish_progress(job_id: str, step: str, message: str) -> None:
    """Tell every API process, which forwards it to the browser. Best effort: the status is also saved."""
    try:
        with celery_app.producer_pool.acquire(block=True, timeout=5) as producer:
            producer.publish(
                {"job_id": job_id, "step": step, "message": message},
                exchange=job_updates, declare=[job_updates], serializer="json", retry=False,
            )
    except Exception:
        logger.warning("Could not publish progress for %s", job_id, exc_info=True)


@celery_app.task(name="analyze_resume")
def analyze_resume(job_id: str, file_path: Optional[str] = None, expertise: str = "") -> None:
    db = SessionLocal()
    try:
        job = db.query(ResumeAnalysisDB).filter(ResumeAnalysisDB.report_id == job_id).first()
        if job is None or job.status in ("done", "error"):
            return  # deleted meanwhile, or a redelivered job that had already finished

        def step(name: str, message: str) -> None:
            job.status = name
            db.commit()
            publish_progress(job_id, name, message)

        try:
            step("scanning_pdf", "Scanning document...")
            resume = extract_file(file_path) if file_path else ExtractedResume(job.resume_text or "")
            step("extracting_text", "Extracting text...")
            resume.text = tidy_lines(resume.text)
            if not resume.text:
                raise ResumeError("No text found. This looks like a scanned image, which an ATS cannot read either. "
                                  "Export your resume as a text PDF or DOCX.")
            if not analyzer.is_resume(resume.text):
                raise ResumeError("This doesn't look like a resume. Upload one with your education, skills and projects or experience.")
            job.resume_text = resume.text

            step("extracting_skills", "Extracting skills...")
            roles = db.query(JobRoleDB).all()
            role_skills = next((r.skills for r in roles if r.name == job.role), [])
            all_skills = [skill for r in roles for skill in r.skills]

            step("matching_skills", "Matching skills...")
            result = analyzer.analyze(resume, job.job_description or "", role_skills, all_skills, expertise)
            job.score = result.score
            job.matching_percentage = result.matching_percentage
            job.completeness = result.completeness
            job.experience_match = result.experience_match
            job.matching_skills = result.matching_skills
            job.missing_skills = result.missing_skills
            job.ats_score = result.ats_score
            job.ats_checks = result.ats_checks
            job.verdict = result.verdict
            job.message = "Resume analysis completed successfully."
            job.suggestions = [SuggestionDB(**s) for s in result.suggestions]
            # Saved before it is announced, so the results page always finds it.
            step("done", "Analysis complete")
        except Exception as error:
            db.rollback()
            if isinstance(error, ResumeError):
                message = str(error)
            else:
                logger.exception("Analysis %s failed", job_id)
                message = "We could not read this file. Try exporting it again as PDF or DOCX."
            job.message = message
            step("error", message)
    finally:
        db.close()
        # Uploads hold personal data; only the extracted text is kept.
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
