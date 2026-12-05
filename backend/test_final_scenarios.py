import os
import sys
import time
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from fastapi import HTTPException

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import SessionLocal
from app.routers.auth import (
    send_otp,
    verify_otp,
    register_customer,
    register_pharmacy,
    login,
)
from app.routers.admin import verify_pharmacy
from app.schemas.auth import (
    SendOTPRequest,
    VerifyOTPRequest,
    CustomerRegister,
    LoginRequest,
    VerifyPharmacy,
)
from app.models import User, Pharmacy, EmailVerification

print("==================================================================", flush=True)
print("[PHARMAPULSE] COMPREHENSIVE FINAL VERIFICATION SUITE", flush=True)
print("==================================================================", flush=True)

db = SessionLocal()
ts = int(time.time())

customer_email = f"test.patient.{ts}@example.com"
pharmacy_email = f"test.chemist.{ts}@example.com"
admin_email = "admin@example.com"

captured_otps = {}
delivery_count = {}

def mock_send_otp_email(to_email: str, otp: str, purpose: str = "registration"):
    clean = to_email.lower().strip()
    captured_otps[f"{clean}:{purpose}"] = otp
    delivery_count[f"{clean}:{purpose}"] = delivery_count.get(f"{clean}:{purpose}", 0) + 1
    print(f"  [DISPATCHED] To: {clean} | Purpose: {purpose} | Dispatch Count: {delivery_count[f'{clean}:{purpose}']}", flush=True)
    return True

