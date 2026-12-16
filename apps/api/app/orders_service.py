import os
import uuid

from fastapi import HTTPException
from sqlmodel import Session, select

from .config import demo_payments_allowed, frontend_origin, platform_commission_rate, stripe_configured, stripe_secret_key
from .models import (
    Address,
    CartItem,
    CommissionLedger,
    Notification,
    Order,
    OrderEvent,
    OrderItem,
    OrderParent,
    OrderStatus,
    PaymentStatus,
    Product,
    Refund,
    StripeEvent,
)


def commission_rate() -> float:
    rate = platform_commission_rate()
    return min(max(rate, 0.0), 0.5)


def record_event(
    s: Session,
    *,
    event_type: str,
    note: str = "",
    parent_order_id: str | None = None,
    order_id: str | None = None,
    actor_user_id: str | None = None,
) -> None:
    s.add(
        OrderEvent(
            parent_order_id=parent_order_id,
            order_id=order_id,
            actor_user_id=actor_user_id,
            event_type=event_type,
            note=note,
        )
    )


def notify(s: Session, *, user_id: str, kind: str, title: str, body: str = "") -> None:
    if not user_id:
        return
    s.add(Notification(user_id=user_id, kind=kind, title=title, body=body))


def _money_matches(expected: int, actual: int | None, *, label: str) -> None:
    if actual is None:
        raise HTTPException(status_code=400, detail=f"Missing {label} from payment provider")
    if int(actual) != int(expected):
        raise HTTPException(status_code=400, detail=f"{label} mismatch")


def _currency_matches(expected: str, actual: str | None) -> None:
    if not actual:
        raise HTTPException(status_code=400, detail="Missing currency from payment provider")
    if (actual or "").lower() != (expected or "usd").lower():
        raise HTTPException(status_code=400, detail="Currency mismatch")


def cart_payload(s: Session, user_id: str) -> dict:
    rows = s.exec(select(CartItem).where(CartItem.user_id == user_id)).all()
    items = []
    total = 0
    for ci in rows:
        p = s.get(Product, ci.product_id)
        if not p:
            continue
        line = p.price_cents * ci.quantity
        total += line
        items.append(
            {
                "product_id": p.id,
                "name": p.name,
                "quantity": ci.quantity,
                "unit_price_cents": p.price_cents,
                "line_total_cents": line,
                "image_url": p.image_url,
                "stock": p.stock,
                "seller_id": p.seller_id,
                "category": p.category,
            }
        )
    return {"items": items, "total_cents": total}


