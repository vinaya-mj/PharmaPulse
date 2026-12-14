import asyncio
import hashlib
import os
import re
import secrets
import shutil
import uuid
from datetime import date, datetime, timedelta, timezone

from urllib.parse import quote
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.deps import ADMIN_ROLES, get_current_user, normalize_history, resolve_doc_path, UserProxy
from app.core.security import create_access_token, hash_password, verify_password
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.services.document_storage import (
    get_media_type,
    has_persistent_or_local_doc,
    read_license_document,
    sanitize_filename,
    save_license_document,
)
from app.schemas.auth import (
    ChangePasswordRequest,
    CustomerRegister,
    InitAdminRequest,
    LoginRequest,
    ResetPasswordRequest,
    SendOTPRequest,
    TokenResponse,
    UserOut,
    VerifyOTPRequest,
)
from app.services.audit_service import log_action
from app.services.email_service import send_otp_email

router = APIRouter(prefix="/api/auth", tags=["auth"])

ALLOWED_DOC_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
OTP_EXPIRY_MINUTES = 5
OTP_COOLDOWN_SECONDS = 60
OTP_MAX_ATTEMPTS = 5


async def _email_taken(db, email: str) -> bool:
    user = await db["users"].find_one({"email": email.lower().strip()})
    return user is not None


def _validate_strong_password(password: str) -> None:
    if len(password) < 8:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Password must be at least 8 characters long",
        )
    if not re.search(r"[A-Z]", password):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Password must contain at least one uppercase letter (A-Z)",
        )
    if not re.search(r"[a-z]", password):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Password must contain at least one lowercase letter (a-z)",
        )
    if not re.search(r"\d", password):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Password must contain at least one number (0-9)",
        )
    if not re.search(r"[^A-Za-z0-9]", password):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Password must contain at least one special character (!@#$%^&*...)",
        )


def _hash_otp(email: str, otp: str) -> str:
    return hashlib.sha256(f"{email.lower().strip()}:{otp.strip()}".encode("utf-8")).hexdigest()


def _format_pharmacy_out(p: dict | None) -> dict | None:
    if not p:
        return None
    has_doc = has_persistent_or_local_doc(p)
    return {
        "id": p.get("id"),
        "name": p.get("name"),
        "drug_license_no": p.get("drug_license_no"),
        "address": p.get("address"),
        "city": p.get("city"),
        "state": p.get("state"),
        "district": p.get("district"),
        "pincode": p.get("pincode"),
        "pharmacy_reg_no": p.get("pharmacy_reg_no"),
        "issuing_authority": p.get("issuing_authority"),
        "pharmacy_type": p.get("pharmacy_type"),
        "license_valid_until": p.get("license_valid_until"),
        "license_doc_name": p.get("license_doc_name"),
        "has_license_doc": has_doc,
        "latitude": p.get("latitude", 12.9716),
        "longitude": p.get("longitude", 77.5946),
        "contact_phone": p.get("contact_phone"),
        "status": p.get("status"),
        "rejection_reason": p.get("rejection_reason"),
        "admin_notes": p.get("admin_notes"),
        "verified_at": p.get("verified_at"),
        "verified_by_id": p.get("verified_by_id"),
        "verification_history": normalize_history(p.get("verification_history")),
        "created_at": p.get("created_at"),
    }


# =====================================================================
# OTP EMAIL VERIFICATION ENDPOINTS (MongoDB Atlas)
# =====================================================================

