from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from .db import engine
from .deps import get_current_user_obj
from .models import Notification, Order, OrderItem, Product, ProductImage, ProductVariant, User

router = APIRouter(tags=["catalog"])


class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    price_cents: int = Field(ge=0)
    stock: int = Field(ge=0)
    image_url: str = Field(default="", max_length=1000)
    category: str = Field(default="general", max_length=120)
    active: bool = True


class ProductPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    price_cents: int | None = Field(default=None, ge=0)
    stock: int | None = Field(default=None, ge=0)
    image_url: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, max_length=120)
    active: bool | None = None


class ImageIn(BaseModel):
    url: str = Field(min_length=1, max_length=1000)
    position: int = Field(default=0, ge=0)


class VariantIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    sku: str = Field(default="", max_length=120)
    price_cents: int = Field(ge=0)
    stock: int = Field(ge=0)


def _ensure_seller_or_admin(user: User) -> None:
    if user.role not in {"seller", "admin"}:
        raise HTTPException(status_code=403, detail="forbidden")


def _product_dict(p: Product) -> dict:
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


def _owned_product(s: Session, product_id: str, user: User) -> Product:
    p = s.get(Product, product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    if user.role != "admin" and p.seller_id != user.id:
        raise HTTPException(status_code=403, detail="forbidden")
    return p


@router.post("/seller/products")
def create_product(body: ProductIn, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        pid = f"p_{__import__('uuid').uuid4().hex[:12]}"
        p = Product(
            id=pid,
            seller_id=user.id,
            name=body.name.strip(),
            description=body.description.strip(),
            price_cents=body.price_cents,
            stock=body.stock,
            image_url=body.image_url.strip(),
            availability="in_stock" if body.stock > 0 else "out_of_stock",
            category=body.category.strip() or "general",
            active=body.active,
        )
        s.add(p)
        s.commit()
        s.refresh(p)
        return {"ok": True, "product": _product_dict(p)}


@router.patch("/seller/products/{product_id}")
def update_product(product_id: str, body: ProductPatch, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        p = _owned_product(s, product_id, user)
        data = body.model_dump(exclude_unset=True)
        for k, v in data.items():
            if isinstance(v, str):
                v = v.strip()
            setattr(p, k, v)
        if p.stock < 0:
            raise HTTPException(status_code=400, detail="Invalid stock")
        p.availability = "in_stock" if p.stock > 0 else "out_of_stock"
        s.add(p)
        s.commit()
        s.refresh(p)
        return {"ok": True, "product": _product_dict(p)}


@router.post("/seller/products/{product_id}/images")
def add_product_image(product_id: str, body: ImageIn, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        _owned_product(s, product_id, user)
        img = ProductImage(product_id=product_id, url=body.url.strip(), position=body.position)
        s.add(img)
        # also set primary image if missing
        p = s.get(Product, product_id)
        if p and not p.image_url:
            p.image_url = body.url.strip()
            s.add(p)
        s.commit()
        s.refresh(img)
        return {"ok": True, "image": {"id": img.id, "product_id": img.product_id, "url": img.url, "position": img.position}}


@router.delete("/seller/products/{product_id}/images/{image_id}")
def delete_product_image(product_id: str, image_id: int, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        _owned_product(s, product_id, user)
        img = s.get(ProductImage, image_id)
        if not img or img.product_id != product_id:
            raise HTTPException(status_code=404, detail="Image not found")
        s.delete(img)
        s.commit()
        return {"ok": True}


@router.post("/seller/products/{product_id}/variants")
def add_product_variant(product_id: str, body: VariantIn, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        _owned_product(s, product_id, user)
        v = ProductVariant(
            product_id=product_id,
            name=body.name.strip(),
            sku=body.sku.strip(),
            price_cents=body.price_cents,
            stock=body.stock,
        )
        s.add(v)
        s.commit()
        s.refresh(v)
        return {"ok": True, "variant": {"id": v.id, "product_id": v.product_id, "name": v.name, "sku": v.sku, "price_cents": v.price_cents, "stock": v.stock}}


@router.patch("/seller/products/{product_id}/variants/{variant_id}")
def update_product_variant(product_id: str, variant_id: int, body: VariantIn, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        _owned_product(s, product_id, user)
        v = s.get(ProductVariant, variant_id)
        if not v or v.product_id != product_id:
            raise HTTPException(status_code=404, detail="Variant not found")
        v.name = body.name.strip()
        v.sku = body.sku.strip()
        v.price_cents = body.price_cents
        v.stock = body.stock
        s.add(v)
        s.commit()
        s.refresh(v)
        return {"ok": True, "variant": {"id": v.id, "product_id": v.product_id, "name": v.name, "sku": v.sku, "price_cents": v.price_cents, "stock": v.stock}}


@router.delete("/seller/products/{product_id}/variants/{variant_id}")
def delete_product_variant(product_id: str, variant_id: int, user: User = Depends(get_current_user_obj)):
    _ensure_seller_or_admin(user)
    with Session(engine) as s:
        _owned_product(s, product_id, user)
        v = s.get(ProductVariant, variant_id)
        if not v or v.product_id != product_id:
            raise HTTPException(status_code=404, detail="Variant not found")
        s.delete(v)
        s.commit()
        return {"ok": True}
