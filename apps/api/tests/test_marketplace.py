import os
import shutil
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

ROOT = Path(__file__).resolve().parents[4]
SRC_DB = ROOT / "marketplace" / "apps" / "api" / "marketplace.db"
API_DIR = ROOT / "marketplace" / "apps" / "api"
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))


@pytest.fixture()
def client(tmp_path: Path):
    db = tmp_path / "test.db"
    shutil.copy(SRC_DB, db)
    os.environ["DATABASE_URL"] = f"sqlite:///{db}"
    os.environ["JWT_SECRET"] = "test-secret"
    os.environ["APP_ENV"] = "development"
    os.environ["FRONTEND_ORIGIN"] = "http://localhost:3000"
    os.environ["RESEND_API_KEY"] = "re_test_key"
    os.environ["MAGIC_LINK_FROM"] = "AI Marketplace <login@example.com>"
    os.environ["ALLOW_DEMO_PAYMENTS"] = "true"
    api_dir = str(ROOT / "marketplace" / "apps" / "api")
    if api_dir not in sys.path:
        sys.path.insert(0, api_dir)

    # Import once; clear only runtime state between tests by using a fresh DB.
    for mod in list(sys.modules):
        if mod == "app" or mod.startswith("app."):
            del sys.modules[mod]
    # Also clear SQLModel metadata to avoid duplicate-table warnings on reload.
    from sqlmodel import SQLModel
    SQLModel.metadata.clear()

    from app.main import app  # type: ignore
    from app.db import engine, init_db  # type: ignore
    init_db()

    with TestClient(app) as c:
        yield c, engine

    # Dispose engine so temp DB can be removed on Windows/CI.
    try:
        engine.dispose()
    except Exception:
        pass


def register(client, email, password="Passw0rd!", role="buyer"):
    from app.db import engine  # type: ignore
    from app.models import User  # type: ignore

    with Session(engine) as session:
        user = User(
            id=str(uuid.uuid4()),
            email=email.lower(),
            hashed_password="",
            role=role,
        )
        session.add(user)
        session.commit()
        return {"id": user.id, "email": user.email, "role": user.role}


def login(client, email, password="Passw0rd!"):
    from app.auth import make_token  # type: ignore
    from app.db import engine  # type: ignore
    from app.models import User  # type: ignore

    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == email.lower())).first()
        assert user
        token = make_token(user.id)
    client.cookies.set("access_token", token)
    response = client.get("/me")
    assert response.status_code == 200, response.text
    return response


def test_frontend_origin_uses_vercel_deployment_url_when_unset(monkeypatch):
    from app.config import frontend_origin

    monkeypatch.delenv("FRONTEND_ORIGIN", raising=False)
    monkeypatch.setenv("VERCEL_URL", "marketplace-preview.vercel.app")

    assert frontend_origin() == "https://marketplace-preview.vercel.app"


def test_magic_link_creates_passwordless_user_and_is_single_use(client, monkeypatch):
    c, engine = client
    sent_emails = []

    class AcceptedEmail:
        def raise_for_status(self):
            return None

    def fake_send(url, *, headers, json, timeout):
        assert url == "https://api.resend.com/emails"
        assert headers["Authorization"] == "Bearer re_test_key"
        assert timeout == 10.0
        sent_emails.append(json)
        return AcceptedEmail()

    monkeypatch.setattr("app.auth.httpx.post", fake_send)
    response = c.post(
        "/auth/magic-link/request",
        json={"email": "Seller@Example.com", "role": "seller", "next": "/seller"},
    )
    assert response.status_code == 200, response.text
    assert response.json()["ok"] is True
    assert len(sent_emails) == 1

    link = sent_emails[0]["text"].splitlines()[1]
    parsed_link = urlsplit(link)
    assert parsed_link.scheme == "http"
    assert parsed_link.netloc == "localhost:3000"
    assert parse_qs(parsed_link.query)["next"] == ["/seller"]
    token = parse_qs(parsed_link.fragment)["token"][0]

    from app.models import MagicLinkToken, User  # type: ignore

    with Session(engine) as session:
        stored = session.exec(select(MagicLinkToken)).one()
        assert stored.token_hash != token
        assert stored.email == "seller@example.com"

    verified = c.post("/auth/magic-link/verify", json={"token": token})
    assert verified.status_code == 200, verified.text
    assert verified.json()["role"] == "seller"
    assert "access_token" in c.cookies
    assert c.get("/me").json()["email"] == "seller@example.com"

    replay = c.post("/auth/magic-link/verify", json={"token": token})
    assert replay.status_code == 400
    with Session(engine) as session:
        user = session.exec(select(User).where(User.email == "seller@example.com")).one()
        assert user.hashed_password == ""


