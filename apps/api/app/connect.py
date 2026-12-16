import os

import stripe
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from .config import frontend_origin, stripe_configured, stripe_secret_key
from .db import engine
from .deps import get_current_user_obj, require_role
from .models import CommissionLedger, Order, PaymentStatus, Payout, User
from .seller import Seller

router = APIRouter(prefix="/connect", tags=["connect"])


class OnboardIn(BaseModel):
    display_name: str = ""


class PayoutExecuteIn(BaseModel):
    amount_cents: int | None = None
    reference: str = ""


def _seller_for_user(s: Session, user: User) -> Seller | None:
    return s.exec(select(Seller).where(Seller.user_id == user.id)).first()


def _ensure_seller_role(user: User) -> None:
    if user.role not in {"seller", "admin"}:
        raise HTTPException(status_code=403, detail="Seller account required")


def _sync_seller_from_stripe_account(seller: Seller, acct: dict) -> None:
    seller.stripe_account_id = acct.get("id") or seller.stripe_account_id
    seller.charges_enabled = bool(acct.get("charges_enabled"))
    seller.payouts_enabled = bool(acct.get("payouts_enabled"))
    details_submitted = bool(acct.get("details_submitted"))
    reqs = acct.get("requirements") or {}
    if reqs.get("disabled_reason"):
        seller.onboarding_status = "restricted"
    elif seller.charges_enabled and details_submitted:
        seller.onboarding_status = "complete"
    elif details_submitted or seller.stripe_account_id:
        seller.onboarding_status = "pending"
    else:
        seller.onboarding_status = "not_started"


def _seller_balance_snapshot(s: Session, seller_user_id: str) -> dict:
    ledgers = s.exec(select(CommissionLedger).where(CommissionLedger.seller_id == seller_user_id)).all()
    paid_orders = s.exec(select(Order).where(Order.seller_id == seller_user_id, Order.payment_status == PaymentStatus.paid.value)).all()
    payouts = s.exec(select(Payout).where(Payout.seller_id == seller_user_id)).all()
    gross = sum(o.total_cents for o in paid_orders)
    commission = sum(l.commission_cents for l in ledgers)
    earnings = sum(l.seller_earnings_cents for l in ledgers)
    paid_out = sum(p.amount_cents for p in payouts if p.status == "paid")
    pending_payouts = sum(p.amount_cents for p in payouts if p.status == "pending")
    available = max(0, earnings - paid_out - pending_payouts)
    return {
        "gross_cents": gross,
        "commission_cents": commission,
        "seller_earnings_cents": earnings,
        "paid_out_cents": paid_out,
        "pending_payout_cents": pending_payouts,
        "available_for_payout_cents": available,
        "payout_count": len(payouts),
    }


@router.get("/status")
def connect_status(user: User = Depends(get_current_user_obj)):
    _ensure_seller_role(user)
    with Session(engine) as s:
        seller = _seller_for_user(s, user)
        if not seller:
            return {
                "seller": {
                    "user_id": user.id,
                    "display_name": user.email.split("@")[0] if user.email else "Seller",
                    "onboarding_status": "not_started",
                    "charges_enabled": False,
                    "payouts_enabled": False,
                    "stripe_account_id": None,
                },
                "balance": _seller_balance_snapshot(s, user.id),
                "payout_eligible": False,
            }

        # Refresh from Stripe when configured (best-effort).
        if stripe_configured() and seller.stripe_account_id:
            try:
                stripe.api_key = stripe_secret_key()
                acct = stripe.Account.retrieve(seller.stripe_account_id)
                _sync_seller_from_stripe_account(seller, dict(acct))
                s.add(seller)
                s.commit()
                s.refresh(seller)
            except Exception:
                # Keep local state; dashboard can still render.
                pass

        balance = _seller_balance_snapshot(s, user.id)
        eligible = bool(seller.stripe_account_id and seller.charges_enabled and seller.payouts_enabled and balance["available_for_payout_cents"] > 0)
        return {
            "seller": {
                "id": seller.id,
                "user_id": seller.user_id,
                "display_name": seller.display_name,
                "onboarding_status": seller.onboarding_status,
                "charges_enabled": seller.charges_enabled,
                "payouts_enabled": seller.payouts_enabled,
                "stripe_account_id": seller.stripe_account_id,
            },
            "balance": balance,
            "payout_eligible": eligible,
        }


@router.post("/onboard")
def start_onboarding(body: OnboardIn, user: User = Depends(get_current_user_obj)):
    _ensure_seller_role(user)
    if not stripe_configured():
        raise HTTPException(status_code=503, detail="STRIPE_SECRET_KEY not configured")
    stripe.api_key = stripe_secret_key()
    with Session(engine) as s:
        seller = _seller_for_user(s, user)
        if not seller:
            acct = stripe.Account.create(
                type="express",
                country=os.environ.get("STRIPE_CONNECT_COUNTRY", "US"),
                email=user.email,
                capabilities={"transfers": {"requested": True}},
                business_type="individual",
                metadata={"user_id": user.id},
            )
            seller = Seller(
                id=acct.id,
                user_id=user.id,
                display_name=body.display_name or (user.email.split("@")[0] if user.email else "My Shop"),
                stripe_account_id=acct.id,
                onboarding_status="pending",
            )
            s.add(seller)
            s.commit()
            s.refresh(seller)
        elif body.display_name and body.display_name.strip():
            seller.display_name = body.display_name.strip()
            s.add(seller)
            s.commit()
            s.refresh(seller)

        link = stripe.AccountLink.create(
            account=seller.stripe_account_id,
            refresh_url=f"{frontend_origin()}/seller?connect=refresh",
            return_url=f"{frontend_origin()}/seller?connect=return",
            type="account_onboarding",
        )
        return {"ok": True, "onboarding_url": link.url, "seller_id": seller.id, "account_id": seller.stripe_account_id}


