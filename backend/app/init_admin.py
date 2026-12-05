"""
Secure State Admin Initial Account Setup CLI and Seeding Tool.

Usage:
    # Interactive mode (prompts for email & password):
    python -m app.init_admin

    # Command-line mode:
    python -m app.init_admin --email your.gmail@gmail.com --password YourPassword123! --name "State Drugs Controller"

    # Reset/Force override (developer only):
    python -m app.init_admin --email your.gmail@gmail.com --password YourPassword123! --force
"""

import argparse
import getpass
import os
import re
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from sqlalchemy import select
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import User
from app.core.security import hash_password
from app.services.audit_service import log_action


def validate_password_complexity(password: str) -> None:
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain at least one uppercase letter (A-Z).")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain at least one lowercase letter (a-z).")
    if not re.search(r"\d", password):
        raise ValueError("Password must contain at least one digit (0-9).")
    if not re.search(r"[^A-Za-z0-9]", password):
        raise ValueError("Password must contain at least one special character (!@#$%^&*...).")


def validate_email_format(email: str) -> None:
    pattern = r"^[\w\.\+\-]+@[\w\-]+\.[a-zA-Z]{2,}$"
    if not re.match(pattern, email.strip()):
        raise ValueError(f"Invalid email format: '{email}'.")


def setup_state_admin(email: str, password: str, full_name: str = "State Drugs Controller", phone: str | None = None, force: bool = False):
    clean_email = email.lower().strip()
    validate_email_format(clean_email)
    validate_password_complexity(password)

    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        # Check if an existing State Admin is already configured
        existing_admin = db.scalar(
            select(User).where(User.role.in_(("STATE_ADMIN", "state_admin")))
        )

        if existing_admin and not force:
            print("\n" + "=" * 64)
            print("[SECURITY NOTICE] Initial State Admin Account Already Provisioned")
            print("=" * 64)
            print(f"An existing State Admin account is already active: {existing_admin.email}")
            print("Administrative setup is locked after initial provisioning.")
            print("If you are the developer and need to overwrite this account,")
            print("run with the --force flag:")
            print(f"  python -m app.init_admin --email {clean_email} --force")
            print("=" * 64 + "\n")
            return existing_admin

        # Check if a user with this email already exists
        target_user = db.scalar(select(User).where(User.email == clean_email))
        pwd_hash = hash_password(password)

        if target_user:
            target_user.full_name = full_name.strip()
            target_user.password_hash = pwd_hash
            target_user.role = "STATE_ADMIN"
            target_user.is_active = True
            if phone:
                target_user.phone = phone.strip()
            action_desc = "Account upgraded & password updated to STATE_ADMIN"
        else:
            target_user = User(
                full_name=full_name.strip(),
                email=clean_email,
                phone=phone.strip() if phone else None,
                password_hash=pwd_hash,
                role="STATE_ADMIN",
                is_active=True,
            )
            db.add(target_user)
            action_desc = "New STATE_ADMIN account created"

        db.commit()
        db.refresh(target_user)
        log_action(db, target_user.id, "init_state_admin_cli", "user", target_user.id)

        print("\n" + "=" * 64)
        print("[SUCCESS] STATE ADMIN ACCOUNT CONFIGURED SUCCESSFULLY")
        print("=" * 64)
        print(f"Full Name : {target_user.full_name}")
        print(f"Email     : {target_user.email}")
        print(f"Role      : {target_user.role}")
        print(f"Status    : Active (Bcrypt Secured)")
        print(f"Action    : {action_desc}")
        print("-" * 64)
        print("You can now log in immediately through the PharmaPulse Admin Login:")
        print("  URL     : http://localhost:5173/login?panel=admin")
        print("  Email   : " + target_user.email)
        print("=" * 64 + "\n")
        return target_user


def main():
    parser = argparse.ArgumentParser(description="PharmaPulse State Admin Account Setup")
    parser.add_argument("--email", help="State Admin Gmail / email address")
    parser.add_argument("--password", help="State Admin password (min 8 chars, mixed case, number, special)")
    parser.add_argument("--name", default="State Drugs Controller", help="Full name for the State Admin")
    parser.add_argument("--phone", default=None, help="Contact phone number (optional)")
    parser.add_argument("--force", action="store_true", help="Force update if an admin already exists")
    args = parser.parse_args()

    email = args.email or os.getenv("STATE_ADMIN_EMAIL")
    password = args.password or os.getenv("STATE_ADMIN_PASSWORD")
    name = args.name
    phone = args.phone
    force = args.force

    if not email:
        print("\n" + "=" * 64)
        print("   PharmaPulse - Initial State Admin Account Setup")
        print("=" * 64)
        print("Configure your State Admin credentials for platform governance.\n")
        try:
            email = input("Enter your State Admin Gmail address: ").strip()
            if not email:
                print("Email cannot be empty.")
                sys.exit(1)

            input_name = input("Enter Full Name [State Drugs Controller]: ").strip()
            if input_name:
                name = input_name

            input_phone = input("Enter Phone Number (optional): ").strip()
            if input_phone:
                phone = input_phone

            print("\n(Note: For security, characters are hidden while typing your password.")
            print(" Just type your password carefully and press Enter.)")
            try:
                password = getpass.getpass("Enter Secure Password: ").strip()
            except Exception:
                # Fallback if getpass is not supported in the current terminal environment
                password = input("Enter Secure Password: ").strip()

            if not password:
                print("Password cannot be empty.")
                sys.exit(1)

            try:
                confirm_password = getpass.getpass("Confirm Secure Password: ").strip()
            except Exception:
                confirm_password = input("Confirm Secure Password: ").strip()

            if password != confirm_password:
                print("Passwords do not match!")
                sys.exit(1)
        except (KeyboardInterrupt, EOFError):
            print("\nSetup cancelled.")
            sys.exit(0)

    try:
        setup_state_admin(email, password, full_name=name, phone=phone, force=force)
    except Exception as e:
        print(f"\n[ERROR] Failed to setup State Admin: {e}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