@router.post("/send-otp")
async def send_otp(data: SendOTPRequest, db = Depends(get_mongo_db)):
    clean_email = data.email.lower().strip()
    purpose = data.purpose.lower().strip()
    now = datetime.now(timezone.utc)

    # 1. Check purpose-specific existence
    existing_user = await db["users"].find_one({"email": clean_email})
    if purpose == "registration" and existing_user:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "An account with this email address already exists. Please sign in or use password reset.",
        )
    if purpose in ("password_reset", "password_change") and not existing_user:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "No account associated with this email address was found. Please check spelling or register.",
        )

    # 2. Check cooldown from prior requests
    prior = await db["email_verifications"].find_one(
        {"email": clean_email, "purpose": purpose},
        sort=[("id", -1)]
    )

    if prior and prior.get("created_at"):
        created_str = prior["created_at"]
        try:
            created_dt = datetime.fromisoformat(created_str) if isinstance(created_str, str) else created_str
            if created_dt.tzinfo is None:
                created_dt = created_dt.replace(tzinfo=timezone.utc)
            elapsed = (now - created_dt).total_seconds()
            if elapsed < OTP_COOLDOWN_SECONDS:
                remaining = int(OTP_COOLDOWN_SECONDS - elapsed)
                raise HTTPException(
                    status.HTTP_429_TOO_MANY_REQUESTS,
                    f"Please wait {remaining} seconds before requesting a new verification code.",
                )
        except (ValueError, TypeError):
            pass

    # 3. Generate 6-digit numeric OTP code
    otp_code = f"{secrets.randbelow(900000) + 100000:06d}"
    otp_hash = _hash_otp(clean_email, otp_code)
    expires_at = now + timedelta(minutes=OTP_EXPIRY_MINUTES)

    # 4. Dispatch verification email
    email_sent = send_otp_email(to_email=clean_email, otp=otp_code, purpose=purpose)
    if not email_sent:
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Failed to dispatch verification email to {clean_email}. Please check SMTP configuration.",
        )

    # 5. Invalidate prior records & store new entry in MongoDB Atlas
    await db["email_verifications"].delete_many({"email": clean_email, "purpose": purpose})

    next_id = await MongoDBManager.get_next_id("email_verifications")
    verification_entry = {
        "id": next_id,
        "email": clean_email,
        "otp_hash": otp_hash,
        "purpose": purpose,
        "attempts": 0,
        "is_verified": False,
        "expires_at": expires_at.isoformat(),
        "created_at": now.isoformat(),
    }
    await db["email_verifications"].insert_one(verification_entry)

    return {
        "status": "success",
        "message": f"Verification code sent to {clean_email}",
        "cooldown_seconds": OTP_COOLDOWN_SECONDS,
        "expires_in_seconds": OTP_EXPIRY_MINUTES * 60,
    }


@router.post("/verify-otp")
async def verify_otp(data: VerifyOTPRequest, db = Depends(get_mongo_db)):
    clean_email = data.email.lower().strip()
    purpose = data.purpose.lower().strip()
    entered_otp = data.otp.strip()
    now = datetime.now(timezone.utc)

    record = await db["email_verifications"].find_one(
        {"email": clean_email, "purpose": purpose},
        sort=[("id", -1)]
    )

    if not record:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "No active verification code found for this email. Please request a code first.",
        )

    # Check attempt threshold
    attempts = record.get("attempts", 0)
    if attempts >= OTP_MAX_ATTEMPTS:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Maximum verification attempts exceeded. Please request a new verification code.",
        )

    # Check expiration (5 minutes)
    expires_at = record.get("expires_at")
    if isinstance(expires_at, str):
        record_expiry = datetime.fromisoformat(expires_at)
    else:
        record_expiry = expires_at or now

    if record_expiry.tzinfo is None:
        record_expiry = record_expiry.replace(tzinfo=timezone.utc)

    if now > record_expiry:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Verification code has expired. Please request a new code.",
        )

    # Increment attempt count
    await db["email_verifications"].update_one(
        {"id": record["id"]},
        {"$inc": {"attempts": 1}}
    )

    # Compare hashes
    expected_hash = _hash_otp(clean_email, entered_otp)
    if record.get("otp_hash") != expected_hash:
        remaining_attempts = max(0, OTP_MAX_ATTEMPTS - (attempts + 1))
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Invalid verification code. Please check and try again. ({remaining_attempts} attempts remaining)",
        )

    # Verification successful!
    token = secrets.token_urlsafe(32)
    ext_expiry = (now + timedelta(minutes=15)).isoformat()
    await db["email_verifications"].update_one(
        {"id": record["id"]},
        {"$set": {
            "is_verified": True,
            "verification_token": token,
            "expires_at": ext_expiry
        }}
    )

    return {
        "status": "success",
        "message": "Email verified successfully! You can now proceed.",
        "verification_token": token,
        "email": clean_email,
    }


@router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest, db = Depends(get_mongo_db)):
    clean_email = data.email.lower().strip()
    now = datetime.now(timezone.utc)

    _validate_strong_password(data.new_password)

    record = await db["email_verifications"].find_one({
        "email": clean_email,
        "purpose": "password_reset",
        "verification_token": data.verification_token,
        "is_verified": True,
    })

    if not record:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Invalid or expired verification session. Please verify your email again.",
        )

    expires_at = record.get("expires_at")
    record_expiry = datetime.fromisoformat(expires_at) if isinstance(expires_at, str) else (expires_at or now)
    if record_expiry.tzinfo is None:
        record_expiry = record_expiry.replace(tzinfo=timezone.utc)

    if now > record_expiry:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Verification token has expired. Please request a new verification code.",
        )

    user = await db["users"].find_one({"email": clean_email})
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User account not found.")

    # Update password with secure bcrypt hash in MongoDB Atlas
    await db["users"].update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": hash_password(data.new_password)}}
    )
    await db["email_verifications"].delete_one({"id": record["id"]})

    await log_action(db, user["id"], "password_reset", "user", user["id"])

    return {
        "status": "success",
        "message": "Your password has been reset successfully. Please sign in with your new credentials.",
    }


