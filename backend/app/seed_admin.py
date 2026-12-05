"""Create the first admin account from ADMIN_EMAIL / ADMIN_PASSWORD in .env.
Run:  python -m app.seed_admin
"""
from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import User


def main():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == settings.ADMIN_EMAIL.lower())):
            print("Admin already exists.")
            return
        db.add(User(full_name="System Admin", email=settings.ADMIN_EMAIL.lower(),
                    password_hash=hash_password(settings.ADMIN_PASSWORD), role="admin"))
        db.commit()
        print(f"Admin created: {settings.ADMIN_EMAIL}")


if __name__ == "__main__":
    main()