def checkout_orders(s: Session, user_id: str) -> tuple[OrderParent, list[Order]]:
    rows = s.exec(select(CartItem).where(CartItem.user_id == user_id)).all()
    if not rows:
        raise HTTPException(status_code=400, detail="Cart is empty")

    grouped: dict[str, list[tuple[Product, CartItem]]] = {}
    for ci in rows:
        p = s.get(Product, ci.product_id)
        if not p or not p.active:
            raise HTTPException(status_code=400, detail="A cart product no longer exists")
        if p.stock < ci.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {p.name}")
        if p.price_cents < 0:
            raise HTTPException(status_code=400, detail="Invalid product price")
        grouped.setdefault(p.seller_id, []).append((p, ci))

    rate = commission_rate()
    subtotal = sum(p.price_cents * ci.quantity for pairs in grouped.values() for p, ci in pairs)
    shipping_cents = 0
    tax_cents = 0
    total_cents = subtotal + shipping_cents + tax_cents
    default_addr = s.exec(
        select(Address).where(Address.user_id == user_id).order_by(Address.is_default.desc(), Address.id.desc())
    ).first()
    parent = OrderParent(
        id=f"orp_{uuid.uuid4().hex[:12]}",
        user_id=user_id,
        status=OrderStatus.pending.value,
        payment_status=PaymentStatus.unpaid.value,
        subtotal_cents=subtotal,
        shipping_cents=shipping_cents,
        tax_cents=tax_cents,
        total_cents=total_cents,
        currency="usd",
        shipping_name=default_addr.name if default_addr else "",
        shipping_line1=default_addr.line1 if default_addr else "",
        shipping_line2=default_addr.line2 if default_addr else "",
        shipping_city=default_addr.city if default_addr else "",
        shipping_state=default_addr.state if default_addr else "",
        shipping_postal_code=default_addr.postal_code if default_addr else "",
        shipping_country=default_addr.country if default_addr else "US",
    )
    s.add(parent)
    s.flush()

    created: list[Order] = []
    for seller_id, pairs in grouped.items():
        seller_subtotal = sum(p.price_cents * ci.quantity for p, ci in pairs)
        commission_cents = int(round(seller_subtotal * rate))
        seller_earnings_cents = seller_subtotal - commission_cents
        order = Order(
            id=f"ord_{uuid.uuid4().hex[:12]}",
            parent_order_id=parent.id,
            user_id=user_id,
            seller_id=seller_id,
            status=OrderStatus.pending.value,
            payment_status=PaymentStatus.unpaid.value,
            subtotal_cents=seller_subtotal,
            shipping_cents=0,
            tax_cents=0,
            total_cents=seller_subtotal,
            commission_cents=commission_cents,
            seller_earnings_cents=seller_earnings_cents,
            currency="usd",
        )
        s.add(order)
        s.flush()

        for p, ci in pairs:
            line_total = p.price_cents * ci.quantity
            s.add(
                OrderItem(
                    order_id=order.id,
                    product_id=p.id,
                    product_name=p.name,
                    quantity=ci.quantity,
                    unit_price_cents=p.price_cents,
                    line_total_cents=line_total,
                )
            )
            p.stock -= ci.quantity
            p.availability = "in_stock" if p.stock > 0 else "out_of_stock"
            s.add(p)

        s.add(
            CommissionLedger(
                parent_order_id=parent.id,
                order_id=order.id,
                seller_id=seller_id,
                gross_cents=seller_subtotal,
                commission_cents=commission_cents,
                seller_earnings_cents=seller_earnings_cents,
                status="pending",
            )
        )
        record_event(
            s,
            parent_order_id=parent.id,
            order_id=order.id,
            actor_user_id=user_id,
            event_type="order.created",
            note="Suborder created from checkout",
        )
        created.append(order)

    record_event(
        s,
        parent_order_id=parent.id,
        order_id=None,
        actor_user_id=user_id,
        event_type="checkout.created",
        note=f"{len(created)} seller suborder(s)",
    )
    notify(s, user_id=user_id, kind="order", title="Order placed", body=f"Order {parent.id} was created with {len(created)} seller suborder(s).")
    seller_ids = sorted({o.seller_id for o in created})
    for sid in seller_ids:
        notify(s, user_id=sid, kind="order", title="New order received", body=f"You received a new suborder for parent order {parent.id}.")
    for ci in rows:
        s.delete(ci)
    s.commit()
    s.refresh(parent)
    for o in created:
        s.refresh(o)
    return parent, created


def order_payload(s: Session, o: Order) -> dict:
    items = []
    for oi in s.exec(select(OrderItem).where(OrderItem.order_id == o.id)).all():
        p = s.get(Product, oi.product_id)
        items.append(
            {
                "product_id": oi.product_id,
                "name": oi.product_name or (p.name if p else oi.product_id),
                "quantity": oi.quantity,
                "unit_price_cents": oi.unit_price_cents,
                "line_total_cents": oi.line_total_cents or (oi.unit_price_cents * oi.quantity),
                "image_url": p.image_url if p else "",
            }
        )
    return {
        "id": o.id,
        "parent_order_id": o.parent_order_id,
        "user_id": o.user_id,
        "status": o.status,
        "payment_status": o.payment_status,
        "subtotal_cents": o.subtotal_cents,
        "shipping_cents": o.shipping_cents,
        "tax_cents": o.tax_cents,
        "total_cents": o.total_cents,
        "commission_cents": o.commission_cents,
        "seller_earnings_cents": o.seller_earnings_cents,
        "seller_id": o.seller_id,
        "currency": o.currency,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "items": items,
    }