def test_magic_link_fails_closed_without_email_provider_in_production(client, monkeypatch):
    c, _ = client
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("FRONTEND_ORIGIN", "https://example.com")
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    response = c.post("/auth/magic-link/request", json={"email": "buyer@example.com"})
    assert response.status_code == 503
    assert "RESEND_API_KEY" in response.json()["detail"]


def test_magic_link_dev_fallback_logs_link_without_email_provider(client, monkeypatch, capsys):
    c, _ = client
    monkeypatch.delenv("RESEND_API_KEY", raising=False)
    response = c.post("/auth/magic-link/request", json={"email": "buyer@example.com"})
    assert response.status_code == 200, response.text
    assert response.json()["ok"] is True
    out = capsys.readouterr().out
    assert "[magic-link] Development sign-in link for buyer@example.com:" in out
    assert "/login/verify?next=%2F#token=" in out


def test_magic_link_expiry_and_password_routes_are_disabled(client):
    c, engine = client
    from app.auth import _token_hash  # type: ignore
    from app.models import MagicLinkToken  # type: ignore

    raw_token = "test-expired-magic-link-token-value-123456"
    with Session(engine) as session:
        session.add(
            MagicLinkToken(
                token_hash=_token_hash(raw_token),
                email="expired@example.com",
                created_at=datetime.now(timezone.utc) - timedelta(minutes=20),
                expires_at=datetime.now(timezone.utc) - timedelta(minutes=5),
            )
        )
        session.commit()

    expired = c.post("/auth/magic-link/verify", json={"token": raw_token})
    assert expired.status_code == 400
    assert c.post("/auth/login", data={"username": "x", "password": "x"}).status_code == 404
    assert c.post("/auth/register", json={"email": "x@example.com", "password": "x"}).status_code == 404


def get_product(client, product_id):
    r = client.get(f"/products/{product_id}")
    assert r.status_code == 200, r.text
    return r.json()



def promote_admin(engine, email):
    from sqlmodel import select, Session
    from app.models import User  # type: ignore

    with Session(engine) as s:
        u = s.exec(select(User).where(User.email == email)).first()
        assert u
        u.role = "admin"
        s.add(u)
        s.commit()


def test_checkout_creates_parent_suborders_and_ledger(client):
    c, engine = client
    register(c, "buyer1@example.com")
    login(c, "buyer1@example.com")
    products = c.get("/products?limit=2").json()["products"]
    assert len(products) >= 1
    r = c.post("/cart", json={"product_id": products[0]["id"], "quantity": 1})
    assert r.status_code == 200
    r = c.post("/orders/checkout")
    assert r.status_code == 200
    data = r.json()
    assert data["ok"] is True
    assert data["parent_order_id"].startswith("orp_")
    assert len(data["orders"]) >= 1
    from app.models import OrderParent, CommissionLedger  # type: ignore

    with Session(engine) as s:
        parent = s.get(OrderParent, data["parent_order_id"])
        assert parent is not None
        leds = s.exec(select(CommissionLedger).where(CommissionLedger.parent_order_id == parent.id)).all()
        assert len(leds) == len(data["orders"])


