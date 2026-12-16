from fastapi import APIRouter
from fastapi.responses import PlainTextResponse, JSONResponse
from sqlmodel import Session, select
from .models import Product
from .db import engine
from .config import frontend_origin

router = APIRouter(tags=["acp"])

COLS = ["id", "title", "description", "link", "image_link", "availability", "price", "brand", "gtin"]


@router.get("/acp/feed.tsv", response_class=PlainTextResponse)
def feed_tsv():
    base = frontend_origin()
    lines = ["\t".join(COLS)]
    with Session(engine) as s:
        for p in s.exec(select(Product)).all():
            lines.append("\t".join([
                p.id, p.name, p.description,
                f"{base}/products/{p.id}",
                p.image_url or "",
                p.availability,
                f"{p.price_cents / 100:.2f} USD",
                "Generic", "",
            ]))
    return "\n".join(lines) + "\n"


@router.get("/.well-known/acp.json")
def manifest():
    base = frontend_origin()
    return JSONResponse({
        "protocol": "acp",
        "version": "1.0",
        "merchant": {"name": "AI Marketplace", "url": base},
        "discovery": {"product_feed": f"{base}/acp/feed.tsv"},
        "endpoints": {
            "product": f"{base}/products/{{id}}",
            "checkout": f"{base}/checkout/{{order_id}}",
        },
        "capabilities": ["browse", "cart", "checkout"],
    })