@router.post("/change-password")
async def change_password(data: ChangePasswordRequest, db = Depends(get_mongo_db)):
    clean_email = data.email.lower().strip()
    now = datetime.now(timezone.utc)

    _validate_strong_password(data.new_password)

    record = await db["email_verifications"].find_one({
        "email": clean_email,
        "purpose": {"$in": ["password_change", "password_reset"]},
        "verification_token": data.verification_token,
        "is_verified": True,
    })

    if not record:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Invalid or expired verification session. Please verify your Gmail with an OTP code first.",
        )

    expires_at = record.get("expires_at")
    record_expiry = datetime.fromisoformat(expires_at) if isinstance(expires_at, str) else (expires_at or now)
    if record_expiry.tzinfo is None:
        record_expiry = record_expiry.replace(tzinfo=timezone.utc)

    if now > record_expiry:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Verification token has expired. Please request a new verification code.",
        )

    user = await db["users"].find_one({"email": clean_email})
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User account not found.")

    if data.current_password and not verify_password(data.current_password, user.get("password_hash", "")):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect.")

    await db["users"].update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": hash_password(data.new_password)}}
    )
    await db["email_verifications"].delete_one({"id": record["id"]})

    await log_action(db, user["id"], "password_change", "user", user["id"])

    return {
        "status": "success",
        "message": "Password changed successfully! Please continue with your updated credentials.",
    }


# =====================================================================
# REGISTRATION ENDPOINTS (MongoDB Atlas Direct)
# =====================================================================

async def _verify_email_token_or_fail(db, email: str, token: str | None) -> None:
    clean_email = email.lower().strip()
    if not token:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Email verification required. Please verify your email address using the 6-digit code.",
        )

    now = datetime.now(timezone.utc)
    record = await db["email_verifications"].find_one({
        "email": clean_email,
        "purpose": "registration",
        "verification_token": token,
        "is_verified": True,
    })

    if not record:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Email verification is missing or invalid. Please verify your email address.",
        )

    expires_at = record.get("expires_at")
    record_expiry = datetime.fromisoformat(expires_at) if isinstance(expires_at, str) else (expires_at or now)
    if record_expiry.tzinfo is None:
        record_expiry = record_expiry.replace(tzinfo=timezone.utc)

    if now > record_expiry:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Email verification session expired. Please verify your email again.",
        )

    await db["email_verifications"].delete_one({"id": record["id"]})


@router.post("/register/customer", status_code=201)
async def register_customer(data: CustomerRegister, db = Depends(get_mongo_db)):
    clean_email = data.email.lower().strip()

    if await _email_taken(db, clean_email):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email is already registered. Please sign in.")

    _validate_strong_password(data.password)
    await _verify_email_token_or_fail(db, clean_email, data.verification_token)

    next_id = await MongoDBManager.get_next_id("users")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    user_doc = {
        "id": next_id,
        "full_name": data.full_name.strip(),
        "email": clean_email,
        "phone": data.phone.strip() if data.phone else None,
        "password_hash": hash_password(data.password),
        "role": "customer",
        "is_active": True,
        "created_at": now_str,
    }
    await db["users"].insert_one(user_doc)

    await log_action(db, next_id, "register_customer", "user", next_id)

    # Return safe User dict (excluding password_hash)
    return {
        "id": user_doc["id"],
        "full_name": user_doc["full_name"],
        "email": user_doc["email"],
        "phone": user_doc["phone"],
        "role": user_doc["role"],
        "is_active": user_doc["is_active"],
        "created_at": user_doc["created_at"],
        "pharmacy": None,
    }


