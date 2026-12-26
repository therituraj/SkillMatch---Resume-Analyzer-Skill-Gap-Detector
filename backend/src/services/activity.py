import hashlib
import hmac
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, Request
from sqlalchemy.orm import Session

from src.models.admin import ActivityLogDB
from src.models.resume_analysis import ResumeAnalysisDB
from src.utils.config import GUEST_DAILY_LIMIT, GUEST_RETENTION_DAYS, SECRET_KEY


def log(db: Session, action: str, user_id: Optional[str] = None, detail: Optional[str] = None,
        ip_hash: Optional[str] = None) -> None:
    """Adds an entry to the current transaction; the caller commits."""
    db.add(ActivityLogDB(user_id=user_id, action=action, detail=detail, ip_hash=ip_hash))


def hash_ip(request: Request) -> str:
    ip = request.client.host if request.client else "unknown"
    return hmac.new(SECRET_KEY.encode(), ip.encode(), hashlib.sha256).hexdigest()


def guest_remaining(db: Session, ip_hash: str) -> int:
    used = db.query(ActivityLogDB).filter(
        ActivityLogDB.ip_hash == ip_hash,
        ActivityLogDB.action == "analysis_submitted",
        ActivityLogDB.created_at > datetime.utcnow() - timedelta(days=1),
    ).count()
    return max(GUEST_DAILY_LIMIT - used, 0)


def check_guest_limit(db: Session, ip_hash: str) -> None:
    if guest_remaining(db, ip_hash) == 0:
        raise HTTPException(429, "You have used today's free analyses. Sign up for free to continue.")
    # Guests cannot delete their own results, so expire them here.
    db.query(ResumeAnalysisDB).filter(
        ResumeAnalysisDB.user_id.is_(None),
        ResumeAnalysisDB.created_at < datetime.utcnow() - timedelta(days=GUEST_RETENTION_DAYS),
    ).delete()
