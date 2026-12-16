from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from sqlmodel import Field, SQLModel


class UserRole(str, Enum):
    buyer = "buyer"
    seller = "seller"
    admin = "admin"


class OrderStatus(str, Enum):
    pending = "pending"
    paid = "paid"
    shipped = "shipped"
    cancelled = "cancelled"
    refunded = "refunded"


class PaymentStatus(str, Enum):
    unpaid = "unpaid"
    pending = "pending"
    paid = "paid"
    failed = "failed"
    refunded = "refunded"


class Product(SQLModel, table=True):
    id: str = Field(primary_key=True)
    seller_id: str = Field(index=True, default="seller_demo")
    name: str
    description: str = ""
    price_cents: int
    stock: int = 0
    image_url: str = ""
    availability: str = "in_stock"
    category: str = Field(index=True, default="general")
    stripe_account_id: str | None = None
    active: bool = True


class ProductImage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: str = Field(index=True)
    url: str
    position: int = 0


class ProductVariant(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: str = Field(index=True)
    name: str
    sku: str = ""
    price_cents: int = 0
    stock: int = 0


class CartItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    product_id: str = Field(index=True)
    quantity: int = 1


class Address(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    name: str = ""
    line1: str = ""
    line2: str = ""
    city: str = ""
    state: str = ""
    postal_code: str = ""
    country: str = "US"
    is_default: bool = False


class OrderParent(SQLModel, table=True):
    """Customer-facing parent checkout/order."""
    id: str = Field(primary_key=True)
    user_id: str = Field(index=True)
    status: str = OrderStatus.pending.value
    payment_status: str = PaymentStatus.unpaid.value
    subtotal_cents: int = 0
    shipping_cents: int = 0
    tax_cents: int = 0
    total_cents: int = 0
    currency: str = "usd"
    shipping_name: str = ""
    shipping_line1: str = ""
    shipping_line2: str = ""
    shipping_city: str = ""
    shipping_state: str = ""
    shipping_postal_code: str = ""
    shipping_country: str = "US"
    stripe_session_id: str | None = None
    stripe_payment_intent_id: str | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Order(SQLModel, table=True):
    """Seller suborder (legacy table name kept for compatibility)."""
    id: str = Field(primary_key=True)
    parent_order_id: str | None = Field(default=None, index=True)
    user_id: str = Field(index=True)
    seller_id: str = Field(index=True, default="seller_demo")
    status: str = OrderStatus.pending.value
    payment_status: str = PaymentStatus.unpaid.value
    subtotal_cents: int = 0
    shipping_cents: int = 0
    tax_cents: int = 0
    total_cents: int = 0
    commission_cents: int = 0
    seller_earnings_cents: int = 0
    currency: str = "usd"
    stripe_session_id: str | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class OrderItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    order_id: str = Field(index=True)
    product_id: str = Field(index=True)
    product_name: str = ""
    quantity: int
    unit_price_cents: int
    line_total_cents: int = 0


class OrderEvent(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    order_id: str | None = Field(default=None, index=True)
    parent_order_id: str | None = Field(default=None, index=True)
    actor_user_id: str | None = Field(default=None, index=True)
    event_type: str
    note: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CommissionLedger(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    parent_order_id: str = Field(index=True)
    order_id: str = Field(index=True)
    seller_id: str = Field(index=True)
    gross_cents: int = 0
    commission_cents: int = 0
    seller_earnings_cents: int = 0
    status: str = "pending"  # pending | settled | reversed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Payout(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    seller_id: str = Field(index=True)
    amount_cents: int = 0
    currency: str = "usd"
    status: str = "pending"  # pending | paid | failed
    reference: str = ""
    stripe_transfer_id: str | None = None
    stripe_destination_account: str | None = None
    failure_reason: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Refund(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    parent_order_id: str = Field(index=True)
    order_id: str | None = Field(default=None, index=True)
    amount_cents: int = 0
    reason: str = ""
    status: str = "requested"  # requested | approved | rejected | processed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Review(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    product_id: str = Field(index=True)
    user_id: str = Field(index=True)
    rating: int = 5
    body: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WishlistItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    product_id: str = Field(index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Notification(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    kind: str = "info"
    title: str = ""
    body: str = ""
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StripeEvent(SQLModel, table=True):
    """Idempotency / audit for Stripe webhooks."""
    id: str = Field(primary_key=True)  # Stripe event id
    event_type: str
    processed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    payload_hash: str = ""


class User(SQLModel, table=True):
    id: str = Field(primary_key=True)
    email: str = Field(index=True, unique=True)
    hashed_password: str = ""
    role: str = "buyer"  # buyer | seller | admin


class MagicLinkToken(SQLModel, table=True):
    token_hash: str = Field(primary_key=True)
    email: str = Field(index=True)
    role: str = "buyer"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    expires_at: datetime
    consumed_at: datetime | None = None
