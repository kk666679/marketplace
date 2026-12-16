from sqlmodel import Session, select

from .db import engine, init_db
from .models import Product
from .seller import Seller


def run():
    init_db()
    with Session(engine) as s:
        if s.get(Product, "p1"):
            # backfill categories for existing demo rows
            updates = {
                "p1": ("audio", "Premium wireless headphones with crisp sound and all-day comfort."),
                "p2": ("peripherals", "Tactile mechanical keyboard built for fast, accurate typing."),
                "p3": ("accessories", "Compact USB-C hub with HDMI, USB-A, and passthrough charging."),
                "p4": ("audio", "Noise-cancelling earbuds with a secure fit and clear calls."),
            }
            for pid, (cat, desc) in updates.items():
                p = s.get(Product, pid)
                if p and (getattr(p, "category", "general") == "general" or not p.description):
                    p.category = cat
                    p.description = desc
                    s.add(p)
            if not s.exec(select(Seller).where(Seller.user_id == "seller_demo")).first():
                s.add(
                    Seller(
                        id="seller_demo",
                        user_id="seller_demo",
                        display_name="Demo Seller",
                        onboarding_status="complete",
                        charges_enabled=False,
                        payouts_enabled=False,
                    )
                )
            s.commit()
            return
        s.add_all([
            Product(id="p1", seller_id="seller_demo", name="Wireless Headphones", description="Premium wireless headphones with crisp sound and all-day comfort.", category="audio", price_cents=7999, stock=12, image_url="https://picsum.photos/seed/p1/400"),
            Product(id="p2", seller_id="seller_demo", name="Mechanical Keyboard", description="Tactile mechanical keyboard built for fast, accurate typing.", category="peripherals", price_cents=12999, stock=5, image_url="https://picsum.photos/seed/p2/400"),
            Product(id="p3", seller_id="seller_demo", name="USB-C Hub", description="Compact USB-C hub with HDMI, USB-A, and passthrough charging.", category="accessories", price_cents=4999, stock=30, image_url="https://picsum.photos/seed/p3/400"),
            Product(id="p4", seller_id="seller_demo", name="Noise-Cancelling Earbuds", description="Noise-cancelling earbuds with a secure fit and clear calls.", category="audio", price_cents=9499, stock=8, image_url="https://picsum.photos/seed/p4/400"),
        ])
        s.add(
            Seller(
                id="seller_demo",
                user_id="seller_demo",
                display_name="Demo Seller",
                onboarding_status="complete",
                charges_enabled=False,
                payouts_enabled=False,
            )
        )
        s.commit()


if __name__ == "__main__":
    run()
