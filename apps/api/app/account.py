from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from .db import engine
from .deps import get_current_user, get_current_user_obj
from .models import Address, Notification, Product, Review, User, WishlistItem

router = APIRouter(tags=["account"])


class AddressIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    line1: str = Field(min_length=1, max_length=200)
    line2: str = Field(default="", max_length=200)
    city: str = Field(min_length=1, max_length=120)
    state: str = Field(default="", max_length=120)
    postal_code: str = Field(min_length=1, max_length=40)
    country: str = Field(default="US", min_length=2, max_length=2)
    is_default: bool = False


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    body: str = Field(default="", max_length=2000)


def _address_dict(a: Address) -> dict:
    return {
        "id": a.id,
        "name": a.name,
        "line1": a.line1,
        "line2": a.line2,
        "city": a.city,
        "state": a.state,
        "postal_code": a.postal_code,
        "country": a.country,
        "is_default": a.is_default,
    }


@router.get("/me/addresses")
def list_addresses(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        rows = s.exec(select(Address).where(Address.user_id == user_id).order_by(Address.is_default.desc(), Address.id.desc())).all()
        return {"addresses": [_address_dict(a) for a in rows]}


@router.post("/me/addresses")
def create_address(body: AddressIn, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        if body.is_default:
            for a in s.exec(select(Address).where(Address.user_id == user_id, Address.is_default == True)).all():  # noqa: E712
                a.is_default = False
                s.add(a)
        addr = Address(user_id=user_id, **body.model_dump())
        s.add(addr)
        s.commit()
        s.refresh(addr)
        return {"ok": True, "address": _address_dict(addr)}


@router.put("/me/addresses/{address_id}")
def update_address(address_id: int, body: AddressIn, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        addr = s.get(Address, address_id)
        if not addr or addr.user_id != user_id:
            raise HTTPException(status_code=404, detail="Address not found")
        if body.is_default:
            for a in s.exec(select(Address).where(Address.user_id == user_id, Address.is_default == True)).all():  # noqa: E712
                a.is_default = False
                s.add(a)
        for k, v in body.model_dump().items():
            setattr(addr, k, v)
        s.add(addr)
        s.commit()
        s.refresh(addr)
        return {"ok": True, "address": _address_dict(addr)}


@router.delete("/me/addresses/{address_id}")
def delete_address(address_id: int, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        addr = s.get(Address, address_id)
        if not addr or addr.user_id != user_id:
            raise HTTPException(status_code=404, detail="Address not found")
        s.delete(addr)
        s.commit()
        return {"ok": True}


@router.get("/me/wishlist")
def list_wishlist(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        rows = s.exec(select(WishlistItem).where(WishlistItem.user_id == user_id).order_by(WishlistItem.id.desc())).all()
        items = []
        for w in rows:
            p = s.get(Product, w.product_id)
            if not p:
                continue
            items.append({
                "id": w.id,
                "product_id": p.id,
                "name": p.name,
                "price_cents": p.price_cents,
                "image_url": p.image_url,
                "stock": p.stock,
                "category": p.category,
            })
        return {"items": items}


@router.post("/me/wishlist/{product_id}")
def add_wishlist(product_id: str, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        p = s.get(Product, product_id)
        if not p or not p.active:
            raise HTTPException(status_code=404, detail="Product not found")
        existing = s.exec(select(WishlistItem).where(WishlistItem.user_id == user_id, WishlistItem.product_id == product_id)).first()
        if existing:
            return {"ok": True, "item_id": existing.id}
        item = WishlistItem(user_id=user_id, product_id=product_id)
        s.add(item)
        s.commit()
        s.refresh(item)
        return {"ok": True, "item_id": item.id}


@router.delete("/me/wishlist/{product_id}")
def remove_wishlist(product_id: str, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        item = s.exec(select(WishlistItem).where(WishlistItem.user_id == user_id, WishlistItem.product_id == product_id)).first()
        if not item:
            raise HTTPException(status_code=404, detail="Wishlist item not found")
        s.delete(item)
        s.commit()
        return {"ok": True}


@router.get("/me/notifications")
def list_notifications(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        rows = s.exec(select(Notification).where(Notification.user_id == user_id).order_by(Notification.id.desc()).limit(100)).all()
        return {
            "notifications": [
                {"id": n.id, "kind": n.kind, "title": n.title, "body": n.body, "read": n.read, "created_at": n.created_at.isoformat() if n.created_at else None}
                for n in rows
            ]
        }


@router.post("/me/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        n = s.get(Notification, notification_id)
        if not n or n.user_id != user_id:
            raise HTTPException(status_code=404, detail="Notification not found")
        n.read = True
        s.add(n)
        s.commit()
        return {"ok": True}


@router.post("/me/notifications/read-all")
def mark_all_notifications_read(user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        rows = s.exec(select(Notification).where(Notification.user_id == user_id, Notification.read == False)).all()  # noqa: E712
        for n in rows:
            n.read = True
            s.add(n)
        s.commit()
        return {"ok": True, "count": len(rows)}


@router.get("/products/{product_id}/reviews")
def list_reviews(product_id: str):
    with Session(engine) as s:
        product = s.get(Product, product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
        rows = s.exec(select(Review).where(Review.product_id == product_id).order_by(Review.id.desc()).limit(100)).all()
        reviews = []
        for r in rows:
            user = s.get(User, r.user_id)
            reviews.append({
                "id": r.id,
                "rating": r.rating,
                "body": r.body,
                "created_at": r.created_at.isoformat() if r.created_at else None,
                "user_id": r.user_id,
                "author": (user.email.split("@")[0] if user and user.email else "buyer"),
            })
        avg = (sum(r.rating for r in rows) / len(rows)) if rows else 0
        return {"reviews": reviews, "average_rating": round(avg, 2), "count": len(rows)}


@router.post("/products/{product_id}/reviews")
def create_review(product_id: str, body: ReviewIn, user_id: str = Depends(get_current_user)):
    with Session(engine) as s:
        product = s.get(Product, product_id)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")
        existing = s.exec(select(Review).where(Review.product_id == product_id, Review.user_id == user_id)).first()
        if existing:
            existing.rating = body.rating
            existing.body = body.body.strip()
            s.add(existing)
            s.commit()
            s.refresh(existing)
            return {"ok": True, "review_id": existing.id, "updated": True}
        review = Review(product_id=product_id, user_id=user_id, rating=body.rating, body=body.body.strip())
        s.add(review)
        s.commit()
        s.refresh(review)
        return {"ok": True, "review_id": review.id, "updated": False}


@router.delete("/products/{product_id}/reviews/{review_id}")
def delete_review(product_id: str, review_id: int, user: User = Depends(get_current_user_obj)):
    with Session(engine) as s:
        review = s.get(Review, review_id)
        if not review or review.product_id != product_id:
            raise HTTPException(status_code=404, detail="Review not found")
        if review.user_id != user.id and user.role != "admin":
            raise HTTPException(status_code=403, detail="forbidden")
        s.delete(review)
        s.commit()
        return {"ok": True}
