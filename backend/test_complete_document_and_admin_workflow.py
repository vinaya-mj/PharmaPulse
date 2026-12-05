import os
import sys
import time
from io import BytesIO
from unittest.mock import patch
from fastapi import UploadFile, HTTPException

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import SessionLocal
from app.models import User, Pharmacy, Notification
from app.routers.auth import (
    send_otp,
    verify_otp,
    register_pharmacy,
    check_pharmacy_status,
    resubmit_pharmacy_document,
    get_pharmacy_document as get_pharmacy_document_applicant,
)
from app.routers.admin import (
    list_pharmacies,
    verify_pharmacy,
    get_license_document,
)
from app.schemas.auth import (
    SendOTPRequest,
    VerifyOTPRequest,
    VerifyPharmacy,
)
from app.core.config import settings

print("==================================================================", flush=True)
print("[PHARMAPULSE] PHARMACY DOCUMENT & ADMIN WORKFLOW VERIFICATION", flush=True)
print("==================================================================", flush=True)

db = SessionLocal()
ts = int(time.time())

pharmacy_email = f"careplus.pharma.{ts}@example.com"
captured_otps = {}

def mock_send_otp_email(to_email: str, otp: str, purpose: str = "registration"):
    clean = to_email.lower().strip()
    captured_otps[f"{clean}:{purpose}"] = otp
    return True

