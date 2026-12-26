"""Encrypts Groq API keys before they are stored."""
import base64
import hashlib
from typing import Optional

from cryptography.fernet import Fernet, InvalidToken

from src.utils.config import SECRET_KEY

_fernet = Fernet(base64.urlsafe_b64encode(hashlib.sha256(b"api-keys:" + SECRET_KEY.encode()).digest()))


def encrypt(value: str) -> str:
    return _fernet.encrypt(value.encode()).decode()


def decrypt(token: Optional[str]) -> Optional[str]:
    """None when nothing is stored, or when SECRET_KEY changed since it was stored."""
    if not token:
        return None
    try:
        return _fernet.decrypt(token.encode()).decode()
    except InvalidToken:
        return None


def mask(value: Optional[str]) -> Optional[str]:
    return f"••••{value[-4:]}" if value else None
