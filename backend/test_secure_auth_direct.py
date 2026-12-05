import os
import sys

# 1. Automatically re-execute with local venv python if invoked with system python
backend_dir = os.path.dirname(os.path.abspath(__file__))
venv_python = os.path.join(backend_dir, "venv312", "Scripts", "python.exe")
if os.path.exists(venv_python) and os.path.abspath(sys.executable).lower() != os.path.abspath(venv_python).lower():
    import subprocess
    sys.exit(subprocess.call([venv_python] + sys.argv))

# 2. Ensure backend directory is in sys.path for app.* module imports
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import time
from unittest.mock import patch
from fastapi import HTTPException

from app.db.session import SessionLocal
from app.routers.auth import (
    send_otp,
    verify_otp,
    register_customer,
    reset_password,
    change_password,
    login,
)
from app.schemas.auth import (
    SendOTPRequest,
    VerifyOTPRequest,
    CustomerRegister,
    ResetPasswordRequest,
    ChangePasswordRequest,
    LoginRequest,
)

print("==================================================================", flush=True)
print("[PHARMAPULSE] DIRECT SECURE AUTH & OTP TEST SUITE", flush=True)
print("==================================================================", flush=True)

db = SessionLocal()
ts = int(time.time())
test_email = f"citizen.{ts}@example.com"
captured_otps = {}

def fake_send_otp_email(to_email: str, otp: str, purpose: str = "registration"):
    captured_otps[f"{to_email}:{purpose}"] = otp
    print(f"  [DISPATCHED] Purpose: {purpose:<16} | To: {to_email} | OTP: {otp}", flush=True)
    return True

