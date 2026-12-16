import sys

from sqlmodel import Session, select

from .db import init_db, engine
from .models import User


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: python -m app.promote_admin <email>")
        return 2
    email = sys.argv[1].strip().lower()
    init_db()
    with Session(engine) as s:
        user = s.exec(select(User).where(User.email == email)).first()
        if not user:
            print(f"user not found: {email}")
            return 1
        user.role = "admin"
        s.add(user)
        s.commit()
        print(f"promoted to admin: {email}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
