from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.models.user_db import UserDB
from src.schema.user_schema import (
    AiAccess, ApiKeyIn, PasswordChange, ProfileUpdate, User, UserCreate, UserLogin,
)
from src.services import activity, ai
from src.services.auth import UserCRUD
from src.utils.auth import create_access_token, get_current_user, get_password_hash, verify_password
from src.utils.crypto import decrypt, encrypt, mask
from src.utils.get_db import get_db

router = APIRouter()


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(user: UserCreate, db: Session = Depends(get_db)):
    taken = HTTPException(status.HTTP_400_BAD_REQUEST, "Email already registered")
    if UserCRUD.get_user_by_email(db, user.email):
        raise taken
    try:
        db_user = UserCRUD.create_user(db, user)
    except IntegrityError:  # two signups at the same moment
        raise taken
    activity.log(db, "signup", db_user.id)
    db.commit()
    return {"message": "User created successfully", "user": User.model_validate(db_user)}


@router.post("/signin")
def signin(user: UserLogin, db: Session = Depends(get_db)):
    db_user = UserCRUD.get_user_by_email(db, user.email)
    if not db_user or not verify_password(user.password, db_user.hashed_password):
        if db_user:
            activity.log(db, "signin_failed", db_user.id)
            db.commit()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if not db_user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account has been disabled.")
    activity.log(db, "signin", db_user.id)
    db.commit()
    return {
        "message": "Login successful",
        "access_token": create_access_token(db_user.id),
        "token_type": "bearer",
        "user": User.model_validate(db_user),
    }


@router.get("/me", response_model=User)
def me(user: UserDB = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=User)
def update_profile(body: ProfileUpdate, user: UserDB = Depends(get_current_user), db: Session = Depends(get_db)):
    user.full_name = body.full_name
    db.commit()
    return user


@router.post("/me/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(body: PasswordChange, user: UserDB = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your current password is not correct.")
    user.hashed_password = get_password_hash(body.new_password)
    activity.log(db, "password_changed", user.id)
    db.commit()


def _ai_access(db: Session, user: UserDB) -> AiAccess:
    return AiAccess(**ai.access(db, user), own_key=mask(decrypt(user.groq_api_key_encrypted)))


@router.get("/me/ai", response_model=AiAccess)
def get_ai_access(user: UserDB = Depends(get_current_user), db: Session = Depends(get_db)):
    return _ai_access(db, user)


@router.put("/me/ai", response_model=AiAccess)
def save_own_key(body: ApiKeyIn, user: UserDB = Depends(get_current_user), db: Session = Depends(get_db)):
    ai.check_key(body.api_key)
    user.groq_api_key_encrypted = encrypt(body.api_key)
    activity.log(db, "own_key_saved", user.id)
    db.commit()
    return _ai_access(db, user)


@router.delete("/me/ai", response_model=AiAccess)
def remove_own_key(user: UserDB = Depends(get_current_user), db: Session = Depends(get_db)):
    user.groq_api_key_encrypted = None
    activity.log(db, "own_key_removed", user.id)
    db.commit()
    return _ai_access(db, user)
