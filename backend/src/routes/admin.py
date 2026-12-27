from datetime import datetime, timedelta
from typing import Annotated, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from src.models.admin import ActivityLogDB, AppSettingDB, JobRoleDB
from src.models.resume import ResumeDB
from src.models.resume_analysis import ResumeAnalysisDB
from src.models.user_db import UserDB
from src.schema.user_schema import AdminUser, AdminUserUpdate, ApiKey
from src.services import activity, ai
from src.utils import config
from src.utils.auth import require_admin
from src.utils.crypto import encrypt, mask
from src.utils.get_db import get_db

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_admin)])

Skill = Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, min_length=1, max_length=60)]


class RoleIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[a-z0-9_]+$", max_length=60)]
    display_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
    skills: Annotated[List[Skill], Field(min_length=1, max_length=200)]


class RoleOut(RoleIn):
    model_config = ConfigDict(from_attributes=True)
    id: str


class SettingsIn(BaseModel):
    groq_api_key: Optional[ApiKey] = None
    groq_model: Optional[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]] = None


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    week = datetime.utcnow() - timedelta(days=7)
    count = lambda model, *where: db.query(func.count()).select_from(model).filter(*where).scalar()  # noqa: E731
    return {
        "users": count(UserDB),
        "new_users_week": count(UserDB, UserDB.created_at > week),
        "analyses": count(ResumeAnalysisDB),
        "analyses_week": count(ResumeAnalysisDB, ResumeAnalysisDB.created_at > week),
        "failed_analyses": count(ResumeAnalysisDB, ResumeAnalysisDB.status == "error"),
        "resumes": count(ResumeDB),
        "ai_calls_week": count(ActivityLogDB, ActivityLogDB.action.in_(["ai_own_key", "ai_shared_key"]), ActivityLogDB.created_at > week),
        "shared_ai_calls_week": count(ActivityLogDB, ActivityLogDB.action == "ai_shared_key", ActivityLogDB.created_at > week),
    }


def _user_rows(db: Session):
    analyses = select(func.count(ResumeAnalysisDB.id)).where(ResumeAnalysisDB.user_id == UserDB.id).scalar_subquery()
    resumes = select(func.count(ResumeDB.id)).where(ResumeDB.user_id == UserDB.id).scalar_subquery()
    return db.query(UserDB, analyses, resumes)


def _admin_user(row) -> AdminUser:
    user, analyses, resumes = row
    return AdminUser(
        id=user.id, full_name=user.full_name, email=user.email, is_superuser=bool(user.is_superuser),
        is_active=user.is_active, can_use_shared_key=user.can_use_shared_key,
        has_own_key=bool(user.groq_api_key_encrypted), analyses=analyses, resumes=resumes, created_at=user.created_at,
    )


@router.get("/users")
def list_users(search: str = "", skip: int = Query(0, ge=0), limit: int = Query(25, ge=1, le=100),
               db: Session = Depends(get_db)):
    where = or_(UserDB.email.icontains(search, autoescape=True), UserDB.full_name.icontains(search, autoescape=True))
    rows = _user_rows(db).filter(where).order_by(UserDB.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": db.query(UserDB).filter(where).count(), "users": [_admin_user(row) for row in rows]}


def _other_user(user_id: str, db: Session = Depends(get_db), admin: UserDB = Depends(require_admin)) -> UserDB:
    if user_id == admin.id:
        raise HTTPException(400, "You cannot change or delete your own account here.")
    user = db.get(UserDB, user_id)
    if user is None:
        raise HTTPException(404, "User not found.")
    return user


@router.patch("/users/{user_id}", response_model=AdminUser)
def update_user(body: AdminUserUpdate, user: UserDB = Depends(_other_user), db: Session = Depends(get_db),
                admin: UserDB = Depends(require_admin)):
    changes = body.model_dump(exclude_none=True)
    for name, value in changes.items():
        setattr(user, name, value)
    detail = ", ".join(f"{name}={value}" for name, value in changes.items())
    activity.log(db, "admin_user_updated", admin.id, f"{user.email}: {detail}")
    db.commit()
    return _admin_user(_user_rows(db).filter(UserDB.id == user.id).one())


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user: UserDB = Depends(_other_user), db: Session = Depends(get_db),
                admin: UserDB = Depends(require_admin)):
    activity.log(db, "admin_user_deleted", admin.id, user.email)
    db.delete(user)
    db.commit()


@router.get("/activity")
def list_activity(user_id: Optional[str] = None, skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100),
                  db: Session = Depends(get_db)):
    query = db.query(ActivityLogDB)
    if user_id:
        query = query.filter(ActivityLogDB.user_id == user_id)
    rows = (
        query.options(joinedload(ActivityLogDB.user)).order_by(ActivityLogDB.created_at.desc())
        .offset(skip).limit(limit).all()
    )
    return {
        "total": query.count(),
        "activity": [
            {"id": a.id, "action": a.action, "detail": a.detail, "created_at": a.created_at,
             "user": a.user.email if a.user else None, "guest": a.ip_hash is not None}
            for a in rows
        ],
    }


def _settings(db: Session) -> dict:
    return {
        "groq_api_key": mask(ai.shared_key(db)),
        "groq_model": ai.get_model(db),
        "shared_key_daily_limit": config.SHARED_KEY_DAILY_LIMIT,
    }


@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    return _settings(db)


@router.put("/settings")
def update_settings(body: SettingsIn, db: Session = Depends(get_db), admin: UserDB = Depends(require_admin)):
    if body.groq_api_key:
        ai.check_key(body.groq_api_key)
        db.merge(AppSettingDB(key="groq_api_key", value=encrypt(body.groq_api_key)))
        activity.log(db, "admin_shared_key_saved", admin.id)
    if body.groq_model:
        db.merge(AppSettingDB(key="groq_model", value=body.groq_model))
        activity.log(db, "admin_model_changed", admin.id, body.groq_model)
    db.commit()
    return _settings(db)


@router.delete("/settings/groq-key")
def remove_shared_key(db: Session = Depends(get_db), admin: UserDB = Depends(require_admin)):
    db.query(AppSettingDB).filter(AppSettingDB.key == "groq_api_key").delete()
    activity.log(db, "admin_shared_key_removed", admin.id)
    db.commit()
    return _settings(db)


@router.get("/roles", response_model=List[RoleOut])
def list_roles(db: Session = Depends(get_db)):
    return db.query(JobRoleDB).order_by(JobRoleDB.display_name).all()


def _save_role(db: Session, role: JobRoleDB, body: RoleIn) -> JobRoleDB:
    clash = db.query(JobRoleDB).filter(JobRoleDB.name == body.name).first()
    if clash and clash is not role:
        raise HTTPException(409, "A role with this name already exists.")
    role.name, role.display_name, role.skills = body.name, body.display_name, list(dict.fromkeys(body.skills))
    db.add(role)
    db.commit()
    return role


@router.post("/roles", response_model=RoleOut, status_code=status.HTTP_201_CREATED)
def create_role(body: RoleIn, db: Session = Depends(get_db)):
    return _save_role(db, JobRoleDB(), body)


def _role(role_id: str, db: Session = Depends(get_db)) -> JobRoleDB:
    role = db.get(JobRoleDB, role_id)
    if role is None:
        raise HTTPException(404, "Role not found.")
    return role


@router.put("/roles/{role_id}", response_model=RoleOut)
def update_role(body: RoleIn, role: JobRoleDB = Depends(_role), db: Session = Depends(get_db)):
    return _save_role(db, role, body)


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(role: JobRoleDB = Depends(_role), db: Session = Depends(get_db)):
    db.delete(role)
    db.commit()