def parent_payload(s: Session, parent: OrderParent, include_events: bool = False) -> dict:
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id).order_by(Order.id.desc())).all()
    data = {
        "id": parent.id,
        "status": parent.status,
        "payment_status": parent.payment_status,
        "subtotal_cents": parent.subtotal_cents,
        "shipping_cents": parent.shipping_cents,
        "tax_cents": parent.tax_cents,
        "total_cents": parent.total_cents,
        "currency": parent.currency,
        "shipping_address": {
            "name": getattr(parent, "shipping_name", ""),
            "line1": getattr(parent, "shipping_line1", ""),
            "line2": getattr(parent, "shipping_line2", ""),
            "city": getattr(parent, "shipping_city", ""),
            "state": getattr(parent, "shipping_state", ""),
            "postal_code": getattr(parent, "shipping_postal_code", ""),
            "country": getattr(parent, "shipping_country", "US"),
        } if (getattr(parent, "shipping_line1", "") or getattr(parent, "shipping_name", "")) else None,
        "stripe_session_id": parent.stripe_session_id,
        "stripe_payment_intent_id": parent.stripe_payment_intent_id,
        "created_at": parent.created_at.isoformat() if parent.created_at else None,
        "suborders": [order_payload(s, o) for o in subs],
    }
    if include_events:
        events = s.exec(select(OrderEvent).where(OrderEvent.parent_order_id == parent.id).order_by(OrderEvent.id.desc())).all()
        data["events"] = [
            {"id": e.id, "type": e.event_type, "note": e.note, "order_id": e.order_id, "created_at": e.created_at.isoformat() if e.created_at else None}
            for e in events
        ]
    return data


def get_order_for_user(s: Session, user_id: str, order_id: str, *, include_events: bool = False) -> dict:
    parent = s.get(OrderParent, order_id)
    if parent:
        if parent.user_id != user_id:
            raise HTTPException(status_code=404, detail="Order not found")
        return parent_payload(s, parent, include_events=include_events)

    o = s.get(Order, order_id)
    if not o or o.user_id != user_id:
        raise HTTPException(status_code=404, detail="Order not found")
    if o.parent_order_id:
        parent = s.get(OrderParent, o.parent_order_id)
        if parent and parent.user_id == user_id:
            return parent_payload(s, parent, include_events=include_events)
    return {
        "id": o.parent_order_id or o.id,
        "status": o.status,
        "payment_status": o.payment_status,
        "subtotal_cents": o.subtotal_cents or o.total_cents,
        "shipping_cents": o.shipping_cents,
        "tax_cents": o.tax_cents,
        "total_cents": o.total_cents,
        "currency": o.currency,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "suborders": [order_payload(s, o)],
        "events": [],
    }


def list_orders_for_user(s: Session, user_id: str) -> list[dict]:
    parents = s.exec(select(OrderParent).where(OrderParent.user_id == user_id).order_by(OrderParent.created_at.desc())).all()
    result = [parent_payload(s, p) for p in parents]
    if result:
        return result

    legacy = s.exec(select(Order).where(Order.user_id == user_id).order_by(Order.id.desc())).all()
    for o in legacy:
        result.append(
            {
                "id": o.parent_order_id or o.id,
                "status": o.status,
                "payment_status": o.payment_status,
                "subtotal_cents": o.subtotal_cents or o.total_cents,
                "shipping_cents": o.shipping_cents,
                "tax_cents": o.tax_cents,
                "total_cents": o.total_cents,
                "currency": o.currency,
                "created_at": o.created_at.isoformat() if o.created_at else None,
                "suborders": [order_payload(s, o)],
            }
        )
    return result


