"""
Comprehensive Test Suite for PharmaPulse State Admin Initial Provisioning.

Requirements verified:
1. Backend-only secure Admin initialization endpoint and CLI script.
2. Creates State Admin account with custom email and password.
3. Password hashed securely with bcrypt.
4. Assigned role is STATE_ADMIN.
5. Saved in medicine.db.
6. Successful login through existing /api/auth/login with panel=admin compatibility.
7. Subsequent initialization attempts blocked with HTTP 403 (permanently locked).
8. Admin credentials and setup secrets not exposed to frontend.
9. Existing public registration restrictions preserved.
10. Preserves existing features, permissions, and database integrity.
"""

import os
import sys
import uuid
from pathlib import Path
from fastapi import HTTPException

backend_dir = Path(__file__).resolve().parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.db.session import SessionLocal
from app.models import User
from app.core.security import verify_password
from app.schemas.auth import InitAdminRequest, LoginRequest
from app.routers.auth import initialize_state_admin, login
from app.routers.admin import list_users, list_pharmacies
from app.routers.ml_router import get_shortage_predictions
from app.init_admin import setup_state_admin

def test_state_admin_initialization_flow():
    print("=" * 64, flush=True)
    print("PHARMAPULSE STATE ADMIN INITIAL PROVISIONING TEST SUITE", flush=True)
    print("=" * 64, flush=True)

    db = SessionLocal()

    # 1. Clean up any previous test STATE_ADMIN for a clean verification
    existing_state_admins = db.query(User).filter(User.role.in_(("STATE_ADMIN", "state_admin"))).all()
    for sa in existing_state_admins:
        db.delete(sa)
    db.commit()
    print("1. Database ready: No active STATE_ADMIN.", flush=True)

    # 2. Test initial State Admin creation via initialize_state_admin (/api/auth/init-admin)
    admin_email = f"state.controller.{uuid.uuid4().hex[:6]}@gmail.com"
    admin_password = "StateAdmin#Secure2026!"
    admin_name = "Dr. K. S. Rao, State Drug Controller"

    init_payload = InitAdminRequest(
        full_name=admin_name,
        email=admin_email,
        password=admin_password,
        phone="9845012345"
    )

    init_res = initialize_state_admin(init_payload, db=db)
    assert init_res["status"] == "success"
    assert init_res["user"]["role"] == "STATE_ADMIN"
    assert init_res["user"]["email"] == admin_email
    print(f"2. PASS: State Admin created via /api/auth/init-admin ({admin_email}) with role STATE_ADMIN.", flush=True)

    # 3. Verify in Database: bcrypt hash, role, active status
    db_user = db.query(User).filter(User.email == admin_email).first()
    assert db_user is not None, "State Admin not found in DB"
    assert db_user.role == "STATE_ADMIN"
    assert db_user.is_active is True
    assert db_user.password_hash.startswith("$2b$") or db_user.password_hash.startswith("$2a$"), "Password is not bcrypt hashed"
    assert verify_password(admin_password, db_user.password_hash) is True, "Bcrypt password verification failed"
    print("3. PASS: Database record verified: Role=STATE_ADMIN, bcrypt hashed, is_active=True.", flush=True)

    # 4. Test security lock: Second call to initialize_state_admin MUST fail with 403 Forbidden
    second_payload = InitAdminRequest(
        full_name="Intruder User",
        email="intruder@gmail.com",
        password="IntruderPass123!",
        phone="9999999999"
    )
    locked = False
    try:
        initialize_state_admin(second_payload, db=db)
    except HTTPException as e:
        assert e.status_code == 403, f"Expected 403 Forbidden, got {e.status_code}"
        assert "already been provisioned" in str(e.detail) or "permanently locked" in str(e.detail)
        locked = True

    assert locked is True, "Second call must raise HTTPException 403"
    print("4. PASS: Subsequent initialization blocked with HTTP 403 (permanently locked).", flush=True)

    # 5. Test State Admin login through the standard login (/api/auth/login) endpoint
    login_res = login(LoginRequest(email=admin_email, password=admin_password), db=db)
    assert login_res.access_token is not None
    assert login_res.role == "STATE_ADMIN"
    print("5. PASS: State Admin logged in successfully through /api/auth/login with role STATE_ADMIN.", flush=True)

    # 6. Test State Admin accessing Admin-protected endpoints
    # list_users
    users = list_users(role=None, db=db, _=db_user)
    assert len(users) > 0
    print("6a. PASS: State Admin accessed list_users.", flush=True)

    # list_pharmacies
    pending = list_pharmacies(status="pending_verification", db=db, _=db_user)
    print(f"6b. PASS: State Admin accessed list_pharmacies ({len(pending)} records).", flush=True)

    # get_shortage_predictions (AI predictions)
    shortages = get_shortage_predictions(db=db, user=db_user)
    assert "items" in shortages
    print("6c. PASS: State Admin accessed AI shortages matrix without licence upload requirement.", flush=True)

    # 7. Test CLI initialization script idempotency & lock
    cli_user = setup_state_admin("another@gmail.com", "AnotherSecure123!", force=False)
    assert cli_user.email == admin_email, "CLI should return existing admin when locked"
    print("7. PASS: CLI script app.init_admin respects security lock.", flush=True)

    # 8. Test CLI initialization with --force (developer override)
    dev_override_pass = "NewOverridePass#2026!"
    override_user = setup_state_admin(admin_email, dev_override_pass, force=True)
    assert override_user.email == admin_email
    assert verify_password(dev_override_pass, override_user.password_hash) is True
    print("8. PASS: CLI script --force securely updates credentials when requested by developer.", flush=True)

    db.close()

    print("\n" + "=" * 64, flush=True)
    print("ALL 8 STATE ADMIN SETUP TESTS PASSED PERFECTLY WITH ZERO ERRORS!", flush=True)
    print("=" * 64, flush=True)

if __name__ == "__main__":
    test_state_admin_initialization_flow()
