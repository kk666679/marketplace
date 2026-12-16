from sqlmodel import SQLModel, Field


class Seller(SQLModel, table=True):
    id: str = Field(primary_key=True)
    user_id: str = Field(index=True, unique=True)
    display_name: str = ""
    stripe_account_id: str | None = None
    onboarding_status: str = "not_started"  # not_started | pending | complete | restricted
    charges_enabled: bool = False
    payouts_enabled: bool = False