@router.post("/register/pharmacy", status_code=201)
async def register_pharmacy(
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    password: str = Form(...),
    verification_token: str = Form(...),
    pharmacy_name: str = Form(...),
    drug_license_no: str = Form(...),
    address: str = Form(...),
    city: str = Form(...),
    state: str = Form("Karnataka"),
    district: str = Form("Bengaluru Urban"),
    pincode: str = Form(""),
    pharmacy_reg_no: str = Form(""),
    issuing_authority: str = Form("State Drugs Control Department"),
    pharmacy_type: str = Form("Retail Pharmacy"),
    license_valid_until: str = Form(""),
    latitude: float = Form(12.9716),
    longitude: float = Form(77.5946),
    contact_phone: str = Form(...),
    license_document: UploadFile = File(None),
    db = Depends(get_mongo_db),
):
    def _to_str(val, fallback=""):
        if hasattr(val, "default"):
            return str(val.default)
        return str(val) if val is not None else fallback

    clean_email = email.lower().strip()
    clean_full_name = _to_str(full_name, "").strip()
    if len(clean_full_name) < 2 or re.fullmatch(r"[\d\s\-_.]+", clean_full_name) or not re.search(r"[A-Za-z\u00C0-\u024F\u0900-\u0D7F]", clean_full_name):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Pharmacy owner full name must contain letters and cannot be numbers only.",
        )

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", clean_email):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Please enter a valid email address.",
        )

    clean_phone = re.sub(r"[\s\-\(\)]", "", _to_str(phone, "").strip())
    clean_contact_phone = re.sub(r"[\s\-\(\)]", "", _to_str(contact_phone, "").strip())
    if not re.fullmatch(r"^\+?\d{10,15}$", clean_phone):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Please enter a valid 10-digit mobile number.",
        )
    if clean_phone.startswith("+91") and not re.fullmatch(r"\+91[6-9]\d{9}", clean_phone):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Please enter a valid 10-digit Indian mobile number after +91.",
        )
    if re.fullmatch(r"\d{10}", clean_phone) and not re.fullmatch(r"[6-9]\d{9}", clean_phone):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Please enter a valid 10-digit Indian mobile number.",
        )

    lat_val = float(latitude.default if hasattr(latitude, "default") else latitude)
    lng_val = float(longitude.default if hasattr(longitude, "default") else longitude)
    state_val = _to_str(state, "Karnataka").strip()
    district_val = _to_str(district, "Bengaluru Urban").strip()
    pincode_val = _to_str(pincode, "").strip() or None
    reg_no_val = _to_str(pharmacy_reg_no, "").strip() or None
    auth_val = _to_str(issuing_authority, "State Drugs Control Department").strip() or None
    type_val = _to_str(pharmacy_type, "Retail Pharmacy").strip() or "Retail Pharmacy"
    valid_until_str = _to_str(license_valid_until, "").strip()

    if await _email_taken(db, clean_email):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email address is already registered.")

    normalized_dl = drug_license_no.strip().upper()
    existing_pharmacy = await db["pharmacies"].find_one({"drug_license_no": normalized_dl})
    if existing_pharmacy:
        raise HTTPException(status.HTTP_409_CONFLICT, "This Drug Licence number is already registered.")

    _validate_strong_password(password)
    await _verify_email_token_or_fail(db, clean_email, verification_token)

    # Process mandatory statutory document upload into durable MongoDB GridFS
    if not license_document or not getattr(license_document, "filename", None):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Government-issued drug licence document upload is mandatory.",
        )

    filename = sanitize_filename(license_document.filename)
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Invalid file type '{ext}'. Only PDF, JPG, and PNG documents are allowed.",
        )

    try:
        content = await license_document.read()
        if len(content) == 0:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Uploaded drug licence document is empty.",
            )
        if len(content) > MAX_DOC_SIZE_BYTES:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "Drug licence document exceeds the 10 MB size limit.",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Failed to read license document: {str(e)}",
        )

    user_id = await MongoDBManager.get_next_id("users")
    pharmacy_id = await MongoDBManager.get_next_id("pharmacies")
    storage_meta = await save_license_document(
        db=db,
        file_bytes=content,
        filename=filename,
        content_type=getattr(license_document, "content_type", None) or get_media_type(filename),
        pharmacy_id=pharmacy_id,
        drug_license_no=normalized_dl,
    )
    doc_path = f"gridfs://{storage_meta['license_doc_file_id']}"
    doc_original_name = storage_meta["license_doc_name"]
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    user_doc = {
        "id": user_id,
        "full_name": clean_full_name,
        "email": clean_email,
        "phone": clean_phone,
        "password_hash": hash_password(password),
        "role": "pharmacy_owner",
        "is_active": True,
        "created_at": now_str,
    }
    await db["users"].insert_one(user_doc)

    pharmacy_doc = {
        "id": pharmacy_id,
        "owner_id": user_id,
        "name": pharmacy_name.strip(),
        "drug_license_no": normalized_dl,
        "address": address.strip(),
        "city": city.strip(),
        "state": state_val,
        "district": district_val,
        "pincode": pincode_val,
        "pharmacy_reg_no": reg_no_val,
        "issuing_authority": auth_val,
        "pharmacy_type": type_val,
        "license_valid_until": valid_until_str or None,
        "license_doc_path": doc_path,
        "license_doc_name": doc_original_name,
        **storage_meta,
        "latitude": lat_val,
        "longitude": lng_val,
        "contact_phone": clean_contact_phone or clean_phone,
        "supplier_lead_time_days": 3,
        "status": "pending_verification",
        "verification_history": [
            {
                "status": "pending_verification",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "action": "application_submitted",
                "notes": "Email address verified via OTP. Government license documents submitted for state drug control review.",
            }
        ],
        "created_at": now_str,
    }
    await db["pharmacies"].insert_one(pharmacy_doc)

    await log_action(
        db,
        user_id,
        "register_pharmacy",
        "pharmacy",
        pharmacy_id,
        {"status": "pending_verification", "drug_license_no": normalized_dl},
    )

    return {
        "status": "success",
        "message": "Your pharmacy registration has been submitted successfully. Your email is verified, and your license documents are pending admin verification.",
        "pharmacy_id": pharmacy_id,
        "pharmacy_name": pharmacy_name.strip(),
        "drug_license_no": normalized_dl,
        "verification_status": "pending_verification",
    }


