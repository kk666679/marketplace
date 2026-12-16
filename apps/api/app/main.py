import hashlib
import json
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlmodel import Session, func, select

_api_env = Path(__file__).resolve().parent.parent / ".env"
_root = Path(__file__).resolve().parents[3]
load_dotenv(_api_env)
load_dotenv(_root / ".env.local")
load_dotenv(_root / ".env")

from . import models  # ensure SQLModel metadata is registered
from .acp import router as acp_router
from .agent import stream_agent
from .auth import router as auth_router
from .connect import router as connect_router
from .account import router as account_router
from .catalog import router as catalog_router
from .config import demo_payments_allowed, frontend_origin, is_production, stripe_configured, stripe_secret_key, stripe_webhook_configured, stripe_webhook_secret
from .db import engine, init_db
from .deps import get_current_user, get_current_user_obj, get_optional_user, require_role
from .models import (
    CartItem,
    CommissionLedger,
    Notification,
    Order,
    OrderEvent,
    OrderItem,
    OrderParent,
    OrderStatus,
    PaymentStatus,
    Payout,
    Product,
    ProductImage,
    ProductVariant,
    Refund,
    User,
)
from .orders_service import (
    cart_payload,
    checkout_orders,
    create_payment_session,
    get_order_for_user,
    get_stripe_checkout_session,
    list_orders_for_user,
    mark_parent_failed,
    mark_parent_paid,
    mark_parent_refunded,
    mark_stripe_event_processed,
    order_payload,
    parent_payload,
    reconcile_parent_from_stripe_session,
    record_event,
    resolve_parent_for_payment,
    stripe_event_seen,
)
from .seller import Seller

@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="AI Marketplace API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(acp_router)
app.include_router(connect_router)
app.include_router(account_router)
app.include_router(catalog_router)


class ChatRequest(BaseModel):
    messages: list[dict]


class AddToCartIn(BaseModel):
    product_id: str
    quantity: int = Field(default=1, ge=1, le=99)


class UpdateCartIn(BaseModel):
    quantity: int = Field(ge=1, le=99)


class OrderStatusUpdateIn(BaseModel):
    status: OrderStatus


class RefundIn(BaseModel):
    amount_cents: int | None = Field(default=None, ge=1)
    reason: str = ""


class PayoutIn(BaseModel):
    amount_cents: int = Field(ge=1)
    reference: str = ""


class PayoutStatusIn(BaseModel):
    status: str = Field(pattern="^(pending|paid|failed)$")
    reference: str | None = None


@app.post("/orders/{parent_order_id}/cancel")
def cancel_order(
    parent_order_id: str,
    user: User = Depends(get_current_user_obj),
):
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        if user.role != "admin" and parent.user_id != user.id:
            raise HTTPException(status_code=403, detail="forbidden")
        if parent.payment_status == PaymentStatus.paid.value:
            raise HTTPException(status_code=400, detail="Paid orders must be refunded")
        if parent.status == OrderStatus.cancelled.value:
            return {"ok": True, "order": parent_payload(s, parent, include_events=True)}
        mark_parent_failed(
            s,
            parent=parent,
            actor_user_id=user.id,
            note="Order cancelled before payment",
            release_stock=True,
        )
        s.commit()
        return {"ok": True, "order": parent_payload(s, parent, include_events=True)}


@app.get("/health")
def health():
    return {"ok": True}


def _product_dict(p: Product):
    return {
        "id": p.id,
        "name": p.name,
        "description": p.description,
        "price_cents": p.price_cents,
        "stock": p.stock,
        "image_url": p.image_url,
        "availability": p.availability,
        "category": p.category,
        "seller_id": p.seller_id,
        "active": p.active,
    }