def test_webhook_idempotent_and_marks_paid(client):
    c, engine = client
    register(c, "buyer2@example.com")
    login(c, "buyer2@example.com")
    product = c.get("/products?limit=1").json()["products"][0]
    c.post("/cart", json={"product_id": product["id"], "quantity": 1})
    co = c.post("/orders/checkout").json()
    parent_id = co["parent_order_id"]
    payload = {
        "id": "evt_pytest_1",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_1",
                "payment_status": "paid",
                "payment_intent": "pi_1",
                "metadata": {"parent_order_id": parent_id},
                "amount_total": co["total_cents"],
                "currency": "usd",
            }
        },
    }
    r1 = c.post("/webhooks/stripe", json=payload)
    r2 = c.post("/webhooks/stripe", json=payload)
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r2.json().get("duplicate") is True
    from app.models import OrderParent, StripeEvent  # type: ignore

    with Session(engine) as s:
        parent = s.get(OrderParent, parent_id)
        assert parent.payment_status == "paid"
        evs = s.exec(select(StripeEvent).where(StripeEvent.id == "evt_pytest_1")).all()
        assert len(evs) == 1


def test_seller_cannot_patch_other_sellers_product(client):
    c, _ = client
    register(c, "sellerA@example.com", role="seller")
    register(c, "sellerB@example.com", role="seller")
    login(c, "sellerA@example.com")
    r = c.post(
        "/seller/products",
        json={"name": "A", "description": "", "price_cents": 100, "stock": 1, "image_url": "", "category": "x", "active": True},
    )
    assert r.status_code == 200
    pid = r.json()["product"]["id"]
    login(c, "sellerB@example.com")
    r = c.patch(f"/seller/products/{pid}", json={"stock": 99})
    assert r.status_code == 403


def test_cancel_unpaid_order_and_block_cancel_after_paid(client):
    c, engine = client
    register(c, "buyer3@example.com")
    login(c, "buyer3@example.com")
    product = c.get("/products?limit=1").json()["products"][0]
    c.post("/cart", json={"product_id": product["id"], "quantity": 1})
    co = c.post("/orders/checkout").json()
    parent_id = co["parent_order_id"]
    r = c.post(f"/orders/{parent_id}/cancel")
    assert r.status_code == 200
    c.post("/cart", json={"product_id": product["id"], "quantity": 1})
    co2 = c.post("/orders/checkout").json()
    pid2 = co2["parent_order_id"]
    payload = {
        "id": f"evt_pytest_{pid2}",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_2",
                "payment_status": "paid",
                "payment_intent": "pi_2",
                "metadata": {"parent_order_id": pid2},
                "amount_total": co2["total_cents"],
                "currency": "usd",
            }
        },
    }
    c.post("/webhooks/stripe", json=payload)
    r = c.post(f"/orders/{pid2}/cancel")
    assert r.status_code == 400


def test_legacy_connect_webhook_is_tombstoned(client):
    c, _ = client
    r = c.post("/connect/webhook", json={"type": "account.updated", "data": {"object": {"id": "acct_x"}}})
    assert r.status_code == 410


def test_connect_account_updated_via_canonical_webhook(client):
    c, engine = client
    register(c, "sellerx@example.com", role="seller")
    from app.models import User  # type: ignore
    from app.seller import Seller  # type: ignore

    with Session(engine) as s:
        u = s.exec(select(User).where(User.email == "sellerx@example.com")).first()
        assert u
        s.add(Seller(id="acct_123", user_id=u.id, display_name="Seller X", stripe_account_id="acct_123", onboarding_status="pending"))
        s.commit()

    payload = {
        "id": "evt_acct_1",
        "type": "account.updated",
        "data": {
            "object": {
                "id": "acct_123",
                "charges_enabled": True,
                "payouts_enabled": True,
                "details_submitted": True,
                "requirements": {},
            }
        },
    }
    r = c.post("/webhooks/stripe", json=payload)
    assert r.status_code == 200
    with Session(engine) as s:
        seller = s.exec(select(Seller).where(Seller.stripe_account_id == "acct_123")).first()
        assert seller is not None
        assert seller.charges_enabled is True
        assert seller.payouts_enabled is True
        assert seller.onboarding_status == "complete"



