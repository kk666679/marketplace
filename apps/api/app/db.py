import os
from pathlib import Path
from datetime import datetime

from sqlmodel import SQLModel, create_engine

_default_sqlite = f"sqlite:///{(Path(__file__).resolve().parent.parent / 'marketplace.db')}"
_url = os.environ.get("DATABASE_URL", _default_sqlite)
if _url.startswith("postgres") and "sslmode" not in _url:
    _url += ("&" if "?" in _url else "?") + "sslmode=require"
# Resolve relative sqlite paths (e.g. sqlite:///marketplace.db) against the API dir.
if _url.startswith("sqlite:///") and not _url.startswith("sqlite:////") and _url != "sqlite://":
    sqlite_path = _url.removeprefix("sqlite:///")
    if sqlite_path != ":memory:":
        p = Path(sqlite_path)
        if not p.is_absolute():
            p = (Path(__file__).resolve().parent.parent / p).resolve()
            _url = f"sqlite:///{p}"

connect_args = {"check_same_thread": False} if _url.startswith("sqlite") else {}
engine = create_engine(_url, echo=False, pool_pre_ping=True, connect_args=connect_args)


def _sqlite_columns(conn, table: str) -> set[str]:
    rows = conn.exec_driver_sql(f"PRAGMA table_info('{table}')").fetchall()
    return {r[1] for r in rows}