@app.get("/products")
def list_products(
    category: str | None = None,
    q: str | None = None,
    sort: str = "newest",
    page: int = 1,
    limit: int = 12,
    min_price: int | None = None,
    max_price: int | None = None,
):
    page = max(1, page)
    limit = min(max(1, limit), 48)
    with Session(engine) as s:
        stmt = select(Product).where(Product.active == True)  # noqa: E712
        if q:
            like = f"%{q.strip()}%"
            stmt = stmt.where((Product.name.ilike(like)) | (Product.description.ilike(like)) | (Product.category.ilike(like)))
        if category:
            stmt = stmt.where(Product.category == category)
        if min_price is not None:
            stmt = stmt.where(Product.price_cents >= max(0, min_price))
        if max_price is not None:
            stmt = stmt.where(Product.price_cents <= max(0, max_price))
        sort_map = {
            "newest": Product.id.desc(),
            "price_asc": Product.price_cents.asc(),
            "price_desc": Product.price_cents.desc(),
            "name": Product.name.asc(),
        }
        stmt = stmt.order_by(sort_map.get(sort, Product.id.desc()))
        total = s.exec(select(func.count()).select_from(stmt.subquery())).one()
        rows = s.exec(stmt.offset((page - 1) * limit).limit(limit)).all()
        return {
            "products": [_product_dict(p) for p in rows],
            "total": total,
            "page": page,
            "totalPages": (total + limit - 1) // limit if limit else 1,
        }


def _product_detail(s: Session, p: Product) -> dict:
    data = _product_dict(p)
    images = s.exec(select(ProductImage).where(ProductImage.product_id == p.id).order_by(ProductImage.position.asc(), ProductImage.id.asc())).all()
    variants = s.exec(select(ProductVariant).where(ProductVariant.product_id == p.id).order_by(ProductVariant.id.asc())).all()
    data["images"] = [{"id": i.id, "url": i.url, "position": i.position} for i in images]
    data["variants"] = [
        {"id": v.id, "name": v.name, "sku": v.sku, "price_cents": v.price_cents, "stock": v.stock}
        for v in variants
    ]
    return data


@app.get("/products/{product_id}")
def get_product(product_id: str):
    with Session(engine) as s:
        p = s.get(Product, product_id)
        if not p or not p.active:
            raise HTTPException(status_code=404, detail="Not found")
        return _product_detail(s, p)


