import os

from fastapi import HTTPException
from sqlmodel import Session, select

from .models import CartItem, Order, OrderItem, OrderParent, PaymentStatus, Product
from .orders_service import checkout_orders

TOOL_SCHEMAS = [
    {"type": "function", "function": {"name": "search_products", "description": "Search the marketplace. ALWAYS call before quoting a price or stock level.", "parameters": {"type": "object", "properties": {"query": {"type": "string"}, "max_price_cents": {"type": "integer"}, "category": {"type": "string"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "add_to_cart", "description": "Add a product to the authenticated user's cart.", "parameters": {"type": "object", "properties": {"product_id": {"type": "string"}, "quantity": {"type": "integer"}}, "required": ["product_id", "quantity"]}}},
    {"type": "function", "function": {"name": "remove_from_cart", "description": "Remove a product from the cart.", "parameters": {"type": "object", "properties": {"product_id": {"type": "string"}}, "required": ["product_id"]}}},
    {"type": "function", "function": {"name": "get_cart", "description": "Return current cart with totals.", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "create_order", "description": "Convert the current cart into a pending parent order and seller suborders. Confirms totals from DB.", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "create_checkout", "description": "Create a checkout/payment URL for a pending parent order or suborder.", "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}}},
    {"type": "function", "function": {"name": "get_order_status", "description": "Check the status of an order for the current user.", "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}}, "required": ["order_id"]}}},
]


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
    }


def search_products(session: Session, query: str = "", max_price_cents: int | None = None, category: str | None = None):
    stmt = select(Product)
    q = (query or "").strip()
    if q and q.lower() not in {"all", "*", "everything"}:
        like = f"%{q}%"
        stmt = stmt.where((Product.name.ilike(like)) | (Product.description.ilike(like)) | (Product.category.ilike(like)))
    if max_price_cents is not None:
        stmt = stmt.where(Product.price_cents <= max(0, max_price_cents))
    if category:
        stmt = stmt.where(Product.category == category)
    return [_product_dict(p) for p in session.exec(stmt.limit(10)).all()]


def add_to_cart(session: Session, user_id: str, product_id: str, quantity: int):
    if quantity < 1 or quantity > 99:
        return {"ok": False, "error": "Quantity must be between 1 and 99"}
    p = session.get(Product, product_id)
    if not p:
        return {"ok": False, "error": "Unknown product"}
    existing = session.exec(select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == product_id)).first()
    new_qty = quantity + (existing.quantity if existing else 0)
    if new_qty > p.stock:
        return {"ok": False, "error": "Insufficient stock"}
    if existing:
        existing.quantity = new_qty
        session.add(existing)
    else:
        session.add(CartItem(user_id=user_id, product_id=product_id, quantity=quantity))
    session.commit()
    return {"ok": True, "product_id": product_id, "quantity": new_qty, "name": p.name}


def remove_from_cart(session: Session, user_id: str, product_id: str):
    ci = session.exec(select(CartItem).where(CartItem.user_id == user_id, CartItem.product_id == product_id)).first()
    if not ci:
        return {"ok": False, "error": "not in cart"}
    session.delete(ci)
    session.commit()
    return {"ok": True, "removed": product_id}


def get_cart(session: Session, user_id: str):
    rows = session.exec(select(CartItem).where(CartItem.user_id == user_id)).all()
    items, total = [], 0
    for ci in rows:
        p = session.get(Product, ci.product_id)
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
                "seller_id": p.seller_id,
            }
        )
    return {"items": items, "total_cents": total}


def create_order(session: Session, user_id: str):
    try:
        parent, orders = checkout_orders(session, user_id)
    except HTTPException as e:
        detail = e.detail if isinstance(e.detail, str) else "Checkout failed"
        return {"ok": False, "error": detail}
    created = [{"order_id": o.id, "seller_id": o.seller_id, "total_cents": o.total_cents} for o in orders]
    return {
        "ok": True,
        "parent_order_id": parent.id,
        "orders": created,
        "order_id": created[0]["order_id"] if len(created) == 1 else parent.id,
        "total_cents": parent.total_cents,
        "message": "Created one order per seller." if len(created) > 1 else "Order created.",
    }


def create_checkout(session: Session, user_id: str, order_id: str):
    from .orders_service import create_payment_session

    parent = session.get(OrderParent, order_id)
    if not parent:
        order = session.get(Order, order_id)
        if order and order.parent_order_id:
            parent = session.get(OrderParent, order.parent_order_id)
        elif order and order.user_id == user_id:
            # legacy row without parent - surface it directly
            from .orders_service import get_order_for_user
            try:
                get_order_for_user(session, user_id, order_id)
            except Exception:
                return {"ok": False, "error": "order not found"}
            return {"ok": True, "mode": "demo", "checkout_url": f"/checkout/{order_id}", "order_id": order_id}
    if not parent:
        return {"ok": False, "error": "order not found"}
    try:
        return create_payment_session(session, parent=parent, user_id=user_id)
    except HTTPException as e:
        detail = e.detail if isinstance(e.detail, str) else "Checkout failed"
        return {"ok": False, "error": detail}
    except Exception as e:
        return {"ok": False, "error": f"stripe: {e}"}


def get_order_status(session: Session, user_id: str, order_id: str):
    parent = session.get(OrderParent, order_id)
    if parent:
        if parent.user_id != user_id:
            return {"ok": False, "error": "order not found"}
        subs = session.exec(select(Order).where(Order.parent_order_id == parent.id)).all()
        items = []
        for sub in subs:
            for oi in session.exec(select(OrderItem).where(OrderItem.order_id == sub.id)).all():
                items.append({"product_id": oi.product_id, "name": oi.product_name or oi.product_id, "quantity": oi.quantity, "unit_price_cents": oi.unit_price_cents, "seller_id": sub.seller_id})
        return {"ok": True, "order_id": parent.id, "status": parent.status, "payment_status": parent.payment_status, "total_cents": parent.total_cents, "suborders": [{"id": s.id, "seller_id": s.seller_id, "status": s.status, "total_cents": s.total_cents} for s in subs], "items": items}

    order = session.get(Order, order_id)
    if not order or order.user_id != user_id:
        return {"ok": False, "error": "order not found"}
    items = []
    for oi in session.exec(select(OrderItem).where(OrderItem.order_id == order.id)).all():
        items.append({"product_id": oi.product_id, "name": oi.product_name or oi.product_id, "quantity": oi.quantity, "unit_price_cents": oi.unit_price_cents})
    return {"ok": True, "order_id": order.parent_order_id or order.id, "status": order.status, "payment_status": order.payment_status, "total_cents": order.total_cents, "seller_id": order.seller_id, "items": items}
