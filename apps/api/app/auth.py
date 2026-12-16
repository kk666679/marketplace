import hashlib
import html
import os
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Literal
from urllib.parse import urlencode, urlsplit

import httpx
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field
from jose import jwt, JWTError
from sqlmodel import Session, delete, func, select, update

from .config import frontend_origin, is_production
from .db import engine
from .models import MagicLinkToken, User

router = APIRouter(prefix="/auth", tags=["auth"])


def _secret():
    return os.environ["JWT_SECRET"]


def _ttl():
    return int(os.environ.get("JWT_TTL_MIN", "60"))


def _magic_link_ttl():
    try:
        minutes = int(os.environ.get("MAGIC_LINK_TTL_MIN", "15"))
    except ValueError as exc:
        raise HTTPException(503, "Magic link expiry is misconfigured") from exc
    if not 5 <= minutes <= 60:
        raise HTTPException(503, "Magic link expiry must be between 5 and 60 minutes")
    return minutes


def _email_delivery_configured() -> bool:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("MAGIC_LINK_FROM", "").strip()
    return bool(api_key) and "REPLACE_ME" not in api_key and bool(sender) and "REPLACE_ME" not in sender


def _magic_link_debug_enabled() -> bool:
    return (os.environ.get("MAGIC_LINK_DEBUG_LINK", "") or "").strip().lower() in {"1", "true", "yes", "on"}


def _magic_link_origin() -> str:
    origin = frontend_origin()
    parsed_origin = urlsplit(origin)

    if (
        parsed_origin.scheme not in {"http", "https"}
        or not parsed_origin.netloc
        or parsed_origin.path not in {"", "/"}
        or parsed_origin.query
        or parsed_origin.fragment
        or (is_production() and parsed_origin.scheme != "https")
    ):
        raise HTTPException(503, "FRONTEND_ORIGIN must be a valid HTTPS origin in production")

    return origin.rstrip("/")


def _magic_link_settings():
    if not _email_delivery_configured():
        raise HTTPException(
            503,
            "Magic link email is not configured. Set RESEND_API_KEY and MAGIC_LINK_FROM.",
        )
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    sender = os.environ.get("MAGIC_LINK_FROM", "").strip()
    return api_key, sender, _magic_link_origin()


def _safe_next_path(value: str) -> str:
    parsed = urlsplit(value)
    if (
        not value.startswith("/")
        or value.startswith("//")
        or "\\" in value
        or parsed.scheme
        or parsed.netloc
    ):
        return "/"
    return value


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def make_token(user_id: str) -> str:
    payload = {"sub": user_id, "iat": int(time.time()), "exp": int(time.time()) + _ttl() * 60}
    return jwt.encode(payload, _secret(), algorithm="HS256")


def decode_token(token: str) -> str:
    try:
        data = jwt.decode(token, _secret(), algorithms=["HS256"])
        return data["sub"]
    except JWTError as e:
        raise HTTPException(401, f"invalid token: {e}")


class MagicLinkRequestIn(BaseModel):
    email: EmailStr
    role: Literal["buyer", "seller"] = "buyer"
    next: str = Field(default="/", max_length=2048)


class MagicLinkVerifyIn(BaseModel):
    token: str = Field(min_length=32, max_length=256)


def _send_magic_link(email: str, link: str, ttl: int) -> None:
    api_key, sender, _ = _magic_link_settings()
    escaped_link = html.escape(link, quote=True)
    try:
        response = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "from": sender,
                "to": [email],
                "subject": "Your AI Marketplace sign-in link",
                "html": (
                    "<p>Use this secure link to sign in or create your account.</p>"
                    f'<p><a href="{escaped_link}">Continue to AI Marketplace</a></p>'
                    f"<p>This link expires in {ttl} minutes and can only be used once.</p>"
                    "<p>If you did not request this email, you can ignore it.</p>"
                ),
                "text": (
                    "Use this secure link to sign in or create your account:\n"
                    f"{link}\n\n"
                    f"This link expires in {ttl} minutes and can only be used once. "
                    "If you did not request it, you can ignore this email."
                ),
            },
            timeout=10.0,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(502, "Could not send sign-in email. Please try again.") from exc


