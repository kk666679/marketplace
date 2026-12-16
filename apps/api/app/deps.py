from fastapi import Cookie, Depends, HTTPException
from sqlmodel import Session, select

from .auth import decode_token
from .db import engine
from .models import User


def get_current_user(access_token: str | None = Cookie(default=None)) -> str:
    if not access_token:
        raise HTTPException(401, "not authenticated")
    return decode_token(access_token)


def get_optional_user(access_token: str | None = Cookie(default=None)) -> str | None:
    if not access_token:
        return None
    try:
        return decode_token(access_token)
    except Exception:
        return None


def get_current_user_obj(user_id: str = Depends(get_current_user)) -> User:
    with Session(engine) as s:
        user = s.get(User, user_id)
        if not user:
            raise HTTPException(401, "not authenticated")
        return user


def require_role(*roles: str):
    def _dep(user: User = Depends(get_current_user_obj)) -> User:
        if user.role not in roles:
            raise HTTPException(403, "forbidden")
        return user

    return _dep