def mark_parent_paid(
    s: Session,
    *,
    parent: OrderParent,
    stripe_session_id: str | None = None,
    stripe_payment_intent_id: str | None = None,
    actor_user_id: str | None = None,
    note: str = "Payment confirmed",
    expected_amount_cents: int | None = None,
    expected_currency: str | None = None,
) -> None:
    if parent.payment_status == PaymentStatus.refunded.value:
        record_event(s, parent_order_id=parent.id, actor_user_id=actor_user_id, event_type="payment.ignored", note=f"Ignored paid event for refunded order: {note}")
        return

    if expected_amount_cents is not None:
        _money_matches(parent.total_cents, expected_amount_cents, label="Payment amount")
    if expected_currency is not None:
        _currency_matches(parent.currency, expected_currency)

    # Bind Stripe identifiers on first sight; reject conflicting re-use.
    if stripe_session_id and parent.stripe_session_id and parent.stripe_session_id != stripe_session_id:
        raise HTTPException(status_code=400, detail="Stripe session does not match order")
    if stripe_payment_intent_id and parent.stripe_payment_intent_id and parent.stripe_payment_intent_id != stripe_payment_intent_id:
        raise HTTPException(status_code=400, detail="Stripe payment intent does not match order")

    changed = parent.payment_status != PaymentStatus.paid.value or parent.status != OrderStatus.paid.value
    parent.payment_status = PaymentStatus.paid.value
    parent.status = OrderStatus.paid.value
    if stripe_session_id:
        parent.stripe_session_id = stripe_session_id
    if stripe_payment_intent_id:
        parent.stripe_payment_intent_id = stripe_payment_intent_id
    s.add(parent)

    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    for sub in subs:
        sub.payment_status = PaymentStatus.paid.value
        sub.status = OrderStatus.paid.value
        if stripe_session_id:
            sub.stripe_session_id = stripe_session_id
        s.add(sub)
        ledgers = s.exec(select(CommissionLedger).where(CommissionLedger.order_id == sub.id)).all()
        for ledger in ledgers:
            ledger.status = "settled"
            s.add(ledger)

    if changed:
        record_event(
            s,
            parent_order_id=parent.id,
            actor_user_id=actor_user_id,
            event_type="payment.succeeded",
            note=note,
        )
        notify(s, user_id=parent.user_id, kind="payment", title="Payment confirmed", body=f"Payment confirmed for order {parent.id}.")
        for sub in subs:
            notify(s, user_id=sub.seller_id, kind="payment", title="Order paid", body=f"Order {sub.id} for parent {parent.id} was paid.")


def _release_stock_for_parent(s: Session, parent: OrderParent, *, note: str) -> None:
    # Idempotent stock release based on ledger event.
    existing = s.exec(
        select(OrderEvent).where(
            OrderEvent.parent_order_id == parent.id,
            OrderEvent.event_type == "stock.released",
        )
    ).first()
    if existing:
        return
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    for sub in subs:
        for oi in s.exec(select(OrderItem).where(OrderItem.order_id == sub.id)).all():
            p = s.get(Product, oi.product_id)
            if not p:
                continue
            p.stock += oi.quantity
            p.availability = "in_stock" if p.stock > 0 else "out_of_stock"
            s.add(p)
    record_event(s, parent_order_id=parent.id, event_type="stock.released", note=note)


def mark_parent_failed(
    s: Session,
    *,
    parent: OrderParent,
    stripe_session_id: str | None = None,
    stripe_payment_intent_id: str | None = None,
    actor_user_id: str | None = None,
    note: str = "Payment failed",
    release_stock: bool = False,
    expected_amount_cents: int | None = None,
    expected_currency: str | None = None,
) -> None:
    if parent.payment_status == PaymentStatus.paid.value:
        # Never downgrade a paid order due to late/duplicate failure events.
        record_event(s, parent_order_id=parent.id, actor_user_id=actor_user_id, event_type="payment.ignored", note=f"Ignored failure event for paid order: {note}")
        return
    if parent.payment_status == PaymentStatus.refunded.value:
        record_event(s, parent_order_id=parent.id, actor_user_id=actor_user_id, event_type="payment.ignored", note=f"Ignored failure event for refunded order: {note}")
        return

    if expected_amount_cents is not None:
        _money_matches(parent.total_cents, expected_amount_cents, label="Payment amount")
    if expected_currency is not None:
        _currency_matches(parent.currency, expected_currency)

    if stripe_session_id and parent.stripe_session_id and parent.stripe_session_id != stripe_session_id:
        raise HTTPException(status_code=400, detail="Stripe session does not match order")
    if stripe_payment_intent_id and parent.stripe_payment_intent_id and parent.stripe_payment_intent_id != stripe_payment_intent_id:
        raise HTTPException(status_code=400, detail="Stripe payment intent does not match order")

    changed = parent.payment_status != PaymentStatus.failed.value or (release_stock and parent.status != OrderStatus.cancelled.value)
    parent.payment_status = PaymentStatus.failed.value
    if release_stock:
        parent.status = OrderStatus.cancelled.value
    if stripe_session_id:
        parent.stripe_session_id = stripe_session_id
    if stripe_payment_intent_id:
        parent.stripe_payment_intent_id = stripe_payment_intent_id
    s.add(parent)
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    for sub in subs:
        sub.payment_status = PaymentStatus.failed.value
        if release_stock:
            sub.status = OrderStatus.cancelled.value
        if stripe_session_id:
            sub.stripe_session_id = stripe_session_id
        s.add(sub)
    if release_stock:
        _release_stock_for_parent(s, parent, note=note)
    if changed:
        record_event(
            s,
            parent_order_id=parent.id,
            actor_user_id=actor_user_id,
            event_type="payment.failed",
            note=note,
        )
        notify(s, user_id=parent.user_id, kind="payment", title="Payment failed", body=f"Payment failed for order {parent.id}.")