with patch("app.routers.auth.send_otp_email", side_effect=mock_send_otp_email):
    # -----------------------------------------------------------------
    # Step 1: Send OTP & verify for pharmacy registration
    # -----------------------------------------------------------------
    print("\n--- Step 1: Pharmacy OTP verification ---", flush=True)
    res_otp = send_otp(SendOTPRequest(email=pharmacy_email, purpose="registration"), db=db)
    assert res_otp["status"] == "success"
    otp_code = captured_otps[f"{pharmacy_email}:registration"]
    v_res = verify_otp(VerifyOTPRequest(email=pharmacy_email, otp=otp_code, purpose="registration"), db=db)
    p_token = v_res["verification_token"]
    print(f"Verified OTP successfully with token: {p_token[:10]}...")

    # -----------------------------------------------------------------
    # Step 2: Register pharmacy WITH licence document
    # -----------------------------------------------------------------
    print("\n--- Step 2: Register Pharmacy with License PDF Document ---", flush=True)
    dummy_pdf_bytes = b"%PDF-1.4 Fake PDF Content for Form 20/21 Drug License Verification"
    pdf_file = UploadFile(
        filename="form_20b_drug_license.pdf",
        file=BytesIO(dummy_pdf_bytes),
        headers={"content-type": "application/pdf"}
    )

    reg_result = register_pharmacy(
        full_name="Rajesh Mehta",
        pharmacy_name="CarePlus Super Pharmacy",
        email=pharmacy_email,
        phone="9812345678",
        contact_phone="9812345678",
        password="CarePlusPassword123!",
        verification_token=p_token,
        address="Shop 4, Medical Square, MG Road",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        drug_license_no=f"MH-MUM-{ts}",
        pharmacy_reg_no=f"REG-MH-{ts}",
        issuing_authority="Maharashtra Food and Drugs Administration",
        license_document=pdf_file,
        db=db,
    )

    pharmacy_id = reg_result["pharmacy_id"]
    p_status = reg_result.get("verification_status")
    print(f"Registered Pharmacy: ID={pharmacy_id}, Status={p_status}")
    assert p_status == "pending_verification"

    # Verify DB records and physical file on disk
    p_in_db = db.query(Pharmacy).filter(Pharmacy.id == pharmacy_id).first()
    assert p_in_db is not None
    assert p_in_db.license_doc_path is not None
    print(f"Stored license_doc_path: {p_in_db.license_doc_path}")
    assert os.path.exists(p_in_db.license_doc_path), f"File does not exist at {p_in_db.license_doc_path}"
    with open(p_in_db.license_doc_path, "rb") as f:
        saved_bytes = f.read()
    assert saved_bytes == dummy_pdf_bytes
    print("Physical file content matches uploaded bytes perfectly.")

    # -----------------------------------------------------------------
    # Step 3: Admin lists pharmacies and inspects document metadata
    # -----------------------------------------------------------------
    print("\n--- Step 3: Admin List Pharmacies and Document Metadata ---", flush=True)
    admin_user = db.query(User).filter(User.role.in_(["STATE_ADMIN", "ADMIN"])).first()
    if not admin_user:
        admin_user = User(
            email=f"admin.{ts}@example.com",
            password_hash="fakehash",
            role="STATE_ADMIN",
            full_name="State Drug Controller"
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)

    admin_pharms = list_pharmacies(status=None, db=db, _=admin_user)
    matched = [p for p in admin_pharms if p["id"] == pharmacy_id]
    assert len(matched) == 1, "Registered pharmacy not found in admin list"
    pharm_data = matched[0]
    
    print("Admin view pharmacy metadata:")
    print(f" - has_license_doc: {pharm_data.get('has_license_doc')}")
    print(f" - has_document: {pharm_data.get('has_document')}")
    print(f" - license_doc_name: {pharm_data.get('license_doc_name')}")
    print(f" - document_url: {pharm_data.get('document_url')}")
    print(f" - document_ext: {pharm_data.get('document_ext')}")

    assert pharm_data.get("has_license_doc") is True or pharm_data.get("has_document") is True
    assert "form_20b_drug_license.pdf" in pharm_data.get("license_doc_name")
    assert pharm_data.get("document_ext") in [".pdf", "pdf"]
    assert pharm_data.get("document_url") == f"/api/admin/pharmacies/{pharmacy_id}/license-document"

    # -----------------------------------------------------------------
    # Step 4: Admin views/downloads document
    # -----------------------------------------------------------------
    print("\n--- Step 4: Admin Preview/Download Document API ---", flush=True)
    # Test preview (download=False)
    preview_resp = get_license_document(pharmacy_id=pharmacy_id, download=False, db=db, _=admin_user)
    assert preview_resp.status_code == 200
    assert preview_resp.media_type == "application/pdf"
    content_disp = preview_resp.headers.get("content-disposition", "")
    assert "inline" in content_disp
    print(f"Preview response verified: media_type={preview_resp.media_type}, Content-Disposition={content_disp}")

    # Test download (download=True)
    dl_resp = get_license_document(pharmacy_id=pharmacy_id, download=True, db=db, _=admin_user)
    assert dl_resp.status_code == 200
    assert dl_resp.media_type == "application/pdf"
    dl_disp = dl_resp.headers.get("content-disposition", "")
    assert "attachment" in dl_disp
    print(f"Download response verified: Content-Disposition={dl_disp}")

    # -----------------------------------------------------------------
    # Step 5: Admin Requests Additional Documents
    # -----------------------------------------------------------------
    print("\n--- Step 5: Admin Requests Additional Documents ---", flush=True)
    # 5a. Verify empty reason fails with 422
    try:
        verify_pharmacy(
            pharmacy_id=pharmacy_id,
            data=VerifyPharmacy(status="additional_docs_required", reason="", admin_notes=""),
            db=db,
            admin=admin_user
        )
        assert False, "Should have thrown 422 for empty reason"
    except HTTPException as e:
        assert e.status_code == 422
        print("Empty reason correctly rejected with HTTP 422.")

    # 5b. Verify with valid reason succeeds
    req_reason = "Please upload Form 21 registered pharmacist renewal certificate along with Form 20B."
    updated = verify_pharmacy(
        pharmacy_id=pharmacy_id,
        data=VerifyPharmacy(status="additional_docs_required", reason=req_reason, admin_notes=req_reason),
        db=db,
        admin=admin_user
    )
    assert updated["status"] == "additional_docs_required"
    assert updated["rejection_reason"] == req_reason
    print(f"Pharmacy status updated to: {updated['status']}")
    print(f"Recorded reason: {updated['rejection_reason']}")

    # -----------------------------------------------------------------
    # Step 6: Pharmacy Applicant checks status and sees directive
    # -----------------------------------------------------------------
    print("\n--- Step 6: Pharmacy Applicant Status Check ---", flush=True)
    status_check = check_pharmacy_status(query=pharmacy_email, db=db)
    print("Applicant status check output:")
    print(f" - status: {status_check['status']}")
    print(f" - rejection_reason: {status_check['rejection_reason']}")
    print(f" - admin_notes: {status_check['admin_notes']}")
    print(f" - has_document: {status_check['has_document']}")
    print(f" - document_url: {status_check['document_url']}")

    assert status_check["status"] == "additional_docs_required"
    assert status_check["rejection_reason"] == req_reason
    assert status_check["has_document"] is True
    assert status_check["document_url"] == f"/api/auth/pharmacies/{pharmacy_id}/document"

    # -----------------------------------------------------------------
    # Step 7: Pharmacy Applicant Resubmits Requested Document
    # -----------------------------------------------------------------
    print("\n--- Step 7: Pharmacy Applicant Resubmits Document ---", flush=True)
    dummy_png_bytes = b"\x89PNG\r\n\x1a\nFake PNG Document Content for Pharmacist Certificate"
    resubmit_file = UploadFile(
        filename="pharmacist_certificate_renewal.png",
        file=BytesIO(dummy_png_bytes),
        headers={"content-type": "image/png"}
    )

    resub_resp = resubmit_pharmacy_document(
        pharmacy_id=pharmacy_id,
        license_document=resubmit_file,
        notes="Uploaded renewed pharmacist certificate as requested.",
        db=db
    )
    assert resub_resp["status"] == "success"
    assert resub_resp["pharmacy"]["status"] == "under_review"
    print(f"Resubmission successful! New status: {resub_resp['pharmacy']['status']}")

    # Verify physical file updated
    p_resub = db.query(Pharmacy).filter(Pharmacy.id == pharmacy_id).first()
    assert p_resub.license_doc_name == "pharmacist_certificate_renewal.png"
    assert p_resub.license_doc_path.endswith(".png")
    assert os.path.exists(p_resub.license_doc_path)
    with open(p_resub.license_doc_path, "rb") as f:
        assert f.read() == dummy_png_bytes
    print("Resubmitted file verified on disk.")

    # -----------------------------------------------------------------
    # Step 8: Admin Approves the Pharmacy
    # -----------------------------------------------------------------
    print("\n--- Step 8: Admin Approves Pharmacy ---", flush=True)
    approved_ph = verify_pharmacy(
        pharmacy_id=pharmacy_id,
        data=VerifyPharmacy(status="approved", reason="All credentials and licenses verified.", admin_notes="Approved"),
        db=db,
        admin=admin_user
    )
    assert approved_ph["status"] == "approved"
    p_approved_db = db.get(Pharmacy, pharmacy_id)
    assert p_approved_db.status == "approved"
    print(f"Pharmacy approved! Status={approved_ph['status']}")

    # Check notification for pharmacy owner
    owner_id = approved_ph["owner"]["id"]
    notif = db.query(Notification).filter(
        Notification.user_id == owner_id
    ).order_by(Notification.id.desc()).first()
    assert notif is not None
    print(f"Pharmacy owner received notification: '{notif.title}' - {notif.message}")

    # -----------------------------------------------------------------
    # Step 9: Unauthorized Access Protection
    # -----------------------------------------------------------------
    print("\n--- Step 9: Security Checks ---", flush=True)
    from app.routers.admin import admin_only
    customer_user = User(
        email=f"customer.{ts}@example.com",
        password_hash="fakehash",
        role="CUSTOMER",
        full_name="Regular Customer"
    )
    try:
        admin_only(user=customer_user)
        assert False, "Customer should not pass admin_only check"
    except HTTPException as e:
        assert e.status_code == 403
        print(f"Customer correctly blocked by admin_only security guard with HTTP {e.status_code}")

print("\n==================================================================")
print("ALL 9 PHARMACY DOCUMENT & ADMIN VERIFICATION STEPS PASSED SUCCESSFULLY!")
print("==================================================================")