# =====================================================================
# PHARMACY LOOKUP & DOCUMENTS (MongoDB Atlas)
# =====================================================================

@router.get("/pharmacy-status")
async def check_pharmacy_status(query: str = Query(..., min_length=3), db = Depends(get_mongo_db)):
    clean_query = query.strip()
    # Match on drug_license_no, contact_phone, or owner user's email
    pharmacy = await db["pharmacies"].find_one({
        "$or": [
            {"drug_license_no": {"$regex": f"^{re.escape(clean_query)}$", "$options": "i"}},
            {"contact_phone": clean_query},
        ]
    })

    if not pharmacy:
        matched_user = await db["users"].find_one({"email": clean_query.lower()})
        if matched_user:
            pharmacy = await db["pharmacies"].find_one({"owner_id": matched_user["id"]})

    if not pharmacy:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "No pharmacy application found with this email, drug license number, or phone number.",
        )

    has_doc = has_persistent_or_local_doc(pharmacy)
    doc_missing = bool((pharmacy.get("license_doc_name") or pharmacy.get("license_doc_path")) and not has_doc)

    return {
        "pharmacy_id": pharmacy.get("id"),
        "name": pharmacy.get("name"),
        "drug_license_no": pharmacy.get("drug_license_no"),
        "city": pharmacy.get("city"),
        "status": pharmacy.get("status"),
        "rejection_reason": pharmacy.get("rejection_reason"),
        "admin_notes": pharmacy.get("admin_notes"),
        "has_document": has_doc,
        "doc_missing_from_storage": doc_missing,
        "license_doc_name": pharmacy.get("license_doc_name"),
        "document_url": f"/api/auth/pharmacies/{pharmacy.get('id')}/document" if has_doc else None,
        "license_valid_until": pharmacy.get("license_valid_until"),
        "submitted_at": pharmacy.get("created_at"),
        "verified_at": pharmacy.get("verified_at"),
        "history": normalize_history(pharmacy.get("verification_history")),
    }