def mark_parent_refunded(
    s: Session,
    *,
    parent: OrderParent,
    amount_cents: int | None = None,
    actor_user_id: str | None = None,
    note: str = "Refund processed",
    stripe_refund_id: str | None = None,
    expected_currency: str | None = None,
) -> Refund:
    if parent.payment_status != PaymentStatus.paid.value and parent.status != OrderStatus.refunded.value:
        raise HTTPException(status_code=400, detail="Only paid orders can be refunded")
    if expected_currency is not None:
        _currency_matches(parent.currency, expected_currency)

    requested_amount = parent.total_cents if amount_cents is None else int(amount_cents)
    if requested_amount < 1 or requested_amount > parent.total_cents:
        raise HTTPException(status_code=400, detail="Invalid refund amount")

    existing = s.exec(
        select(Refund).where(Refund.parent_order_id == parent.id, Refund.status == "processed")
    ).first()
    if existing:
        return existing

    parent.payment_status = PaymentStatus.refunded.value
    parent.status = OrderStatus.refunded.value
    s.add(parent)
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    for sub in subs:
        sub.payment_status = PaymentStatus.refunded.value
        sub.status = OrderStatus.refunded.value
        s.add(sub)
        ledgers = s.exec(select(CommissionLedger).where(CommissionLedger.order_id == sub.id)).all()
        for ledger in ledgers:
            ledger.status = "reversed"
            s.add(ledger)
    refund = Refund(
        parent_order_id=parent.id,
        order_id=None,
        amount_cents=requested_amount,
        reason=note if not stripe_refund_id else f"{note} (stripe_refund={stripe_refund_id})",
        status="processed",
    )
    s.add(refund)
    record_event(s, parent_order_id=parent.id, actor_user_id=actor_user_id, event_type="refund.processed", note=refund.reason)
    notify(s, user_id=parent.user_id, kind="refund", title="Refund processed", body=f"Refund processed for order {parent.id}.")
    for sub in subs:
        notify(s, user_id=sub.seller_id, kind="refund", title="Order refunded", body=f"Order {sub.id} for parent {parent.id} was refunded.")
    s.flush()
    return refund