@router.get("/payouts")
def seller_payouts(user: User = Depends(get_current_user_obj)):
    _ensure_seller_role(user)
    with Session(engine) as s:
        payouts = s.exec(select(Payout).where(Payout.seller_id == user.id).order_by(Payout.id.desc())).all()
        return {
            "payouts": [
                {
                    "id": p.id,
                    "amount_cents": p.amount_cents,
                    "currency": p.currency,
                    "status": p.status,
                    "reference": p.reference,
                    "stripe_transfer_id": p.stripe_transfer_id,
                    "failure_reason": p.failure_reason,
                    "created_at": p.created_at.isoformat() if p.created_at else None,
                }
                for p in payouts
            ]
        }


@router.post("/payouts/request")
def request_payout(body: PayoutExecuteIn, user: User = Depends(get_current_user_obj)):
    """Create a pending payout request for admin review/execution. Does not move money."""
    _ensure_seller_role(user)
    with Session(engine) as s:
        seller = _seller_for_user(s, user)
        if not seller:
            raise HTTPException(status_code=400, detail="Seller onboarding required")
        balance = _seller_balance_snapshot(s, user.id)
        amount = body.amount_cents if body.amount_cents is not None else balance["available_for_payout_cents"]
        if amount < 1:
            raise HTTPException(status_code=400, detail="No funds available for payout")
        if amount > balance["available_for_payout_cents"]:
            raise HTTPException(status_code=400, detail="Requested amount exceeds available balance")
        payout = Payout(seller_id=user.id, amount_cents=amount, currency="usd", status="pending", reference=body.reference or "seller_request")
        s.add(payout)
        s.commit()
        s.refresh(payout)
        return {"ok": True, "payout": {"id": payout.id, "seller_id": payout.seller_id, "amount_cents": payout.amount_cents, "status": payout.status, "reference": payout.reference}}


@router.post("/webhook")
async def stripe_connect_webhook_legacy():
    # Canonical Stripe webhook handler lives at POST /webhooks/stripe.
    # Kept only as an explicit tombstone to avoid duplicate processing.
    raise HTTPException(status_code=410, detail="Deprecated: use /webhooks/stripe")


# --- Admin payout execution (Stripe transfer) ---

@router.get("/admin/payouts/summary")
def admin_payout_summary(user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        sellers = s.exec(select(Seller)).all()
        out = []
        for seller in sellers:
            balance = _seller_balance_snapshot(s, seller.user_id)
            out.append({
                "seller_user_id": seller.user_id,
                "display_name": seller.display_name,
                "stripe_account_id": seller.stripe_account_id,
                "onboarding_status": seller.onboarding_status,
                "charges_enabled": seller.charges_enabled,
                "payouts_enabled": seller.payouts_enabled,
                **balance,
            })
        return {"sellers": out}


@router.post("/admin/payouts/{payout_id}/execute")
def execute_payout(payout_id: int, user: User = Depends(require_role("admin"))):
    if not stripe_configured():
        raise HTTPException(status_code=503, detail="Stripe is not configured")
    stripe.api_key = stripe_secret_key()
    with Session(engine) as s:
        payout = s.get(Payout, payout_id)
        if not payout:
            raise HTTPException(status_code=404, detail="Payout not found")
        if payout.status == "paid":
            return {"ok": True, "payout": {"id": payout.id, "status": payout.status, "stripe_transfer_id": payout.stripe_transfer_id}}
        if payout.status not in {"pending", "failed"}:
            raise HTTPException(status_code=400, detail="Payout cannot be executed from current status")

        seller = s.exec(select(Seller).where(Seller.user_id == payout.seller_id)).first()
        if not seller or not seller.stripe_account_id:
            raise HTTPException(status_code=400, detail="Seller is not onboarded to Stripe Connect")
        if not seller.payouts_enabled or not seller.charges_enabled:
            raise HTTPException(status_code=400, detail="Seller is not payout-eligible (Connect onboarding incomplete)")

        balance = _seller_balance_snapshot(s, payout.seller_id)
        # Available excludes pending payouts; allow this payout's own pending amount.
        max_allowed = balance["available_for_payout_cents"] + (payout.amount_cents if payout.status == "pending" else 0)
        if payout.amount_cents > max_allowed:
            raise HTTPException(status_code=400, detail="Payout amount exceeds available seller balance")

        try:
            transfer = stripe.Transfer.create(
                amount=payout.amount_cents,
                currency=payout.currency or "usd",
                destination=seller.stripe_account_id,
                metadata={"payout_id": str(payout.id), "seller_user_id": payout.seller_id},
                description=payout.reference or f"Marketplace payout {payout.id}",
            )
            payout.status = "paid"
            payout.stripe_transfer_id = getattr(transfer, "id", None)
            payout.stripe_destination_account = seller.stripe_account_id
            payout.failure_reason = ""
            s.add(payout)
            s.commit()
            s.refresh(payout)
            return {"ok": True, "payout": {"id": payout.id, "status": payout.status, "stripe_transfer_id": payout.stripe_transfer_id, "amount_cents": payout.amount_cents}}
        except Exception as e:
            payout.status = "failed"
            payout.failure_reason = str(e)[:500]
            s.add(payout)
            s.commit()
            raise HTTPException(status_code=502, detail=f"Stripe transfer failed: {e}")