@router.get("/pharmacies/{pharmacy_id}/document")
async def get_pharmacy_document(
    pharmacy_id: int,
    download: bool = Query(False),
    db = Depends(get_mongo_db),
    current_user: UserProxy = Depends(get_current_user),
):
    pharmacy = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not pharmacy:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pharmacy record not found")

    is_admin = (current_user.role in ADMIN_ROLES) or (str(current_user.role).lower() in ("admin", "state_admin"))
    is_owner = pharmacy.get("owner_id") == current_user.id or pharmacy.get("user_id") == current_user.id
    if not (is_admin or is_owner):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission to access this licence document")

    doc_result = await read_license_document(db, pharmacy)
    if not doc_result:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "License document not found in persistent storage. Please upload the document again.",
        )

    file_bytes, filename, media_type = doc_result
    disposition = "attachment" if download else "inline"
    encoded_name = quote(filename)

    return Response(
        content=file_bytes,
        media_type=media_type,
        headers={
            "Content-Disposition": f"{disposition}; filename=\"{filename}\"; filename*=UTF-8''{encoded_name}",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/pharmacies/{pharmacy_id}/resubmit-document")
async def resubmit_pharmacy_document(
    pharmacy_id: int,
    license_document: UploadFile = File(...),
    notes: str = Form(""),
    db = Depends(get_mongo_db),
):
    pharmacy = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not pharmacy:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pharmacy record not found")

    if not hasattr(license_document, "filename") or not license_document.filename:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A valid document file must be uploaded.")

    filename = sanitize_filename(license_document.filename)
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Invalid file type '{ext}'. Only PDF, JPG, and PNG documents are allowed.",
        )

    try:
        content = await license_document.read()
        if len(content) == 0:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Uploaded licence document is empty.")
        if len(content) > MAX_DOC_SIZE_BYTES:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Drug licence document exceeds the 10 MB size limit.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            f"Failed to read license document: {str(e)}",
        )

    storage_meta = await save_license_document(
        db=db,
        file_bytes=content,
        filename=filename,
        content_type=getattr(license_document, "content_type", None) or get_media_type(filename),
        pharmacy_id=pharmacy_id,
        drug_license_no=pharmacy.get("drug_license_no"),
    )

    now = datetime.now(timezone.utc)
    old_status = pharmacy.get("status")
    new_doc_path = f"gridfs://{storage_meta['license_doc_file_id']}"

    # Preserve previously submitted document metadata in previous_documents
    prev_docs = list(pharmacy.get("previous_documents") or [])
    if pharmacy.get("license_doc_name") or pharmacy.get("license_doc_gridfs_id") or pharmacy.get("license_doc_path"):
        prev_docs.append({
            "filename": pharmacy.get("license_doc_name"),
            "license_doc_file_id": pharmacy.get("license_doc_file_id"),
            "license_doc_gridfs_id": pharmacy.get("license_doc_gridfs_id"),
            "license_doc_storage": pharmacy.get("license_doc_storage"),
            "license_doc_path": pharmacy.get("license_doc_path"),
            "uploaded_at": pharmacy.get("license_doc_uploaded_at") or pharmacy.get("created_at"),
        })

    clean_notes = notes.strip() if notes else "Updated licence document submitted by applicant for review."
    history = normalize_history(pharmacy.get("verification_history"))
    history.append({
        "from_status": old_status,
        "to_status": "under_review",
        "timestamp": now.isoformat(),
        "action": "document_resubmitted",
        "filename": filename,
        "notes": clean_notes,
    })

    await db["pharmacies"].update_one(
        {"id": pharmacy_id},
        {"$set": {
            "license_doc_path": new_doc_path,
            **storage_meta,
            "previous_documents": prev_docs,
            "last_resubmission_notes": clean_notes,
            "last_resubmitted_at": now.isoformat(),
            "status": "under_review",
            "verification_history": history,
        }}
    )

    # Notify system admins
    admin_cursor = db["users"].find({"role": {"$in": ["admin", "STATE_ADMIN", "state_admin"]}})
    async for adm in admin_cursor:
        notif_id = await MongoDBManager.get_next_id("notifications")
        await db["notifications"].insert_one({
            "id": notif_id,
            "user_id": adm["id"],
            "panel": "admin",
            "category": "verification",
            "title": "Updated Pharmacy Licence Document Submitted",
            "message": f"Pharmacy '{pharmacy.get('name')}' (DL: {pharmacy.get('drug_license_no')}) has resubmitted updated documents. Notes: {notes or 'No notes provided'}",
            "link_url": "/admin/verification",
            "is_read": 0,
            "created_at": now.strftime("%Y-%m-%d %H:%M:%S.%f")
        })

    await log_action(db, pharmacy.get("owner_id"), "resubmit_document", "pharmacy", pharmacy_id)

    return {
        "status": "success",
        "message": "Updated licence document submitted successfully. Application is now under active regulatory review.",
        "pharmacy": {
            "id": pharmacy_id,
            "name": pharmacy.get("name"),
            "status": "under_review",
            "license_doc_name": filename,
            "has_document": True,
        }
    }


# =====================================================================
# INIT ADMIN & LOGIN (MongoDB Atlas Direct)
# =====================================================================

@router.post("/init-admin", status_code=201)
async def initialize_state_admin(data: InitAdminRequest, db = Depends(get_mongo_db)):
    existing_admin = await db["users"].find_one({"role": {"$in": ["STATE_ADMIN", "state_admin"]}})
    if existing_admin:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            f"Initial State Admin account has already been provisioned ({existing_admin.get('email')}). Admin initialization endpoint is permanently locked.",
        )

    clean_email = data.email.lower().strip()
    _validate_strong_password(data.password)

    user = await db["users"].find_one({"email": clean_email})
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    if user:
        await db["users"].update_one(
            {"id": user["id"]},
            {"$set": {
                "full_name": data.full_name.strip(),
                "password_hash": hash_password(data.password),
                "role": "STATE_ADMIN",
                "is_active": True,
                "phone": data.phone.strip() if data.phone else user.get("phone")
            }}
        )
        user_id = user["id"]
    else:
        user_id = await MongoDBManager.get_next_id("users")
        user_doc = {
            "id": user_id,
            "full_name": data.full_name.strip(),
            "email": clean_email,
            "phone": data.phone.strip() if data.phone else None,
            "password_hash": hash_password(data.password),
            "role": "STATE_ADMIN",
            "is_active": True,
            "created_at": now_str,
        }
        await db["users"].insert_one(user_doc)

    await log_action(db, user_id, "init_state_admin", "user", user_id)

    return {
        "status": "success",
        "message": "Initial State Admin account created successfully. You can now log in through the Admin Login page.",
        "user": {
            "id": user_id,
            "full_name": data.full_name.strip(),
            "email": clean_email,
            "role": "STATE_ADMIN",
        },
    }