def resolve_parent_for_payment(
    s: Session,
    *,
    order_id: str | None = None,
    parent_order_id: str | None = None,
    stripe_session_id: str | None = None,
    stripe_payment_intent_id: str | None = None,
) -> OrderParent | None:
    if parent_order_id:
        parent = s.get(OrderParent, parent_order_id)
        if parent:
            return parent
    if order_id:
        parent = s.get(OrderParent, order_id)
        if parent:
            return parent
        sub = s.get(Order, order_id)
        if sub and sub.parent_order_id:
            return s.get(OrderParent, sub.parent_order_id)
        if sub:
            # legacy suborder without parent: create synthetic parent for ledger consistency
            synthetic_id = f"par_legacy_{sub.id}"
            existing = s.get(OrderParent, synthetic_id)
            if existing:
                return existing
            parent = OrderParent(
                id=synthetic_id,
                user_id=sub.user_id,
                status=sub.status,
                payment_status=sub.payment_status,
                subtotal_cents=sub.subtotal_cents or sub.total_cents,
                shipping_cents=sub.shipping_cents,
                tax_cents=sub.tax_cents,
                total_cents=sub.total_cents,
                currency=sub.currency or "usd",
                stripe_session_id=sub.stripe_session_id,
            )
            s.add(parent)
            sub.parent_order_id = parent.id
            s.add(sub)
            s.flush()
            return parent
    if stripe_session_id:
        parent = s.exec(select(OrderParent).where(OrderParent.stripe_session_id == stripe_session_id)).first()
        if parent:
            return parent
        sub = s.exec(select(Order).where(Order.stripe_session_id == stripe_session_id)).first()
        if sub and sub.parent_order_id:
            return s.get(OrderParent, sub.parent_order_id)
    if stripe_payment_intent_id:
        return s.exec(select(OrderParent).where(OrderParent.stripe_payment_intent_id == stripe_payment_intent_id)).first()
    return None


def stripe_event_seen(s: Session, event_id: str) -> bool:
    return s.get(StripeEvent, event_id) is not None


def mark_stripe_event_processed(s: Session, *, event_id: str, event_type: str, payload_hash: str = "") -> None:
    s.add(StripeEvent(id=event_id, event_type=event_type, payload_hash=payload_hash))


def _demo_checkout(s: Session, *, parent: OrderParent, user_id: str, note: str) -> dict:
    existing = s.exec(
        select(OrderEvent).where(
            OrderEvent.parent_order_id == parent.id,
            OrderEvent.event_type == "payment.demo_checkout",
        )
    ).first()
    parent.payment_status = PaymentStatus.pending.value
    s.add(parent)
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    for sub in subs:
        sub.payment_status = PaymentStatus.pending.value
        s.add(sub)
    if not existing:
        record_event(s, parent_order_id=parent.id, actor_user_id=user_id, event_type="payment.demo_checkout", note=note)
    s.commit()
    s.refresh(parent)
    return {
        "ok": True,
        "mode": "demo",
        "checkout_url": f"/checkout/{parent.id}",
        "order_id": parent.id,
        "parent_order_id": parent.id,
        "payment_status": parent.payment_status,
    }


def create_payment_session(s: Session, *, parent: OrderParent, user_id: str) -> dict:
    """Create a Stripe Checkout session for a parent order, or a demo local checkout URL."""
    if parent.user_id != user_id:
        raise HTTPException(status_code=404, detail="Order not found")
    if parent.payment_status == PaymentStatus.paid.value:
        return {"ok": False, "error": "order is already paid"}
    subs = s.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
    if not subs:
        raise HTTPException(status_code=400, detail="Order has no items")

    if not stripe_configured():
        if not demo_payments_allowed():
            raise HTTPException(status_code=503, detail="Stripe is not configured for production payments")
        return _demo_checkout(s, parent=parent, user_id=user_id, note="Demo checkout (Stripe not configured)")

    if parent.stripe_session_id and parent.payment_status in {PaymentStatus.pending.value, PaymentStatus.unpaid.value}:
        # Reuse existing session when possible.
        try:
            import stripe

            stripe.api_key = stripe_secret_key()
            sess = stripe.checkout.Session.retrieve(parent.stripe_session_id)
            url = getattr(sess, "url", None)
            if url:
                return {"ok": True, "mode": "stripe", "checkout_url": url, "order_id": parent.id, "parent_order_id": parent.id, "session_id": sess.id, "payment_status": parent.payment_status}
        except Exception:
            # fall through to create a fresh session
            pass

    try:
        import stripe

        stripe.api_key = stripe_secret_key()
        line_items = []
        for sub in subs:
            for oi in s.exec(select(OrderItem).where(OrderItem.order_id == sub.id)).all():
                line_items.append(
                    {
                        "price_data": {
                            "currency": (parent.currency or "usd").lower(),
                            "unit_amount": int(oi.unit_price_cents),
                            "product_data": {"name": oi.product_name or oi.product_id},
                        },
                        "quantity": int(oi.quantity),
                    }
                )
        if not line_items:
            raise HTTPException(status_code=400, detail="Order has no line items")

        success_url = frontend_origin() + f"/checkout/{parent.id}?paid=1&session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = frontend_origin() + f"/checkout/{parent.id}?cancel=1"
        sess = stripe.checkout.Session.create(
            mode="payment",
            line_items=line_items,
            success_url=success_url,
            cancel_url=cancel_url,
            client_reference_id=parent.id,
            metadata={"parent_order_id": parent.id, "user_id": user_id},
            payment_intent_data={"metadata": {"parent_order_id": parent.id, "user_id": user_id}},
        )
        parent.stripe_session_id = sess.id
        parent.payment_status = PaymentStatus.pending.value
        s.add(parent)
        for sub in subs:
            sub.stripe_session_id = sess.id
            sub.payment_status = PaymentStatus.pending.value
            s.add(sub)
        record_event(s, parent_order_id=parent.id, actor_user_id=user_id, event_type="payment.session_created", note="Stripe Checkout session created")
        s.commit()
        s.refresh(parent)
        return {
            "ok": True,
            "mode": "stripe",
            "checkout_url": sess.url,
            "order_id": parent.id,
            "parent_order_id": parent.id,
            "session_id": sess.id,
            "payment_status": parent.payment_status,
        }
    except HTTPException:
        raise
    except Exception as e:
        record_event(s, parent_order_id=parent.id, actor_user_id=user_id, event_type="payment.session_failed", note=f"Stripe session error: {e}")
        s.commit()
        raise HTTPException(status_code=502, detail=f"Payment session could not be created: {e}")