@router.post("/magic-link/request")
def request_magic_link(body: MagicLinkRequestIn, response: Response):
    origin = _magic_link_origin()
    ttl = _magic_link_ttl()
    email = str(body.email).strip().lower()
    now = datetime.now(timezone.utc)
    token = secrets.token_urlsafe(32)
    token_hash = _token_hash(token)
    callback_query = urlencode({"next": _safe_next_path(body.next)})
    link = f"{origin}/login/verify?{callback_query}#token={token}"

    response.headers["Cache-Control"] = "no-store"
    with Session(engine) as session:
        session.exec(
            delete(MagicLinkToken).where(
                MagicLinkToken.expires_at < now - timedelta(days=1)
            )
        )
        recent_requests = session.exec(
            select(func.count(MagicLinkToken.token_hash)).where(
                MagicLinkToken.email == email,
                MagicLinkToken.created_at >= now - timedelta(minutes=15),
            )
        ).one()
        if recent_requests >= 3:
            return {"ok": True, "message": "If that address can sign in, a link is on its way."}

        session.add(
            MagicLinkToken(
                token_hash=token_hash,
                email=email,
                role=body.role,
                created_at=now,
                expires_at=now + timedelta(minutes=ttl),
            )
        )
        session.commit()

    if _email_delivery_configured():
        try:
            _send_magic_link(email, link, ttl)
        except HTTPException:
            with Session(engine) as session:
                stored_token = session.get(MagicLinkToken, token_hash)
                if stored_token:
                    session.delete(stored_token)
                    session.commit()
            raise
    elif is_production():
        with Session(engine) as session:
            stored_token = session.get(MagicLinkToken, token_hash)
            if stored_token:
                session.delete(stored_token)
                session.commit()
        raise HTTPException(
            503,
            "Magic link email is not configured. Set RESEND_API_KEY and MAGIC_LINK_FROM.",
        )
    else:
        print(f"[magic-link] Development sign-in link for {email}: {link}", flush=True)

    payload = {"ok": True, "message": "If that address can sign in, a link is on its way."}
    if (not is_production()) and _magic_link_debug_enabled():
        payload["debug_link"] = link
    return payload


@router.post("/magic-link/verify")
def verify_magic_link(body: MagicLinkVerifyIn, response: Response):
    token_hash = _token_hash(body.token)
    now = datetime.now(timezone.utc)

    with Session(engine) as session:
        consume = session.exec(
            update(MagicLinkToken)
            .where(
                MagicLinkToken.token_hash == token_hash,
                MagicLinkToken.consumed_at.is_(None),
                MagicLinkToken.expires_at > now,
            )
            .values(consumed_at=now)
        )
        if consume.rowcount != 1:
            session.rollback()
            raise HTTPException(400, "This sign-in link is invalid or has expired.")

        magic_link = session.get(MagicLinkToken, token_hash)
        if magic_link is None:
            session.rollback()
            raise HTTPException(400, "This sign-in link is invalid or has expired.")

        user = session.exec(
            select(User).where(func.lower(User.email) == magic_link.email)
        ).first()
        if user is None:
            user = User(
                id=str(uuid.uuid4()),
                email=magic_link.email,
                hashed_password="",
                role=magic_link.role,
            )
            session.add(user)
        session.commit()
        user_id, role = user.id, user.role

    response.set_cookie(
        "access_token",
        make_token(user_id),
        httponly=True,
        samesite="lax",
        secure=is_production(),
        max_age=_ttl() * 60,
        path="/",
    )
    response.headers["Cache-Control"] = "no-store"
    return {"user_id": user_id, "role": role}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