@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db = Depends(get_mongo_db)):
    raw_ident = (getattr(data, "username", None) or data.email or "").strip()
    clean_ident = raw_ident.lower()

    # 1. Fast indexed lookup by exact email first (avoids full collection scan regex on 99% of logins)
    user = await db["users"].find_one({"email": clean_ident})
    if not user:
        user = await db["users"].find_one({
            "$or": [
                {"full_name": {"$regex": f"^{re.escape(raw_ident)}$", "$options": "i"}},
                {"email": {"$regex": f"^{re.escape(clean_ident)}@", "$options": "i"}},
                {"phone": raw_ident},
            ]
        })

    # 2. If not found and MongoDB is connected, also check SQLite medicine.db
    if not user:
        try:
            from app.db.session import SessionLocal
            from app.models.models import User as SqliteUser
            s = SessionLocal()
            try:
                row = s.query(SqliteUser).filter(
                    (SqliteUser.email.ilike(clean_ident)) | (SqliteUser.full_name.ilike(raw_ident))
                ).first()
                if row:
                    user = {
                        "id": row.id,
                        "full_name": row.full_name,
                        "email": row.email.lower().strip(),
                        "phone": row.phone,
                        "password_hash": row.password_hash,
                        "role": row.role,
                        "is_active": row.is_active,
                        "created_at": row.created_at.strftime("%Y-%m-%d %H:%M:%S.%f") if row.created_at else None,
                    }
                    if MongoDBManager.is_connected:
                        try:
                            await db["users"].update_one({"id": row.id}, {"$set": user}, upsert=True)
                        except Exception:
                            pass
            finally:
                s.close()
        except Exception:
            pass

    pw_ok = bool(
        user
        and user.get("is_active", True)
        and await asyncio.to_thread(verify_password, data.password, user.get("password_hash", ""))
    )
    if not pw_ok:
        asyncio.create_task(log_action(db, user["id"] if user else None, "login_failed", "user", user["id"] if user else None))
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")

    # Validate selected login portal against the user's actual database role
    requested_portal = (data.portal or data.role or "").strip().lower()
    if requested_portal:
        actual_role = str(user.get("role") or "").strip()
        actual_lower = actual_role.lower()

        if actual_lower == "customer":
            actual_role_label, actual_portal_label, canonical_portal = "Customer", "Customer Portal", "customer"
        elif actual_lower == "pharmacy_owner":
            actual_role_label, actual_portal_label, canonical_portal = "Pharmacy Owner", "Pharmacy Portal", "pharmacy"
        elif actual_lower in ("admin", "state_admin"):
            actual_role_label, actual_portal_label, canonical_portal = "State Admin", "Admin Portal", "admin"
        else:
            actual_role_label, actual_portal_label, canonical_portal = actual_role, "Authorized Portal", actual_lower

        portal_aliases = {
            "customer": "customer",
            "pharmacy": "pharmacy",
            "pharmacy_owner": "pharmacy",
            "admin": "admin",
            "state_admin": "admin",
        }
        normalized_requested = portal_aliases.get(requested_portal, requested_portal)
        if normalized_requested != canonical_portal:
            await log_action(
                db,
                user["id"],
                "login_role_mismatch",
                "user",
                user["id"],
                {"selected_portal": requested_portal, "actual_role": actual_role},
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": "ROLE_PORTAL_MISMATCH",
                    "actual_role": actual_role,
                    "selected_portal": requested_portal,
                    "correct_portal": canonical_portal,
                    "message": f"Account Role Mismatch: This account is registered as a {actual_role_label}. Please select the {actual_portal_label} to continue.",
                },
            )

    user_pharmacy = None
    if user.get("role") == "pharmacy_owner":
        user_pharmacy = await db["pharmacies"].find_one({"owner_id": user["id"]})
        if not user_pharmacy:
            # Check SQLite for pharmacy record if not found
            try:
                from app.db.session import SessionLocal
                from app.models.models import Pharmacy as SqlitePharmacy
                s = SessionLocal()
                try:
                    p_row = s.query(SqlitePharmacy).filter(SqlitePharmacy.owner_id == user["id"]).first()
                    if p_row:
                        user_pharmacy = {
                            "id": p_row.id,
                            "owner_id": p_row.owner_id,
                            "name": p_row.name,
                            "drug_license_no": p_row.drug_license_no,
                            "address": p_row.address,
                            "city": p_row.city,
                            "state": p_row.state,
                            "district": p_row.district,
                            "pincode": p_row.pincode,
                            "pharmacy_reg_no": p_row.pharmacy_reg_no,
                            "issuing_authority": p_row.issuing_authority,
                            "pharmacy_type": p_row.pharmacy_type,
                            "license_valid_until": p_row.license_valid_until.strftime("%Y-%m-%d") if p_row.license_valid_until else None,
                            "license_doc_path": p_row.license_doc_path,
                            "license_doc_name": p_row.license_doc_name,
                            "latitude": p_row.latitude,
                            "longitude": p_row.longitude,
                            "contact_phone": p_row.contact_phone,
                            "status": p_row.status,
                            "rejection_reason": p_row.rejection_reason,
                            "admin_notes": p_row.admin_notes,
                            "created_at": p_row.created_at.strftime("%Y-%m-%d %H:%M:%S.%f") if p_row.created_at else None,
                        }
                        if MongoDBManager.is_connected:
                            try:
                                await db["pharmacies"].update_one({"id": p_row.id}, {"$set": user_pharmacy}, upsert=True)
                            except Exception:
                                pass
                finally:
                    s.close()
            except Exception:
                pass

        if not user_pharmacy:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "No pharmacy profile associated with this account.")

        ph_status = user_pharmacy.get("status")
        if ph_status not in ("approved", "verified"):
            status_labels = {
                "pending_verification": "Pending Verification",
                "pending": "Pending Verification",
                "under_review": "Under Review by State Admin",
                "rejected": "Application Rejected",
                "additional_docs_required": "Additional Documents Required",
                "suspended": "Account Suspended",
            }
            display_status = status_labels.get(ph_status, str(ph_status).replace("_", " ").title())

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": "PHARMACY_NOT_APPROVED",
                    "status": ph_status,
                    "display_status": display_status,
                    "pharmacy_name": user_pharmacy.get("name"),
                    "drug_license_no": user_pharmacy.get("drug_license_no"),
                    "rejection_reason": user_pharmacy.get("rejection_reason"),
                    "admin_notes": user_pharmacy.get("admin_notes"),
                    "message": f"Pharmacy login is locked. Current status: {display_status}. Dashboard access is granted only after state regulatory admin reviews and approves your government drug licence documents.",
                },
            )

    asyncio.create_task(log_action(db, user["id"], "login", "user", user["id"]))
    safe_user = {
        "id": user["id"],
        "full_name": user.get("full_name"),
        "email": user.get("email"),
        "phone": user.get("phone"),
        "role": user.get("role"),
        "is_active": user.get("is_active", True),
        "created_at": user.get("created_at"),
        "pharmacy": _format_pharmacy_out(user_pharmacy),
    }
    return TokenResponse(
        access_token=create_access_token(user["id"], user["role"]),
        role=user["role"],
        pharmacy_status=user_pharmacy.get("status") if user_pharmacy else None,
        pharmacy_id=user_pharmacy.get("id") if user_pharmacy else None,
        user=safe_user,
    )


