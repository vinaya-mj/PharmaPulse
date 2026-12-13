import re
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def _check_password(v: str) -> str:
    if len(v) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if not re.search(r"[A-Z]", v):
        raise ValueError("Password must contain at least one uppercase letter (A-Z)")
    if not re.search(r"[a-z]", v):
        raise ValueError("Password must contain at least one lowercase letter (a-z)")
    if not re.search(r"\d", v):
        raise ValueError("Password must contain at least one number (0-9)")
    if not re.search(r"[^A-Za-z0-9]", v):
        raise ValueError("Password must contain at least one special character (!@#$%^&*...)")
    return v


class SendOTPRequest(BaseModel):
    email: EmailStr
    purpose: str = Field(default="registration", pattern="^(registration|reverification|password_reset|password_change)$")


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
    purpose: str = Field(default="registration", pattern="^(registration|reverification|password_reset|password_change)$")


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    verification_token: str = Field(min_length=10)
    new_password: str

    _pw = field_validator("new_password")(_check_password)


class ChangePasswordRequest(BaseModel):
    email: EmailStr
    current_password: str | None = None
    verification_token: str = Field(min_length=10)
    new_password: str

    _pw = field_validator("new_password")(_check_password)


class AdminUserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, pattern=r"^\+?\d{10,15}$")
    password: str
    role: str = Field(pattern="^(customer|pharmacy_owner|admin|state_admin|STATE_ADMIN)$")

    _pw = field_validator("password")(_check_password)


class InitAdminRequest(BaseModel):
    full_name: str = Field(default="State Drugs Controller", min_length=2, max_length=120)
    email: EmailStr
    password: str
    phone: str | None = None
    setup_key: str | None = None

    _pw = field_validator("password")(_check_password)



class CustomerRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, pattern=r"^\+?\d{10,15}$")
    password: str
    verification_token: str | None = None  # Validated on backend against verified email

    @field_validator("full_name", mode="before")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        cleaned = str(v or "").strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters long")
        if re.fullmatch(r"[\d\s\-_.]+", cleaned) or not re.search(r"[A-Za-z\u00C0-\u024F\u0900-\u0D7F]", cleaned):
            raise ValueError("Full name must contain letters and cannot be numbers only")
        return cleaned

    @field_validator("phone", mode="before")
    @classmethod
    def clean_phone_number(cls, v: str | None) -> str | None:
        if not v:
            return None
        cleaned = re.sub(r"[\s\-\(\)]", "", str(v).strip())
        if not cleaned:
            return None
        if cleaned.startswith("+91") and not re.fullmatch(r"\+91[6-9]\d{9}", cleaned):
            raise ValueError("Please enter a valid 10-digit Indian mobile number after +91")
        if re.fullmatch(r"\d{10}", cleaned) and not re.fullmatch(r"[6-9]\d{9}", cleaned):
            raise ValueError("Please enter a valid 10-digit Indian mobile number")
        return cleaned

    _pw = field_validator("password")(_check_password)


class PharmacyRegister(CustomerRegister):
    pharmacy_name: str = Field(min_length=2, max_length=150)
    drug_license_no: str = Field(min_length=5, max_length=60)
    address: str = Field(min_length=5, max_length=300)
    city: str = Field(min_length=2, max_length=80)
    state: str | None = Field(default="Karnataka", max_length=100)
    district: str | None = Field(default="Bengaluru Urban", max_length=100)
    pincode: str | None = Field(default=None, max_length=20)
    pharmacy_reg_no: str | None = Field(default=None, max_length=100)
    issuing_authority: str | None = Field(default=None, max_length=200)
    pharmacy_type: str | None = Field(default="Retail Pharmacy", max_length=50)
    license_valid_until: date | None = None
    latitude: float = Field(default=12.9716, ge=-90, le=90)
    longitude: float = Field(default=77.5946, ge=-180, le=180)
    contact_phone: str = Field(pattern=r"^\+?\d{10,15}$")


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)
    username: str | None = None
    role: str | None = None
    portal: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    pharmacy_status: str | None = None
    pharmacy_id: int | None = None
    user: dict | None = None


class PharmacyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    drug_license_no: str
    address: str
    city: str
    state: str | None = None
    district: str | None = None
    pincode: str | None = None
    pharmacy_reg_no: str | None = None
    issuing_authority: str | None = None
    pharmacy_type: str | None = None
    license_valid_until: date | None = None
    license_doc_name: str | None = None
    has_license_doc: bool = False
    latitude: float
    longitude: float
    contact_phone: str
    status: str
    rejection_reason: str | None = None
    admin_notes: str | None = None
    verified_at: datetime | None = None
    verified_by_id: int | None = None
    verification_history: list | None = None
    created_at: datetime | None = None


class UserOut(BaseModel):
    """Never includes password_hash."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    full_name: str
    email: EmailStr
    phone: str | None
    role: str
    is_active: bool
    created_at: datetime
    pharmacy: PharmacyOut | None = None


class VerifyPharmacy(BaseModel):
    status: str | None = None  # approved, rejected, under_review, additional_docs_required, suspended
    approve: bool | None = None  # backward compatibility
    reason: str | None = Field(default=None, max_length=500)
    admin_notes: str | None = Field(default=None, max_length=500)


class ActiveToggle(BaseModel):
    is_active: bool