def _sqlite_tables(conn) -> set[str]:
    return {
        r[0]
        for r in conn.exec_driver_sql(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
    }


def _ensure_sqlite_columns():
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as conn:
        tables = _sqlite_tables(conn)

        def has_table(name: str) -> bool:
            return name in tables

        def add_column(table: str, col: str, ddl: str) -> None:
            if not has_table(table):
                return
            cols = _sqlite_columns(conn, table)
            if col not in cols:
                conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {ddl}")

        # Product
        add_column("product", "category", "category VARCHAR DEFAULT 'general'")
        add_column("product", "active", "active BOOLEAN DEFAULT 1")
        add_column("product", "stripe_account_id", "stripe_account_id VARCHAR")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_product_category ON product(category)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_product_seller_id ON product(seller_id)")

        # Cart items (future-safe)
        add_column("cartitem", "variant_id", "variant_id INTEGER")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_cartitem_user_id ON cartitem(user_id)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_cartitem_product_id ON cartitem(product_id)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_cartitem_variant_id ON cartitem(variant_id)")

        # Order parent shipping snapshot (additive)
        add_column("orderparent", "shipping_name", "shipping_name VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_line1", "shipping_line1 VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_line2", "shipping_line2 VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_city", "shipping_city VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_state", "shipping_state VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_postal_code", "shipping_postal_code VARCHAR DEFAULT ''")
        add_column("orderparent", "shipping_country", "shipping_country VARCHAR DEFAULT 'US'")

        # Legacy order rows become seller suborders.
        add_column("order", "parent_order_id", "parent_order_id VARCHAR")
        add_column("order", "payment_status", "payment_status VARCHAR DEFAULT 'unpaid'")
        add_column("order", "subtotal_cents", "subtotal_cents INTEGER DEFAULT 0")
        add_column("order", "shipping_cents", "shipping_cents INTEGER DEFAULT 0")
        add_column("order", "tax_cents", "tax_cents INTEGER DEFAULT 0")
        add_column("order", "commission_cents", "commission_cents INTEGER DEFAULT 0")
        add_column("order", "seller_earnings_cents", "seller_earnings_cents INTEGER DEFAULT 0")
        add_column("order", "currency", "currency VARCHAR DEFAULT 'usd'")
        add_column("order", "created_at", "created_at TIMESTAMP")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_order_parent_order_id ON \"order\"(parent_order_id)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_order_user_id ON \"order\"(user_id)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_order_seller_id ON \"order\"(seller_id)")

        # Order items
        add_column("orderitem", "product_name", "product_name VARCHAR DEFAULT ''")
        add_column("orderitem", "line_total_cents", "line_total_cents INTEGER DEFAULT 0")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_orderitem_order_id ON orderitem(order_id)")
        conn.exec_driver_sql("CREATE INDEX IF NOT EXISTS ix_orderitem_product_id ON orderitem(product_id)")

        # Payout reconciliation / Stripe Connect
        add_column("payout", "stripe_transfer_id", "stripe_transfer_id VARCHAR")
        add_column("payout", "stripe_destination_account", "stripe_destination_account VARCHAR")
        add_column("payout", "failure_reason", "failure_reason VARCHAR DEFAULT ''")

        # Refresh table list after create_all may have added tables.
        tables = _sqlite_tables(conn)

        # Backfill legacy order financial fields.
        if has_table("order"):
            cols = _sqlite_columns(conn, "order")
            if "subtotal_cents" in cols:
                conn.exec_driver_sql(
                    'UPDATE "order" SET subtotal_cents = COALESCE(total_cents, 0) '
                    "WHERE subtotal_cents IS NULL OR subtotal_cents = 0"
                )
            if "seller_earnings_cents" in cols:
                conn.exec_driver_sql(
                    'UPDATE "order" SET seller_earnings_cents = COALESCE(total_cents, 0) - COALESCE(commission_cents, 0) '
                    "WHERE seller_earnings_cents IS NULL OR seller_earnings_cents = 0"
                )
            if "payment_status" in cols:
                conn.exec_driver_sql(
                    "UPDATE \"order\" SET payment_status = CASE "
                    "WHEN status = 'paid' THEN 'paid' "
                    "WHEN status = 'refunded' THEN 'refunded' "
                    "ELSE 'unpaid' END "
                    "WHERE payment_status IS NULL OR payment_status = ''"
                )
            if "currency" in cols:
                conn.exec_driver_sql("UPDATE \"order\" SET currency = 'usd' WHERE currency IS NULL OR currency = ''")
            if "created_at" in cols:
                now = datetime.utcnow().isoformat()
                conn.exec_driver_sql(
                    "UPDATE \"order\" SET created_at = ? WHERE created_at IS NULL OR created_at = ''",
                    (now,),
                )

        # Backfill order item line totals and names.
        if has_table("orderitem"):
            cols = _sqlite_columns(conn, "orderitem")
            if "line_total_cents" in cols:
                conn.exec_driver_sql(
                    "UPDATE orderitem SET line_total_cents = COALESCE(quantity,0) * COALESCE(unit_price_cents,0) "
                    "WHERE line_total_cents IS NULL OR line_total_cents = 0"
                )
            if has_table("product") and "product_name" in cols:
                conn.exec_driver_sql(
                    "UPDATE orderitem SET product_name = (SELECT p.name FROM product p WHERE p.id = orderitem.product_id) "
                    "WHERE (product_name IS NULL OR product_name = '') AND product_id IS NOT NULL"
                )

        # Create synthetic parent orders for legacy suborders missing parent_order_id.
        if has_table("order") and has_table("orderparent"):
            order_cols = _sqlite_columns(conn, "order")
            if "parent_order_id" in order_cols:
                legacy_rows = conn.exec_driver_sql(
                    'SELECT id, user_id, status, payment_status, total_cents, currency, stripe_session_id, created_at '
                    'FROM "order" WHERE parent_order_id IS NULL OR parent_order_id = ""'
                ).fetchall()
                for row in legacy_rows:
                    order_id, user_id, status, payment_status, total_cents, currency, stripe_session_id, created_at = row
                    parent_id = f"par_legacy_{order_id}"
                    exists = conn.exec_driver_sql(
                        "SELECT id FROM orderparent WHERE id = ?", (parent_id,)
                    ).fetchone()
                    if not exists:
                        conn.exec_driver_sql(
                            """
                            INSERT INTO orderparent (
                                id, user_id, status, payment_status, subtotal_cents, shipping_cents, tax_cents,
                                total_cents, currency, stripe_session_id, stripe_payment_intent_id, created_at
                            ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, ?, NULL, ?)
                            """,
                            (
                                parent_id,
                                user_id,
                                status or "pending",
                                payment_status or ("paid" if status == "paid" else "unpaid"),
                                int(total_cents or 0),
                                int(total_cents or 0),
                                currency or "usd",
                                stripe_session_id,
                                created_at or datetime.utcnow().isoformat(),
                            ),
                        )
                    conn.exec_driver_sql(
                        'UPDATE "order" SET parent_order_id = ? WHERE id = ?',
                        (parent_id, order_id),
                    )

                    # Backfill ledger event for migrated legacy orders.
                    if has_table("orderevent"):
                        evt_exists = conn.exec_driver_sql(
                            "SELECT id FROM orderevent WHERE order_id = ? AND event_type = ?",
                            (order_id, "legacy_migrated"),
                        ).fetchone()
                        if not evt_exists:
                            conn.exec_driver_sql(
                                """
                                INSERT INTO orderevent (order_id, parent_order_id, actor_user_id, event_type, note, created_at)
                                VALUES (?, ?, ?, ?, ?, ?)
                                """,
                                (
                                    order_id,
                                    parent_id,
                                    user_id,
                                    "legacy_migrated",
                                    "Legacy order backfilled into parent/ledger model",
                                    datetime.utcnow().isoformat(),
                                ),
                            )

        # Backfill commission ledger rows for existing suborders.
        if has_table("order") and has_table("commissionledger"):
            rows = conn.exec_driver_sql(
                'SELECT id, parent_order_id, seller_id, total_cents, commission_cents, seller_earnings_cents '
                'FROM "order" WHERE parent_order_id IS NOT NULL AND parent_order_id != ""'
            ).fetchall()
            for row in rows:
                order_id, parent_order_id, seller_id, total_cents, commission_cents, seller_earnings_cents = row
                exists = conn.exec_driver_sql(
                    "SELECT id FROM commissionledger WHERE order_id = ?", (order_id,)
                ).fetchone()
                if exists:
                    continue
                gross = int(total_cents or 0)
                commission = int(commission_cents or 0)
                earnings = int(seller_earnings_cents or (gross - commission))
                conn.exec_driver_sql(
                    """
                    INSERT INTO commissionledger (
                        parent_order_id, order_id, seller_id, gross_cents, commission_cents, seller_earnings_cents, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        parent_order_id,
                        order_id,
                        seller_id or "seller_demo",
                        gross,
                        commission,
                        earnings,
                        "pending",
                        datetime.utcnow().isoformat(),
                    ),
                )


def init_db():
    # Import models so SQLModel metadata is complete before create_all.
    from . import models  # noqa: F401
    from . import seller  # noqa: F401

    SQLModel.metadata.create_all(engine)
    _ensure_sqlite_columns()


def migrate():
    """Explicit migration entrypoint (safe to run repeatedly)."""
    init_db()
