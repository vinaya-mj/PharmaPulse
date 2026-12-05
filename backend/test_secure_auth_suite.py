import os
import sys

# Auto-activate local venv if running with global Python
backend_dir = os.path.dirname(os.path.abspath(__file__))
venv_python = os.path.join(backend_dir, "venv312", "Scripts", "python.exe")
if os.path.exists(venv_python) and os.path.abspath(sys.executable).lower() != os.path.abspath(venv_python).lower():
    import subprocess
    sys.exit(subprocess.call([venv_python] + sys.argv))

# Ensure backend directory is in sys.path
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import time
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

print("Running PharmaPulse Secure Registration & OTP Verification Test Suite...", flush=True)

ts = int(time.time())
test_email = f"test.user.{ts}@example.com"

captured_otps = {}

def fake_send_otp_email(to_email: str, otp: str, purpose: str = "registration"):
    captured_otps[to_email] = otp
    print(f"  [MOCK SMTP] Dispatched OTP {otp} for {to_email} ({purpose})", flush=True)
    return True

with patch("app.routers.auth.send_otp_email", side_effect=fake_send_otp_email):
    # 1. Test Send OTP for Registration
    r_send = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "registration"})
    print("1. Send OTP Status:", r_send.status_code, r_send.json(), flush=True)
    assert r_send.status_code == 200, f"Expected 200, got {r_send.status_code}: {r_send.text}"
    assert "Verification code sent" in r_send.json()["message"]

    # 2. Test Cooldown Rate-Limit (Immediate resend should return 429)
    r_cooldown = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "registration"})
    print("2. Cooldown Rate-Limit Status (Expect 429):", r_cooldown.status_code, flush=True)
    assert r_cooldown.status_code == 429

    # 3. Test incorrect OTP
    r_wrong = client.post("/api/auth/verify-otp", json={"email": test_email, "otp": "000000", "purpose": "registration"})
    print("3. Incorrect OTP Status (Expect 400):", r_wrong.status_code, flush=True)
    assert r_wrong.status_code == 400

    # 4. Test Correct OTP
    correct_otp = captured_otps.get(test_email)
    assert correct_otp is not None, "OTP was not dispatched"
    print("4. Testing with captured OTP:", correct_otp, flush=True)

    r_verify = client.post("/api/auth/verify-otp", json={"email": test_email, "otp": correct_otp, "purpose": "registration"})
    print("5. Verify Correct OTP Status:", r_verify.status_code, r_verify.json().get("status"), flush=True)
    assert r_verify.status_code == 200
    verification_token = r_verify.json().get("verification_token")
    assert verification_token is not None

    # 5. Test Registration without verification token (Expect 403)
    r_no_token = client.post("/api/auth/register/customer", json={
        "full_name": "Test Citizen",
        "email": test_email,
        "phone": "9876543210",
        "password": "StrongPassword123!",
    })
    print("6. Customer Register without Token (Expect 403):", r_no_token.status_code, flush=True)
    assert r_no_token.status_code == 403

    # 6. Test Registration with Weak Password (missing special char or uppercase)
    r_weak_pw = client.post("/api/auth/register/customer", json={
        "full_name": "Test Citizen",
        "email": test_email,
        "phone": "9876543210",
        "password": "weakpassword123",  # no uppercase, no special char
        "verification_token": verification_token,
    })
    print("7. Customer Register with Weak Password (Expect 422):", r_weak_pw.status_code, flush=True)
    assert r_weak_pw.status_code == 422

    # 7. Test Successful Customer Registration with Verified Token & Strong Password
    r_cust_success = client.post("/api/auth/register/customer", json={
        "full_name": "Test Citizen",
        "email": test_email,
        "phone": "9876543210",
        "password": "StrongPassword123!",
        "verification_token": verification_token,
    })
    print("8. Customer Register Success Status (Expect 201):", r_cust_success.status_code, r_cust_success.json().get("email"), flush=True)
    assert r_cust_success.status_code == 201

    # 8. Test Customer Login with new strong password
    r_login = client.post("/api/auth/login", json={"email": test_email, "password": "StrongPassword123!"})
    print("9. Customer Login Status (Expect 200):", r_login.status_code, r_login.json().get("role"), flush=True)
    assert r_login.status_code == 200
    assert r_login.json().get("role") == "customer"

    # 9. Test duplicate email registration attempt (Expect 409)
    r_dup_send = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "registration"})
    print("10. Duplicate Registration OTP Status (Expect 409):", r_dup_send.status_code, flush=True)
    assert r_dup_send.status_code == 409

    # 10. Test Password Reset Flow:
    r_reset_otp = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "password_reset"})
    print("11. Send Password Reset OTP Status:", r_reset_otp.status_code, flush=True)
    assert r_reset_otp.status_code == 200

    reset_otp = captured_otps.get(test_email)
    r_verify_reset = client.post("/api/auth/verify-otp", json={"email": test_email, "otp": reset_otp, "purpose": "password_reset"})
    reset_token = r_verify_reset.json().get("verification_token")
    assert reset_token is not None

    # Submit new password
    r_submit_new_pw = client.post("/api/auth/reset-password", json={
        "email": test_email,
        "verification_token": reset_token,
        "new_password": "NewUltraSecurePass2026@"
    })
    print("12. Password Reset Status (Expect 200):", r_submit_new_pw.status_code, flush=True)
    assert r_submit_new_pw.status_code == 200

    # Verify login with new password
    r_login_new = client.post("/api/auth/login", json={"email": test_email, "password": "NewUltraSecurePass2026@"})
    print("13. Login with New Password (Expect 200):", r_login_new.status_code, flush=True)
    assert r_login_new.status_code == 200

    # 11. Test Password Change with OTP Flow:
    r_change_otp = client.post("/api/auth/send-otp", json={"email": test_email, "purpose": "password_change"})
    print("14. Send Password Change OTP Status:", r_change_otp.status_code, flush=True)
    assert r_change_otp.status_code == 200

    change_otp = captured_otps.get(test_email)
    r_verify_change = client.post("/api/auth/verify-otp", json={"email": test_email, "otp": change_otp, "purpose": "password_change"})
    change_token = r_verify_change.json().get("verification_token")
    assert change_token is not None

    # Submit password change
    r_submit_change = client.post("/api/auth/change-password", json={
        "email": test_email,
        "verification_token": change_token,
        "current_password": "NewUltraSecurePass2026@",
        "new_password": "ChangedSecurePass2026#"
    })
    print("15. Password Change Status (Expect 200):", r_submit_change.status_code, flush=True)
    assert r_submit_change.status_code == 200

    # Verify login with changed password
    r_login_changed = client.post("/api/auth/login", json={"email": test_email, "password": "ChangedSecurePass2026#"})
    print("16. Login with Changed Password (Expect 200):", r_login_changed.status_code, flush=True)
    assert r_login_changed.status_code == 200

print("\nSUCCESS: ALL 16 SECURITY, OTP & PASSWORD VERIFICATION TESTS PASSED CLEANLY!", flush=True)