@app.get("/cart")
def get_cart(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        return cart_payload(s, user_id)


@app.post("/cart")
def add_cart_item(body: AddToCartIn, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        p = s.get(Product, body.product_id)
        if not p or not p.active:
            raise HTTPException(status_code=404, detail="Unknown product")
        if p.stock < body.quantity:
            raise HTTPException(status_code=400, detail="Insufficient stock")
        existing = s.exec(
            select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == body.product_id)
        ).first()
        new_qty = body.quantity + (existing.quantity if existing else 0)
        if new_qty > p.stock:
            raise HTTPException(status_code=400, detail="Insufficient stock")
        if existing:
            existing.quantity = new_qty
            s.add(existing)
        else:
            s.add(CartItem(user_id=user_id, product_id=body.product_id, quantity=body.quantity))
        s.commit()
        return {"ok": True, "product_id": body.product_id, "quantity": new_qty, "cart": cart_payload(s, user_id)}


@app.patch("/cart/{product_id}")
def update_cart_item(product_id: str, body: UpdateCartIn, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        ci = s.exec(select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == product_id)).first()
        if not ci:
            raise HTTPException(status_code=404, detail="Item not in cart")
        p = s.get(Product, product_id)
        if not p or p.stock < body.quantity:
            raise HTTPException(status_code=400, detail="Insufficient stock")
        ci.quantity = body.quantity
        s.add(ci)
        s.commit()
        return {"ok": True, "cart": cart_payload(s, user_id)}


@app.delete("/cart/{product_id}")
def remove_cart_item(product_id: str, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        ci = s.exec(select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == product_id)).first()
        if not ci:
            raise HTTPException(status_code=404, detail="Item not in cart")
        s.delete(ci)
        s.commit()
        return {"ok": True, "cart": cart_payload(s, user_id)}


@app.post("/orders/checkout")
def checkout(user_id: str = Depends(get_current_user)):
    # Fail closed before order creation when production payments are not configured.
    if not stripe_configured() and not demo_payments_allowed():
        raise HTTPException(status_code=503, detail="Stripe is not configured for production payments")
    with Session(engine) as s:
        parent, orders = checkout_orders(s, user_id)
        payment = create_payment_session(s, parent=parent, user_id=user_id)
        checkout_url = payment.get("checkout_url") or f"/checkout/{parent.id}"
        return {
            "ok": True,
            "parent_order_id": parent.id,
            "payment_status": parent.payment_status,
            "total_cents": parent.total_cents,
            "orders": [
                {
                    "id": o.id,
                    "parent_order_id": o.parent_order_id,
                    "status": o.status,
                    "payment_status": o.payment_status,
                    "total_cents": o.total_cents,
                    "commission_cents": o.commission_cents,
                    "seller_earnings_cents": o.seller_earnings_cents,
                    "seller_id": o.seller_id,
                }
                for o in orders
            ],
            "checkout_url": checkout_url,
            "payment": payment,
        }


@app.post("/orders/{parent_order_id}/payment-session")
def create_order_payment_session(parent_order_id: str, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        return create_payment_session(s, parent=parent, user_id=user_id)


@app.get("/orders")
def list_orders(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        return {"orders": list_orders_for_user(s, user_id)}


@app.get("/orders/{order_id}")
def get_order(order_id: str, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        return get_order_for_user(s, user_id, order_id, include_events=True)


def _get_parent_or_404(s: Session, parent_order_id: str) -> OrderParent:
    parent = s.get(OrderParent, parent_order_id)
    if not parent:
        raise HTTPException(status_code=404, detail="Order not found")
    return parent


def _get_suborder_or_404(s: Session, order_id: str) -> Order:
    order = s.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Suborder not found")
    return order


@app.post("/orders/{parent_order_id}/status")
def update_parent_order_status(
    parent_order_id: str,
    body: OrderStatusUpdateIn,
    user: User = Depends(require_role("admin")),
):
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        parent.status = body.status.value
        s.add(parent)
        subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
        for sub in subs:
            # Don't mark suborders paid unless payment is actually paid.
            if body.status == OrderStatus.paid and parent.payment_status != PaymentStatus.paid.value:
                continue
            sub.status = body.status.value
            s.add(sub)
        record_event(s, parent_order_id=parent.id, actor_user_id=user.id, event_type="order.status_updated", note=f"Parent order status -> {body.status.value}")
        from .orders_service import notify
        notify(s, user_id=parent.user_id, kind="order", title="Order status updated", body=f"Order {parent.id} is now {body.status.value}.")
        s.commit()
        return {"ok": True, "order": parent_payload(s, parent, include_events=True)}


@app.post("/orders/{parent_order_id}/suborders/{order_id}/status")
def update_suborder_status(
    parent_order_id: str,
    order_id: str,
    body: OrderStatusUpdateIn,
    user: User = Depends(require_role("seller", "admin")),
):
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        sub = _get_suborder_or_404(s, order_id)
        if sub.parent_order_id != parent.id:
            raise HTTPException(status_code=404, detail="Suborder not found")
        if user.role != "admin" and sub.seller_id != user.id:
            raise HTTPException(status_code=403, detail="forbidden")
        if body.status == OrderStatus.paid and sub.payment_status != PaymentStatus.paid.value:
            raise HTTPException(status_code=400, detail="Cannot mark unpaid order as paid")
        sub.status = body.status.value
        s.add(sub)
        record_event(s, parent_order_id=parent.id, order_id=sub.id, actor_user_id=user.id, event_type="suborder.status_updated", note=f"Suborder status -> {body.status.value}")
        # Roll up parent status.
        subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
        statuses = {o.status for o in subs}
        if statuses and statuses.issubset({OrderStatus.shipped.value, OrderStatus.paid.value}):
            parent.status = OrderStatus.shipped.value if OrderStatus.shipped.value in statuses else parent.status
            s.add(parent)
        if statuses and statuses == {OrderStatus.cancelled.value}:
            parent.status = OrderStatus.cancelled.value
            s.add(parent)
        if statuses and statuses == {OrderStatus.refunded.value}:
            parent.status = OrderStatus.refunded.value
            s.add(parent)
        s.commit()
        s.refresh(sub)
        return {"ok": True, "suborder": order_payload(s, sub)}


@app.post("/orders/{parent_order_id}/refund")
def refund_order(
    parent_order_id: str,
    body: RefundIn,
    user: User = Depends(require_role("admin")),
):
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        if parent.payment_status != PaymentStatus.paid.value and parent.status != OrderStatus.refunded.value:
            raise HTTPException(status_code=400, detail="Only paid orders can be refunded; cancel unpaid orders instead")
        amount = body.amount_cents if body.amount_cents is not None else parent.total_cents
        if amount < 1 or amount > parent.total_cents:
            raise HTTPException(status_code=400, detail="Invalid refund amount")

        stripe_refund_id = None
        if stripe_configured() and parent.stripe_payment_intent_id:
            try:
                import stripe

                stripe.api_key = stripe_secret_key()
                stripe_refund = stripe.Refund.create(
                    payment_intent=parent.stripe_payment_intent_id,
                    amount=amount,
                    reason="requested_by_customer",
                    metadata={"parent_order_id": parent.id, "actor_user_id": user.id},
                )
                stripe_refund_id = getattr(stripe_refund, "id", None)
            except Exception as e:
                raise HTTPException(status_code=502, detail=f"Stripe refund failed: {e}")
        elif is_production() and parent.stripe_payment_intent_id:
            raise HTTPException(status_code=503, detail="Stripe is not configured for production refunds")

        note = body.reason or "Refund processed by admin"
        refund = mark_parent_refunded(
            s,
            parent=parent,
            amount_cents=amount,
            actor_user_id=user.id,
            note=note,
            stripe_refund_id=stripe_refund_id,
        )
        s.commit()
        s.refresh(refund)
        return {
            "ok": True,
            "refund": {
                "id": refund.id,
                "parent_order_id": refund.parent_order_id,
                "amount_cents": refund.amount_cents,
                "status": refund.status,
                "reason": refund.reason,
                "stripe_refund_id": stripe_refund_id,
            },
            "order": parent_payload(s, parent, include_events=True),
        }


class ConfirmPaymentIn(BaseModel):
    session_id: str = Field(min_length=1)


@app.post("/orders/{parent_order_id}/confirm-payment")
def confirm_payment(
    parent_order_id: str,
    body: ConfirmPaymentIn,
    user: User = Depends(get_current_user_obj),
):
    """Owner/admin-only reconciliation endpoint for Stripe Checkout return URLs.
    Never trusts the client; verifies session with Stripe and validates amount/currency/ownership.
    """
    with Session(engine) as s:
        parent = _get_parent_or_404(s, parent_order_id)
        if user.role != "admin" and parent.user_id != user.id:
            raise HTTPException(status_code=403, detail="forbidden")
        parent = reconcile_parent_from_stripe_session(s, parent=parent, user_id=parent.user_id, session_id=body.session_id)
        return {"ok": True, "order": parent_payload(s, parent, include_events=True)}


@app.post("/webhooks/stripe")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")
    event_type = "unknown"
    event_id = ""
    data_object: dict = {}

    if stripe_webhook_configured():
        if not sig:
            raise HTTPException(status_code=400, detail="Missing Stripe-Signature header")
        try:
            import stripe

            event = stripe.Webhook.construct_event(payload, sig, stripe_webhook_secret())
            event_type = event["type"]
            event_id = event["id"]
            data_object = dict(event["data"]["object"])
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid Stripe signature: {e}")
    else:
        # Fail closed in production. Allow unsigned local-dev fallback only when not in production.
        if is_production():
            raise HTTPException(status_code=503, detail="Stripe webhook secret is not configured")
        try:
            body = json.loads(payload.decode("utf-8") or "{}")
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid webhook payload")
        event_type = str(body.get("type") or "unknown")
        event_id = str(body.get("id") or f"evt_dev_{hashlib.sha256(payload).hexdigest()[:24]}")
        data_object = dict((body.get("data") or {}).get("object") or {})

    payload_hash = hashlib.sha256(payload).hexdigest()
    with Session(engine) as s:
        if event_id and stripe_event_seen(s, event_id):
            return {"received": True, "duplicate": True}

        metadata = data_object.get("metadata") or {}
        session_id = data_object.get("id") if event_type.startswith("checkout.session.") else data_object.get("checkout_session")
        payment_intent = data_object.get("payment_intent") if isinstance(data_object.get("payment_intent"), str) else (data_object.get("id") if event_type.startswith("payment_intent.") else None)
        parent = resolve_parent_for_payment(
            s,
            order_id=metadata.get("order_id"),
            parent_order_id=metadata.get("parent_order_id"),
            stripe_session_id=session_id if isinstance(session_id, str) else None,
            stripe_payment_intent_id=payment_intent if isinstance(payment_intent, str) else None,
        )

        # Ownership/identity verification against trusted server order record.
        if parent:
            meta_parent = metadata.get("parent_order_id") or metadata.get("order_id")
            if meta_parent and meta_parent not in {parent.id}:
                # Could also be a suborder id; allow only if it resolves to same parent.
                if not (meta_parent.startswith("ord_") and resolve_parent_for_payment(s, order_id=meta_parent) and resolve_parent_for_payment(s, order_id=meta_parent).id == parent.id):
                    record_event(s, parent_order_id=parent.id, event_type="stripe.verification_failed", note=f"{event_type}: metadata parent/order id mismatch")
                    if event_id:
                        mark_stripe_event_processed(s, event_id=event_id, event_type=event_type, payload_hash=payload_hash)
                    s.commit()
                    raise HTTPException(status_code=400, detail="Webhook metadata does not match order")
            meta_user = metadata.get("user_id")
            if meta_user and meta_user != parent.user_id:
                record_event(s, parent_order_id=parent.id, event_type="stripe.verification_failed", note=f"{event_type}: metadata user mismatch")
                if event_id:
                    mark_stripe_event_processed(s, event_id=event_id, event_type=event_type, payload_hash=payload_hash)
                s.commit()
                raise HTTPException(status_code=400, detail="Webhook metadata user does not match order")
            client_ref = data_object.get("client_reference_id")
            if client_ref and client_ref != parent.id:
                record_event(s, parent_order_id=parent.id, event_type="stripe.verification_failed", note=f"{event_type}: client_reference_id mismatch")
                if event_id:
                    mark_stripe_event_processed(s, event_id=event_id, event_type=event_type, payload_hash=payload_hash)
                s.commit()
                raise HTTPException(status_code=400, detail="Webhook client_reference_id does not match order")

        # Amount/currency verification when available from event payload.
        amount_total = data_object.get("amount_total")
        if amount_total is None and isinstance(data_object.get("amount"), int):
            amount_total = data_object.get("amount")
        if amount_total is None and isinstance(data_object.get("amount_received"), int):
            amount_total = data_object.get("amount_received")
        currency = data_object.get("currency")
        if isinstance(currency, str):
            currency = currency.lower()

        try:
            if event_type == "checkout.session.completed" and parent:
                if data_object.get("payment_status") in (None, "paid", "no_payment_required"):
                    mark_parent_paid(
                        s,
                        parent=parent,
                        stripe_session_id=session_id if isinstance(session_id, str) else None,
                        stripe_payment_intent_id=payment_intent if isinstance(payment_intent, str) else None,
                        note=f"Stripe event {event_type}",
                        expected_amount_cents=amount_total if isinstance(amount_total, int) else None,
                        expected_currency=currency,
                    )
                else:
                    record_event(s, parent_order_id=parent.id, event_type=f"stripe.{event_type}", note=f"Checkout completed with payment_status={data_object.get('payment_status')}")
            elif event_type in {"checkout.session.async_payment_succeeded", "payment_intent.succeeded"} and parent:
                mark_parent_paid(
                    s,
                    parent=parent,
                    stripe_session_id=session_id if isinstance(session_id, str) else None,
                    stripe_payment_intent_id=payment_intent if isinstance(payment_intent, str) else None,
                    note=f"Stripe event {event_type}",
                    expected_amount_cents=amount_total if isinstance(amount_total, int) else None,
                    expected_currency=currency,
                )
            elif event_type in {"payment_intent.payment_failed", "checkout.session.async_payment_failed", "checkout.session.expired"} and parent:
                mark_parent_failed(
                    s,
                    parent=parent,
                    stripe_session_id=session_id if isinstance(session_id, str) else None,
                    stripe_payment_intent_id=payment_intent if isinstance(payment_intent, str) else None,
                    note=f"Stripe event {event_type}",
                    release_stock=(event_type in {"checkout.session.expired", "checkout.session.async_payment_failed"}),
                    expected_amount_cents=amount_total if isinstance(amount_total, int) else None,
                    expected_currency=currency,
                )
            elif event_type == "charge.refunded" and parent:
                amount = data_object.get("amount_refunded")
                mark_parent_refunded(
                    s,
                    parent=parent,
                    amount_cents=amount if isinstance(amount, int) else None,
                    note=f"Stripe refund webhook {event_type}",
                    expected_currency=currency,
                )
            elif event_type == "account.updated":
                acct = data_object
                seller = s.exec(select(Seller).where(Seller.stripe_account_id == acct.get("id"))).first()
                if seller:
                    from .connect import _sync_seller_from_stripe_account
                    _sync_seller_from_stripe_account(seller, dict(acct))
                    s.add(seller)
                    record_event(s, event_type="stripe.account.updated", note=f"Seller Connect account updated: {seller.stripe_account_id}")
                else:
                    record_event(s, event_type="stripe.account.updated", note="Connect account.updated received (no matching seller)")
            else:
                # Keep an audit trail for unknown/unmatched events.
                record_event(s, parent_order_id=parent.id if parent else None, event_type=f"stripe.{event_type}", note="Stripe webhook received (unmatched or ignored)")
        except HTTPException as e:
            # Do not mark event as processed when verification fails; allows investigation/replay after fix.
            parent_id = parent.id if parent else (metadata.get("parent_order_id") or metadata.get("order_id"))
            s.rollback()
            with Session(engine) as s2:
                record_event(s2, parent_order_id=parent_id, event_type="stripe.verification_failed", note=f"{event_type}: {e.detail}")
                s2.commit()
            raise

        if event_id:
            mark_stripe_event_processed(s, event_id=event_id, event_type=event_type, payload_hash=payload_hash)
        s.commit()

    return {"received": True}


@app.post("/chat")
async def chat(req: ChatRequest, user_id: str | None = Depends(get_optional_user)):
    async def gen():
        with Session(engine) as session:
            async for ev in stream_agent(session, user_id, req.messages):
                yield f"data: {json.dumps(ev)}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream")


@app.get("/me")
def me(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        u = s.get(User, user_id)
        if not u:
            raise HTTPException(status_code=404, detail="User not found")
        return {"id": u.id, "email": u.email, "role": u.role}


@app.get("/seller/dashboard")
def seller_dashboard(user: User = Depends(require_role("seller", "admin"))):
    with Session(engine) as s:
        products = s.exec(select(Product).where(Product.seller_id == user.id).order_by(Product.id.desc())).all()
        if not products and user.role == "admin":
            products = s.exec(select(Product).order_by(Product.id.desc())).all()
        seller = s.exec(select(Seller).where(Seller.user_id == user.id)).first()
        orders = s.exec(select(Order).where(Order.seller_id == user.id).order_by(Order.id.desc())).all()
        revenue = sum(o.seller_earnings_cents for o in orders if o.payment_status == PaymentStatus.paid.value)
        pending_payout = sum(o.seller_earnings_cents for o in orders if o.payment_status == PaymentStatus.paid.value and o.status in {OrderStatus.paid.value, OrderStatus.shipped.value})
        return {
            "seller": {
                "id": user.id,
                "email": user.email,
                "display_name": seller.display_name if seller else user.email.split("@")[0],
                "onboarding_status": seller.onboarding_status if seller else "not_started",
            },
            "stats": {
                "product_count": len(products),
                "order_count": len(orders),
                "revenue_cents": revenue,
                "pending_payout_cents": pending_payout,
                "pending_orders": len([o for o in orders if o.status == OrderStatus.pending.value]),
            },
            "products": [_product_dict(p) for p in products],
            "orders": [order_payload(s, o) for o in orders[:20]],
        }


@app.get("/seller/orders")
def seller_orders(user: User = Depends(require_role("seller", "admin"))):
    with Session(engine) as s:
        stmt = select(Order).order_by(Order.id.desc())
        if user.role != "admin":
            stmt = stmt.where(Order.seller_id == user.id)
        orders = s.exec(stmt).all()
        return {"orders": [order_payload(s, o) for o in orders]}


@app.get("/admin/dashboard")
def admin_dashboard(user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        users = s.exec(select(User)).all()
        products = s.exec(select(Product)).all()
        orders = s.exec(select(Order)).all()
        parents = s.exec(select(OrderParent)).all()
        sellers = s.exec(select(Seller)).all()
        ledgers = s.exec(select(CommissionLedger)).all()
        payouts = s.exec(select(Payout)).all()
        refunds = s.exec(select(Refund)).all()
        return {
            "stats": {
                "users": len(users),
                "sellers": len(sellers),
                "products": len(products),
                "orders": len(parents) or len(orders),
                "suborders": len(orders),
                "revenue_cents": sum(o.total_cents for o in parents) or sum(o.total_cents for o in orders),
                "commission_cents": sum(l.commission_cents for l in ledgers),
                "seller_earnings_cents": sum(l.seller_earnings_cents for l in ledgers),
                "payouts_cents": sum(p.amount_cents for p in payouts),
                "refunds_cents": sum(r.amount_cents for r in refunds),
            },
            "recent_orders": [parent_payload(s, p) for p in parents[:20]],
            "products": [_product_dict(p) for p in products[:20]],
        }


@app.get("/admin/orders")
def admin_orders(user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        parents = s.exec(select(OrderParent).order_by(OrderParent.created_at.desc())).all()
        return {"orders": [parent_payload(s, p, include_events=True) for p in parents]}


@app.post("/admin/sellers/{seller_id}/payouts")
def create_seller_payout(
    seller_id: str,
    body: PayoutIn,
    user: User = Depends(require_role("admin")),
):
    with Session(engine) as s:
        seller = s.exec(select(Seller).where(Seller.user_id == seller_id)).first()
        if not seller and not s.exec(select(Order).where(Order.seller_id == seller_id)).first():
            raise HTTPException(status_code=404, detail="Seller not found")
        payout = Payout(seller_id=seller_id, amount_cents=body.amount_cents, currency="usd", status="pending", reference=body.reference)
        s.add(payout)
        s.commit()
        s.refresh(payout)
        return {"ok": True, "payout": {"id": payout.id, "seller_id": payout.seller_id, "amount_cents": payout.amount_cents, "status": payout.status, "reference": payout.reference}}


@app.get("/admin/payouts")
def list_payouts(user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        payouts = s.exec(select(Payout).order_by(Payout.id.desc())).all()
        return {
            "payouts": [
                {
                    "id": p.id,
                    "seller_id": p.seller_id,
                    "amount_cents": p.amount_cents,
                    "currency": p.currency,
                    "status": p.status,
                    "reference": p.reference,
                    "stripe_transfer_id": getattr(p, "stripe_transfer_id", None),
                    "stripe_destination_account": getattr(p, "stripe_destination_account", None),
                    "failure_reason": getattr(p, "failure_reason", ""),
                    "created_at": p.created_at.isoformat() if p.created_at else None,
                }
                for p in payouts
            ]
        }


class UserRoleUpdateIn(BaseModel):
    role: str = Field(pattern="^(buyer|seller|admin)$")


@app.get("/admin/users")
def admin_users(user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        users = s.exec(select(User).order_by(User.id.desc())).all()
        sellers = {row.user_id for row in s.exec(select(Seller)).all()}
        order_counts: dict[str, int] = {}
        for o in s.exec(select(OrderParent)).all():
            order_counts[o.user_id] = order_counts.get(o.user_id, 0) + 1
        return {
            "users": [
                {
                    "id": u.id,
                    "email": u.email,
                    "role": u.role,
                    "has_seller_profile": u.id in sellers,
                    "order_count": order_counts.get(u.id, 0),
                }
                for u in users
            ]
        }


@app.patch("/admin/users/{user_id}/role")
def admin_update_user_role(user_id: str, body: UserRoleUpdateIn, user: User = Depends(require_role("admin"))):
    with Session(engine) as s:
        target = s.get(User, user_id)
        if not target:
            raise HTTPException(status_code=404, detail="User not found")
        if target.id == user.id and body.role != "admin":
            raise HTTPException(status_code=400, detail="Cannot demote your own admin account")
        target.role = body.role
        s.add(target)
        # Ensure seller profile exists when promoting to seller/admin.
        if body.role in {"seller", "admin"}:
            existing = s.exec(select(Seller).where(Seller.user_id == target.id)).first()
            if not existing:
                s.add(Seller(
                    id=f"seller_{target.id}",
                    user_id=target.id,
                    display_name=(target.email.split("@")[0] if target.email else "Seller"),
                    onboarding_status="not_started",
                ))
        s.commit()
        s.refresh(target)
        return {"ok": True, "user": {"id": target.id, "email": target.email, "role": target.role}}


@app.post("/admin/payouts/{payout_id}/status")
def update_payout_status(
    payout_id: int,
    body: PayoutStatusIn,
    user: User = Depends(require_role("admin")),
):
    with Session(engine) as s:
        payout = s.get(Payout, payout_id)
        if not payout:
            raise HTTPException(status_code=404, detail="Payout not found")
        # Prevent manual "paid" without a real Stripe transfer record when Stripe is configured.
        if body.status == "paid" and stripe_configured() and not payout.stripe_transfer_id:
            raise HTTPException(status_code=400, detail="Use /connect/admin/payouts/{id}/execute for Stripe-backed payouts")
        payout.status = body.status
        if body.reference is not None:
            payout.reference = body.reference
        if body.status != "failed":
            payout.failure_reason = ""
        s.add(payout)
        s.commit()
        s.refresh(payout)
        return {"ok": True, "payout": {"id": payout.id, "seller_id": payout.seller_id, "amount_cents": payout.amount_cents, "currency": payout.currency, "status": payout.status, "reference": payout.reference, "stripe_transfer_id": payout.stripe_transfer_id}}