with patch("app.routers.auth.send_otp_email", side_effect=mock_send_otp_email):

    # -------------------------------------------------------------
    # Scenario 1 & 2: Customer Email OTP Delivery & Customer Registration (NO Drug Licence)
    # -------------------------------------------------------------
    print("\n--- Scenario 1 & 2: Customer OTP Delivery & Registration (No Licence) ---", flush=True)
    res_otp1 = send_otp(SendOTPRequest(email=customer_email, purpose="registration"), db=db)
    print("1. Customer OTP 1 Sent:", res_otp1["status"], res_otp1["message"])
    assert res_otp1["status"] == "success"
    assert delivery_count[f"{customer_email}:registration"] == 1

    # -------------------------------------------------------------
    # Scenario 3: Customer Resend OTP and Second Delivery
    # -------------------------------------------------------------
    print("\n--- Scenario 3: Resend OTP and Cooldown Protection ---", flush=True)
    # Immediate resend should return 429
    try:
        send_otp(SendOTPRequest(email=customer_email, purpose="registration"), db=db)
        assert False, "Expected 429 Cooldown"
    except HTTPException as e:
        print(f"2. Cooldown enforced (HTTP {e.status_code}): {e.detail}")
        assert e.status_code == 429

    # Simulate cooldown passing by shifting record created_at back by 65 seconds
    rec = db.query(EmailVerification).filter(
        EmailVerification.email == customer_email,
        EmailVerification.purpose == "registration"
    ).first()
    rec.created_at = rec.created_at - timedelta(seconds=65) if hasattr(rec.created_at, 'tzinfo') else rec.created_at
    db.commit()

    from datetime import timedelta
    rec.created_at = rec.created_at - timedelta(seconds=65)
    db.commit()

    # Now Resend OTP should dispatch second email successfully
    res_otp2 = send_otp(SendOTPRequest(email=customer_email, purpose="registration"), db=db)
    print("3. Resend OTP 2 Dispatched:", res_otp2["status"])
    assert res_otp2["status"] == "success"
    assert delivery_count[f"{customer_email}:registration"] == 2

    # Verify second OTP
    second_otp = captured_otps[f"{customer_email}:registration"]
    v_res = verify_otp(VerifyOTPRequest(email=customer_email, otp=second_otp, purpose="registration"), db=db)
    cust_token = v_res["verification_token"]
    assert cust_token is not None

    # Register Customer WITHOUT any Drug Licence information
    cust_user = register_customer(CustomerRegister(
        full_name="Rajesh Patient",
        email=customer_email,
        phone="9876543210",
        password="CustomerSecurePass123!",
        verification_token=cust_token
    ), db=db)
    print(f"4. Customer Registered: ID={cust_user.id}, Role={cust_user.role}")
    assert cust_user.role == "customer"
    assert cust_user.pharmacy is None, "Customer should NOT have any pharmacy profile"

    # -------------------------------------------------------------
    # Scenario 4 & 5: Pharmacy Registration with Drug Licence & OTP
    # -------------------------------------------------------------
    print("\n--- Scenario 4 & 5: Pharmacy Registration with Drug Licence & OTP ---", flush=True)
    send_otp(SendOTPRequest(email=pharmacy_email, purpose="registration"), db=db)
    pharm_otp = captured_otps[f"{pharmacy_email}:registration"]
    v_pharm = verify_otp(VerifyOTPRequest(email=pharmacy_email, otp=pharm_otp, purpose="registration"), db=db)
    pharm_token = v_pharm["verification_token"]

    pharm_reg_res = register_pharmacy(
        full_name="Dr. Suresh Rao",
        email=pharmacy_email,
        phone="9123456780",
        password="PharmacySecurePass123!",
        verification_token=pharm_token,
        pharmacy_name="Suresh Life Pharmacy",
        drug_license_no=f"KA-BLR-{ts}-TEST",
        address="77 Commercial Street",
        city="Bengaluru",
        state="Karnataka",
        district="Bengaluru Urban",
        pincode="560001",
        pharmacy_reg_no="REG-KA-5501",
        issuing_authority="Drugs Control Department, Govt. of Karnataka",
        pharmacy_type="Retail Chemist & Druggist",
        license_valid_until="2028-12-31",
        contact_phone="9123456780",
        db=db
    )
    pharmacy_id = pharm_reg_res["pharmacy_id"]
    print(f"5. Pharmacy Registered: ID={pharmacy_id}, Status={pharm_reg_res['verification_status']}")
    assert pharm_reg_res["verification_status"] == "pending_verification"

    # -------------------------------------------------------------
    # Scenario 6: Pharmacy Pending Verification (Login Locked)
    # -------------------------------------------------------------
    print("\n--- Scenario 6: Pharmacy Pending Verification (Login Locked) ---", flush=True)
    try:
        login(LoginRequest(email=pharmacy_email, password="PharmacySecurePass123!"), db=db)
        assert False, "Expected 403 Forbidden for unapproved pharmacy"
    except HTTPException as e:
        print(f"6. Unapproved Pharmacy Login Blocked (HTTP {e.status_code}): {e.detail.get('error')}")
        assert e.status_code == 403
        assert e.detail.get("error") == "PHARMACY_NOT_APPROVED"

    # -------------------------------------------------------------
    # Scenario 7: Admin Pharmacy Approval and Rejection Flow
    # -------------------------------------------------------------
    print("\n--- Scenario 7: Admin Review and Approval Flow ---", flush=True)
    admin_user = db.query(User).filter(User.role == "admin").first()
    assert admin_user is not None, "Admin user must exist"

    # Admin approves pharmacy
    verify_res = verify_pharmacy(
        pharmacy_id=pharmacy_id,
        data=VerifyPharmacy(approve=True, status="approved", admin_notes="Drug licence Form 20/21 verified with state register."),
        db=db,
        admin=admin_user
    )
    print("7. Admin Approval Result:", verify_res["status"], verify_res["name"])
    assert verify_res["status"] == "approved"

    # -------------------------------------------------------------
    # Scenario 8: Separate Customer and Pharmacy Logins
    # -------------------------------------------------------------
    print("\n--- Scenario 8: Customer and Approved Pharmacy Login Separately ---", flush=True)
    # Customer Login
    cust_login = login(LoginRequest(email=customer_email, password="CustomerSecurePass123!"), db=db)
    print(f"8. Customer Login Successful: role={cust_login.role}, token_type={cust_login.token_type}")
    assert cust_login.role == "customer"
    assert cust_login.access_token is not None

    # Approved Pharmacy Login
    pharm_login = login(LoginRequest(email=pharmacy_email, password="PharmacySecurePass123!"), db=db)
    print(f"9. Approved Pharmacy Login Successful: role={pharm_login.role}, status={pharm_login.pharmacy_status}")
    assert pharm_login.role == "pharmacy_owner"
    assert pharm_login.pharmacy_status == "approved"
    assert pharm_login.pharmacy_id == pharmacy_id

db.close()
print("\n[SUCCESS] ALL 8 SCENARIOS TESTED AND PASSED PERFECTLY!\n", flush=True)