def get_stripe_checkout_session(session_id: str) -> dict:
    if not stripe_configured():
        raise HTTPException(status_code=503, detail="Stripe is not configured")
    try:
        import stripe

        stripe.api_key = stripe_secret_key()
        sess = stripe.checkout.Session.retrieve(session_id)
        return {
            "id": sess.id,
            "payment_status": getattr(sess, "payment_status", None),
            "status": getattr(sess, "status", None),
            "amount_total": getattr(sess, "amount_total", None),
            "currency": getattr(sess, "currency", None),
            "payment_intent": getattr(sess, "payment_intent", None),
            "client_reference_id": getattr(sess, "client_reference_id", None),
            "metadata": dict(getattr(sess, "metadata", None) or {}),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Stripe session lookup failed: {e}")


def reconcile_parent_from_stripe_session(s: Session, *, parent: OrderParent, user_id: str, session_id: str) -> OrderParent:
    if parent.user_id != user_id:
        raise HTTPException(status_code=404, detail="Order not found")
    if parent.stripe_session_id and parent.stripe_session_id != session_id:
        raise HTTPException(status_code=400, detail="Stripe session does not match order")
    data = get_stripe_checkout_session(session_id)
    if data.get("client_reference_id") and data["client_reference_id"] != parent.id:
        raise HTTPException(status_code=400, detail="Stripe session does not belong to this order")
    metadata_parent = (data.get("metadata") or {}).get("parent_order_id")
    if metadata_parent and metadata_parent != parent.id:
        raise HTTPException(status_code=400, detail="Stripe session metadata does not match order")

    payment_status = data.get("payment_status")
    amount_total = data.get("amount_total")
    currency = data.get("currency")
    payment_intent = data.get("payment_intent")
    if isinstance(payment_intent, dict):
        payment_intent = payment_intent.get("id")

    if payment_status in {"paid", "no_payment_required"}:
        mark_parent_paid(
            s,
            parent=parent,
            stripe_session_id=session_id,
            stripe_payment_intent_id=payment_intent if isinstance(payment_intent, str) else None,
            actor_user_id=user_id,
            note="Stripe checkout session confirmed by API lookup",
            expected_amount_cents=amount_total if isinstance(amount_total, int) else None,
            expected_currency=currency if isinstance(currency, str) else None,
        )
    elif payment_status == "unpaid":
        # keep pending/unpaid state; no state downgrade
        record_event(s, parent_order_id=parent.id, actor_user_id=user_id, event_type="payment.pending", note=f"Stripe checkout session status={data.get('status')} payment_status=unpaid")
    s.commit()
    s.refresh(parent)
    return parent
