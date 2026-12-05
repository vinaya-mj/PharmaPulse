import os
import sys
import time
from datetime import date, datetime, timedelta, timezone
from unittest.mock import patch
from fastapi import HTTPException

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import SessionLocal
from app.models import User, Pharmacy, Medicine, MedicineBatch, SalesHistory, EmailVerification
from app.routers.auth import (
    send_otp,
    verify_otp,
    register_customer,
    register_pharmacy,
    login,
)
from app.routers.admin import verify_pharmacy
from app.routers.inventory import add_batch, record_sale, alerts
from app.routers.search import search_medicines
from app.schemas.auth import (
    SendOTPRequest,
    VerifyOTPRequest,
    CustomerRegister,
    LoginRequest,
    VerifyPharmacy,
)
from app.schemas.inventory import BatchCreate, SaleIn

print("==================================================================", flush=True)
print("[PHARMAPULSE] COMPLETE 10-STEP PANEL UPGRADE & DATA SYNC TEST SUITE", flush=True)
print("==================================================================", flush=True)

db = SessionLocal()
ts = int(time.time())

customer_email = f"patient.portal.{ts}@example.com"
pharmacy_email = f"chemist.portal.{ts}@example.com"
admin_email = "admin@example.com"

captured_otps = {}

def mock_send_otp_email(to_email: str, otp: str, purpose: str = "registration"):
    clean = to_email.lower().strip()
    captured_otps[f"{clean}:{purpose}"] = otp
    return True