@router.get("/me")
async def me(user: UserProxy = Depends(get_current_user), db = Depends(get_mongo_db)):
    pharmacy_doc = None
    if user.role == "pharmacy_owner":
        pharmacy_doc = await db["pharmacies"].find_one({"owner_id": user.id})

    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.get("created_at"),
        "pharmacy": _format_pharmacy_out(pharmacy_doc),
    }


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=20)


@router.patch("/me")
async def update_me(
    data: ProfileUpdateRequest,
    user: UserProxy = Depends(get_current_user),
    db = Depends(get_mongo_db),
):
    clean_name = data.full_name.strip()
    clean_phone = re.sub(r"[\s\-\(\)]", "", data.phone.strip()) if data.phone and data.phone.strip() else None

    await db["users"].update_one(
        {"id": user.id},
        {"$set": {"full_name": clean_name, "phone": clean_phone}},
    )
    await log_action(db, user.id, "update_profile", "user", user.id)

    pharmacy_doc = None
    if user.role == "pharmacy_owner":
        pharmacy_doc = await db["pharmacies"].find_one({"owner_id": user.id})

    return {
        "id": user.id,
        "full_name": clean_name,
        "email": user.email,
        "phone": clean_phone,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.get("created_at"),
        "pharmacy": _format_pharmacy_out(pharmacy_doc),
    }