with patch("app.routers.auth.send_otp_email", side_effect=fake_send_otp_email):
    # 1. Send OTP for Registration
    res_send = send_otp(SendOTPRequest(email=test_email, purpose="registration"), db=db)
    print("1. Send OTP for Registration:", res_send["status"], res_send["message"])
    assert res_send["status"] == "success"
    assert res_send["cooldown_seconds"] == 60
    assert res_send["expires_in_seconds"] == 300

    # 2. Cooldown check (Calling again immediately should raise 429)
    try:
        send_otp(SendOTPRequest(email=test_email, purpose="registration"), db=db)
        assert False, "Expected 429 Too Many Requests"
    except HTTPException as e:
        print(f"2. Cooldown Rate-Limit Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 429

    # 3. Test wrong OTP rejection
    try:
        verify_otp(VerifyOTPRequest(email=test_email, otp="000000", purpose="registration"), db=db)
        assert False, "Expected 400 Bad Request"
    except HTTPException as e:
        print(f"3. Wrong OTP Rejection Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 400

    # 4. Verify correct OTP
    reg_otp = captured_otps.get(f"{test_email}:registration")
    assert reg_otp is not None, "Registration OTP was not recorded"
    res_verify = verify_otp(VerifyOTPRequest(email=test_email, otp=reg_otp, purpose="registration"), db=db)
    print("4. Correct OTP Verification Verified:", res_verify["status"])
    assert res_verify["status"] == "success"
    reg_token = res_verify["verification_token"]
    assert reg_token is not None

    # 5. Customer Registration without verification token must fail with 403
    try:
        register_customer(CustomerRegister(
            full_name="Direct Tester",
            email=test_email,
            phone="9988776655",
            password="StrongPassword123!",
            verification_token=None
        ), db=db)
        assert False, "Expected 403 Forbidden"
    except HTTPException as e:
        print(f"5. Missing Token Rejection Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 403

    # 6. Customer Registration with weak password must fail schema validation (FastAPI maps to 422)
    try:
        register_customer(CustomerRegister(
            full_name="Direct Tester",
            email=test_email,
            phone="9988776655",
            password="weakpassword123", # missing uppercase & special char
            verification_token=reg_token
        ), db=db)
        assert False, "Expected 422 or ValidationError on weak password"
    except (HTTPException, ValueError) as e:
        print(f"6. Weak Password Rejection Verified: {e}")

    # 7. Customer Registration with verified token and strong password succeeds with 201
    user_out = register_customer(CustomerRegister(
        full_name="Direct Tester",
        email=test_email,
        phone="9988776655",
        password="StrongP@ssw0rd2026",
        verification_token=reg_token
    ), db=db)
    print(f"7. Customer Registered Successfully (ID: {user_out.id}, Email: {user_out.email}, Role: {user_out.role})")
    assert user_out.role == "customer"

    # 8. Duplicate email registration attempt must fail with 409
    try:
        send_otp(SendOTPRequest(email=test_email, purpose="registration"), db=db)
        assert False, "Expected 409 Conflict"
    except HTTPException as e:
        print(f"8. Duplicate Registration Email Rejection Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 409

    # 9. Login with registered credentials
    login_res = login(LoginRequest(email=test_email, password="StrongP@ssw0rd2026"), db=db)
    print(f"9. Login Successful: token_type={login_res.token_type}, role={login_res.role}")
    assert login_res.role == "customer"
    assert login_res.access_token is not None

    # 10. Login with wrong password must fail with 401
    try:
        login(LoginRequest(email=test_email, password="WrongPassword!123"), db=db)
        assert False, "Expected 401 Unauthorized"
    except HTTPException as e:
        print(f"10. Invalid Password Login Rejection Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 401

    # 11. Password Reset Flow: Send OTP for password_reset
    res_reset_send = send_otp(SendOTPRequest(email=test_email, purpose="password_reset"), db=db)
    print("11. Password Reset OTP Dispatched:", res_reset_send["status"])
    assert res_reset_send["status"] == "success"

    reset_otp = captured_otps.get(f"{test_email}:password_reset")
    verify_reset = verify_otp(VerifyOTPRequest(email=test_email, otp=reset_otp, purpose="password_reset"), db=db)
    reset_token = verify_reset["verification_token"]
    assert reset_token is not None
    print("12. Password Reset OTP Verified, token issued.")

    # Reset Password with Strong New Password
    reset_res = reset_password(ResetPasswordRequest(
        email=test_email,
        verification_token=reset_token,
        new_password="NewUltraSecurePass2026@"
    ), db=db)
    print("13. Password Reset Completed:", reset_res["message"])
    assert reset_res["status"] == "success"

    # Verify login with new password
    login_new = login(LoginRequest(email=test_email, password="NewUltraSecurePass2026@"), db=db)
    print("14. Login with Reset Password Succeeded!")
    assert login_new.access_token is not None

    # 12. Password Change Flow: Send OTP for password_change
    res_change_send = send_otp(SendOTPRequest(email=test_email, purpose="password_change"), db=db)
    print("15. Password Change OTP Dispatched:", res_change_send["status"])
    assert res_change_send["status"] == "success"

    change_otp = captured_otps.get(f"{test_email}:password_change")
    verify_change = verify_otp(VerifyOTPRequest(email=test_email, otp=change_otp, purpose="password_change"), db=db)
    change_token = verify_change["verification_token"]
    assert change_token is not None
    print("16. Password Change OTP Verified, token issued.")

    # Submit Password Change with incorrect current password
    try:
        change_password(ChangePasswordRequest(
            email=test_email,
            verification_token=change_token,
            current_password="IncorrectCurrentPassword123!",
            new_password="ChangedSecurePass2026#"
        ), db=db)
        assert False, "Expected 400 Bad Request"
    except HTTPException as e:
        print(f"17. Wrong Current Password Rejection Verified (Status {e.status_code}): {e.detail}")
        assert e.status_code == 400

    # Submit Password Change with correct current password and strong new password
    change_res = change_password(ChangePasswordRequest(
        email=test_email,
        verification_token=change_token,
        current_password="NewUltraSecurePass2026@",
        new_password="ChangedSecurePass2026#"
    ), db=db)
    print("18. Password Change Completed Successfully:", change_res["message"])
    assert change_res["status"] == "success"

    # Verify login with changed password
    login_changed = login(LoginRequest(email=test_email, password="ChangedSecurePass2026#"), db=db)
    print("19. Login with Changed Password Succeeded!")
    assert login_changed.access_token is not None

db.close()
print("\n[SUCCESS] ALL 19 SECURE REGISTRATION, OTP & PASSWORD VERIFICATION CHECKS PASSED PERFECTLY!\n", flush=True)