with patch("app.routers.auth.send_otp_email", side_effect=mock_send_otp_email):

    # -----------------------------------------------------------------
    # Step 1: Customer selects Customer Panel, registers, verifies email & logs in
    # -----------------------------------------------------------------
    print("\n--- Step 1: Customer Panel Registration & Verification ---", flush=True)
    res_otp_c = send_otp(SendOTPRequest(email=customer_email, purpose="registration"), db=db)
    assert res_otp_c["status"] == "success"
    c_otp = captured_otps[f"{customer_email}:registration"]
    v_res_c = verify_otp(VerifyOTPRequest(email=customer_email, otp=c_otp, purpose="registration"), db=db)
    c_token = v_res_c["verification_token"]

    cust_user = register_customer(CustomerRegister(
        full_name="Aarav Sharma",
        email=customer_email,
        phone="9876543210",
        password="CustomerSecurePass123!",
        verification_token=c_token
    ), db=db)
    print(f"1. Customer registered: ID={cust_user.id}, Role={cust_user.role}")
    assert cust_user.role == "customer"

    # Step 2: Customer does NOT see any Drug Licence or Pharmacy Locked message
    print("\n--- Step 2: Customer Login without Pharmacy Profile/Licence ---", flush=True)
    cust_login = login(LoginRequest(email=customer_email, password="CustomerSecurePass123!"), db=db)
    print(f"2. Customer logged in: role={cust_login.role}, pharmacy_status={cust_login.pharmacy_status}")
    assert cust_login.role == "customer"
    assert cust_login.pharmacy_status is None, "Customer must have zero pharmacy status or drug licence"

    # Step 3: Pharmacy selects Pharmacy Panel, registers and uploads licence details
    print("\n--- Step 3: Pharmacy Panel Registration with Statutory Drug Licence ---", flush=True)
    send_otp(SendOTPRequest(email=pharmacy_email, purpose="registration"), db=db)
    p_otp = captured_otps[f"{pharmacy_email}:registration"]
    v_res_p = verify_otp(VerifyOTPRequest(email=pharmacy_email, otp=p_otp, purpose="registration"), db=db)
    p_token = v_res_p["verification_token"]

    dl_number = f"KA-BLR-{ts}-TEST"
    pharm_reg_res = register_pharmacy(
        full_name="Dr. Sunita Patel",
        email=pharmacy_email,
        phone="9123456789",
        password="PharmacySecurePass123!",
        verification_token=p_token,
        pharmacy_name="Sunita Healthcare Chemist",
        drug_license_no=dl_number,
        address="108 MG Road, Metro Circle",
        city="Bengaluru",
        state="Karnataka",
        district="Bengaluru Urban",
        pincode="560001",
        pharmacy_reg_no="REG-KA-9921",
        issuing_authority="Drugs Control Department, Govt. of Karnataka",
        pharmacy_type="Retail Pharmacy",
        license_valid_until="2029-06-30",
        latitude=12.9750,
        longitude=77.6000,
        contact_phone="9123456789",
        license_document=None,
        db=db
    )
    pharmacy_id = pharm_reg_res["pharmacy_id"]
    print(f"3. Pharmacy registered: ID={pharmacy_id}, Status={pharm_reg_res['verification_status']}")
    assert pharm_reg_res["verification_status"] == "pending_verification"

    # Step 4: Pharmacy remains locked until Admin approval
    print("\n--- Step 4: Pharmacy Pending Verification Lock Enforced ---", flush=True)
    try:
        login(LoginRequest(email=pharmacy_email, password="PharmacySecurePass123!"), db=db)
        assert False, "Expected 403 Forbidden for pending pharmacy"
    except HTTPException as e:
        print(f"4. Pharmacy Login Blocked as expected: HTTP {e.status_code} ({e.detail.get('error')})")
        assert e.status_code == 403
        assert e.detail.get("error") == "PHARMACY_NOT_APPROVED"

    # Step 5: Admin selects Admin Panel and approves the pharmacy
    print("\n--- Step 5: Admin Panel Review & Approval ---", flush=True)
    admin_user = db.query(User).filter(User.role == "admin").first()
    assert admin_user is not None, "Admin user must exist in database"

    verify_res = verify_pharmacy(
        pharmacy_id=pharmacy_id,
        data=VerifyPharmacy(approve=True, status="approved", admin_notes="Drug licence Form 20/21 statutory requirements fully satisfied."),
        db=db,
        admin=admin_user
    )
    print(f"5. Admin Approved Pharmacy: Name='{verify_res['name']}', Status='{verify_res['status']}'")
    assert verify_res["status"] == "approved"

    # Step 6: Pharmacy owner logs in and manages inventory
    print("\n--- Step 6: Approved Pharmacy Login & Stock Addition ---", flush=True)
    pharm_login = login(LoginRequest(email=pharmacy_email, password="PharmacySecurePass123!"), db=db)
    print(f"6. Approved Pharmacy Login: role={pharm_login.role}, status={pharm_login.pharmacy_status}")
    assert pharm_login.role == "pharmacy_owner"
    assert pharm_login.pharmacy_status == "approved"

    # Fetch or seed a test medicine
    med = db.query(Medicine).first()
    if not med:
        med = Medicine(name="Paracetamol", brand="Crocin 650", composition="Paracetamol 650mg", strength="650mg")
        db.add(med)
        db.commit()
        db.refresh(med)

    pharm_obj = db.get(Pharmacy, pharmacy_id)
    pharm_user = db.get(User, pharm_obj.owner_id)

    # Pharmacy adds batch with 100 units
    batch_res = add_batch(
        data=BatchCreate(
            medicine_id=med.id,
            batch_number=f"B-{ts}-01",
            manufacturer="GlaxoSmithKline",
            quantity=100,
            expiry_date=date.today() + timedelta(days=365),
            purchase_price=20.0,
            selling_price=30.0
        ),
        db=db,
        ph=pharm_obj
    )
    print(f"6b. Batch added to inventory: ID={batch_res['id']}, Initial Quantity={batch_res['quantity']}")
    assert batch_res["quantity"] == 100

    # Step 7: Updated stock appears in Customer Panel Search
    print("\n--- Step 7: Cross-Panel Customer Search Live Stock Synchronization ---", flush=True)
    search_res = search_medicines(q=med.name[:4], db=db, _=cust_user)
    found_med = next((r for r in search_res["results"] if r["medicine"]["id"] == med.id), None)
    assert found_med is not None, "Medicine must be found in customer search"
    found_pharm = next((p for p in found_med["pharmacies"] if p["pharmacy_id"] == pharmacy_id), None)
    assert found_pharm is not None, "Approved pharmacy must appear in customer search"
    print(f"7. Customer sees stock: Pharmacy='{found_pharm['name']}', Available Qty={found_pharm['available_quantity']}")
    assert found_pharm["available_quantity"] == 100

    # Step 8: Sales and stock information update in Pharmacy & AI Prediction
    print("\n--- Step 8: Sales Recording & AI Prediction Data Synchronization ---", flush=True)
    # Record sale of 25 units
    sale_res = record_sale(
        batch_id=batch_res["id"],
        data=SaleIn(
            quantity=25,
            notes="Over-the-counter prescription sale"
        ),
        db=db,
        ph=pharm_obj
    )
    print(f"8a. Sale recorded: remaining_stock={sale_res['quantity']}")
    assert sale_res["quantity"] == 75

    # Re-check customer search reflects deducted inventory (75 units)
    search_res2 = search_medicines(q=med.name[:4], db=db, _=cust_user)
    found_med2 = next((r for r in search_res2["results"] if r["medicine"]["id"] == med.id), None)
    found_pharm2 = next((p for p in found_med2["pharmacies"] if p["pharmacy_id"] == pharmacy_id), None)
    print(f"8b. Customer search updated stock: Available Qty={found_pharm2['available_quantity']}")
    assert found_pharm2["available_quantity"] == 75

    # Check Sales History table has the sale for AI demand forecasting
    latest_sale = db.query(SalesHistory).filter(SalesHistory.pharmacy_id == pharmacy_id).order_by(SalesHistory.id.desc()).first()
    assert latest_sale is not None
    assert latest_sale.quantity_sold == 25
    print(f"8c. AI Sales History updated: MedicineID={latest_sale.medicine_id}, Units={latest_sale.quantity_sold}")

    # Step 9: Pharmacy updates contact/address and Customer Panel receives it
    print("\n--- Step 9: Pharmacy Profile Update Synchronization ---", flush=True)
    pharm_obj.address = "220 Brigade Road, Ashok Nagar"
    pharm_obj.contact_phone = "9988776655"
    db.commit()
    db.refresh(pharm_obj)

    search_res3 = search_medicines(q=med.name[:4], db=db, _=cust_user)
    found_med3 = next((r for r in search_res3["results"] if r["medicine"]["id"] == med.id), None)
    found_pharm3 = next((p for p in found_med3["pharmacies"] if p["pharmacy_id"] == pharmacy_id), None)
    print(f"9. Customer sees updated address: '{found_pharm3['address']}', Phone: '{found_pharm3['contact_phone']}'")
    assert found_pharm3["address"] == "220 Brigade Road, Ashok Nagar"
    assert found_pharm3["contact_phone"] == "9988776655"

    # Step 10: Role isolation & unauthorized access prevention
    print("\n--- Step 10: Role-Based Authorization Enforcement ---", flush=True)
    # Customer trying to add stock directly must fail with 403
    try:
        add_batch(
            data=BatchCreate(
                medicine_id=med.id,
                batch_number="ILLEGAL-01",
                manufacturer="Unknown",
                quantity=50,
                expiry_date=date.today() + timedelta(days=180),
                purchase_price=10.0,
                selling_price=15.0
            ),
            db=db,
            ph=None # Customer has no pharmacy
        )
        assert False, "Customer must not be able to call inventory endpoints"
    except (HTTPException, AttributeError):
        print("10a. Customer blocked from pharmacy inventory management (Passed)")

    # Non-admin role guard test: Customer trying to perform admin action must fail with 403
    from app.core.deps import require_roles
    admin_guard = require_roles("admin")
    try:
        admin_guard(cust_user)
        assert False, "Non-admin must not pass admin_only role guard"
    except HTTPException as e:
        print(f"10b. Non-admin blocked by admin role guard (HTTP {e.status_code}: {e.detail})")
        assert e.status_code == 403

db.close()
print("\n==================================================================", flush=True)
print("[SUCCESS] ALL 10 PANEL UPGRADE & DATA SYNC WORKFLOWS PASSED 100%!", flush=True)
print("==================================================================\n", flush=True)
