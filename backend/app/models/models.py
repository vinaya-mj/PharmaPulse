"""All 14 database tables for the system.

Status/role/risk values are stored as plain strings and validated in the
schemas/services layer so the same code works on SQLite and PostgreSQL.
"""
from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


ROLES = ("customer", "pharmacy_owner", "admin", "state_admin", "STATE_ADMIN")
PHARMACY_STATUSES = (
    "pending_verification",
    "under_review",
    "approved",
    "rejected",
    "additional_docs_required",
    "suspended",
    "pending",   # backward compatibility
    "verified",  # backward compatibility
)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    pharmacy: Mapped["Pharmacy | None"] = relationship("Pharmacy", back_populates="owner", uselist=False, foreign_keys="[Pharmacy.owner_id]")


class Pharmacy(Base):
    __tablename__ = "pharmacies"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    name: Mapped[str] = mapped_column(String(150))
    drug_license_no: Mapped[str] = mapped_column(String(60), unique=True)
    address: Mapped[str] = mapped_column(String(300))
    city: Mapped[str] = mapped_column(String(80))
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    pincode: Mapped[str | None] = mapped_column(String(20), nullable=True)
    pharmacy_reg_no: Mapped[str | None] = mapped_column(String(100), nullable=True)
    issuing_authority: Mapped[str | None] = mapped_column(String(200), nullable=True)
    pharmacy_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    license_valid_until: Mapped[date | None] = mapped_column(Date, nullable=True)
    license_doc_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    license_doc_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, default=12.9716)
    longitude: Mapped[float] = mapped_column(Float, default=77.5946)
    contact_phone: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(30), default="pending_verification", index=True)
    rejection_reason: Mapped[str | None] = mapped_column(String(300), nullable=True)
    admin_notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    verification_history: Mapped[list | None] = mapped_column(JSON, default=list, nullable=True)
    supplier_lead_time_days: Mapped[int] = mapped_column(Integer, default=3)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    owner: Mapped[User] = relationship("User", back_populates="pharmacy", foreign_keys=[owner_id])


class Medicine(Base):
    __tablename__ = "medicines"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(150), index=True)
    brand: Mapped[str] = mapped_column(String(150), index=True)
    composition: Mapped[str] = mapped_column(String(300), index=True)
    category: Mapped[str] = mapped_column(String(80))
    strength: Mapped[str] = mapped_column(String(50))
    requires_prescription: Mapped[bool] = mapped_column(Boolean, default=True)
    cold_chain: Mapped[bool] = mapped_column(Boolean, default=False)
    transferable: Mapped[bool] = mapped_column(Boolean, default=True)  # False for scheduled drugs


class MedicineBatch(Base):
    __tablename__ = "medicine_batches"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    batch_number: Mapped[str] = mapped_column(String(60))
    manufacturer: Mapped[str] = mapped_column(String(150))
    quantity: Mapped[int] = mapped_column(Integer)
    expiry_date: Mapped[date] = mapped_column(Date, index=True)
    purchase_price: Mapped[float] = mapped_column(Float)
    selling_price: Mapped[float] = mapped_column(Float)
    is_recalled: Mapped[bool] = mapped_column(Boolean, default=False)
    recall_reason: Mapped[str | None] = mapped_column(String(300), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"
    id: Mapped[int] = mapped_column(primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id"), index=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    txn_type: Mapped[str] = mapped_column(String(20))  # purchase, sale, adjustment, expired_writeoff, transfer
    quantity_change: Mapped[int] = mapped_column(Integer)
    note: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class SalesHistory(Base):
    __tablename__ = "sales_history"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    sale_date: Mapped[date] = mapped_column(Date, index=True)
    quantity_sold: Mapped[int] = mapped_column(Integer)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False)


class CustomerRequest(Base):
    __tablename__ = "customer_requests"
    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"))
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, confirmed, collected, unavailable, cancelled
    pharmacy_note: Mapped[str | None] = mapped_column(String(300), nullable=True)
    reservation_code: Mapped[str | None] = mapped_column(String(40), nullable=True, index=True)
    qr_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    unit_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    collected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DemandForecast(Base):
    __tablename__ = "demand_forecasts"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    horizon_days: Mapped[int] = mapped_column(Integer)  # 7, 15, 30
    predicted_demand: Mapped[float] = mapped_column(Float)
    model_name: Mapped[str] = mapped_column(String(60))
    mae: Mapped[float | None] = mapped_column(Float, nullable=True)
    rmse: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_synthetic_basis: Mapped[bool] = mapped_column(Boolean, default=False)
    limitation_note: Mapped[str | None] = mapped_column(String(300), nullable=True)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ShortagePrediction(Base):
    __tablename__ = "shortage_predictions"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    current_stock: Mapped[int] = mapped_column(Integer)
    predicted_demand_lead_time: Mapped[float] = mapped_column(Float)
    risk_level: Mapped[str] = mapped_column(String(10))  # Low, Medium, High
    recommended_reorder_qty: Mapped[int] = mapped_column(Integer, default=0)
    reasons: Mapped[list] = mapped_column(JSON, default=list)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ExpiryRiskPrediction(Base):
    __tablename__ = "expiry_risk_predictions"
    id: Mapped[int] = mapped_column(primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id"), index=True)
    days_to_expiry: Mapped[int] = mapped_column(Integer)
    expected_unsold_qty: Mapped[int] = mapped_column(Integer)
    risk_level: Mapped[str] = mapped_column(String(10))
    recommended_action: Mapped[str] = mapped_column(String(300))
    reasons: Mapped[list] = mapped_column(JSON, default=list)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class StockTransferRequest(Base):
    __tablename__ = "stock_transfer_requests"
    id: Mapped[int] = mapped_column(primary_key=True)
    from_pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    to_pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id"))
    quantity: Mapped[int] = mapped_column(Integer)
    distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(25), default="recommended")
    # recommended -> sender_approved/rejected -> receiver_approved/rejected -> compliance_checked -> completed
    compliance_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    history: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    category: Mapped[str] = mapped_column(String(30))  # expiry, low_stock, shortage, transfer, system, reservation, etc.
    panel: Mapped[str | None] = mapped_column(String(30), nullable=True, default=None, index=True)  # customer, pharmacy, admin, prediction
    link_url: Mapped[str | None] = mapped_column(String(200), nullable=True, default=None)
    title: Mapped[str] = mapped_column(String(150))
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    email_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class InvoiceUpload(Base):
    __tablename__ = "invoice_uploads"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    stored_filename: Mapped[str] = mapped_column(String(255))
    original_filename: Mapped[str] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(20), default="uploaded")  # uploaded, extracted, confirmed, discarded
    extracted_data: Mapped[list | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(80), index=True)
    entity: Mapped[str | None] = mapped_column(String(60), nullable=True)
    entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    details: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class EmailVerification(Base):
    __tablename__ = "email_verifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), index=True)
    otp_hash: Mapped[str] = mapped_column(String(255))
    purpose: Mapped[str] = mapped_column(String(50), default="registration")  # registration, password_reset
    verification_token: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class RestockSubscription(Base):
    __tablename__ = "restock_subscriptions"
    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    notified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class StockReconciliation(Base):
    __tablename__ = "stock_reconciliations"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("medicine_batches.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    system_quantity: Mapped[int] = mapped_column(Integer)
    physical_quantity: Mapped[int] = mapped_column(Integer)
    variance: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str | None] = mapped_column(String(300), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft, reconciled
    performed_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    reconciled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    pharmacy_id: Mapped[int] = mapped_column(ForeignKey("pharmacies.id"), index=True)
    po_number: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    supplier_name: Mapped[str] = mapped_column(String(150))
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, ordered, received, cancelled
    total_amount: Mapped[float] = mapped_column(Float, default=0.0)
    notes: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    ordered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    received_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class PurchaseOrderItem(Base):
    __tablename__ = "purchase_order_items"
    id: Mapped[int] = mapped_column(primary_key=True)
    po_id: Mapped[int] = mapped_column(ForeignKey("purchase_orders.id"), index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    quantity: Mapped[int] = mapped_column(Integer)
    unit_price: Mapped[float] = mapped_column(Float)
    batch_number: Mapped[str | None] = mapped_column(String(60), nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)


class MedicineRecall(Base):
    __tablename__ = "medicine_recalls"
    id: Mapped[int] = mapped_column(primary_key=True)
    recall_code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), index=True)
    batch_number: Mapped[str] = mapped_column(String(60), index=True)  # specific batch or "ALL"
    reason: Mapped[str] = mapped_column(String(300))
    severity: Mapped[str] = mapped_column(String(20), default="Critical")  # Critical, High, Moderate
    status: Mapped[str] = mapped_column(String(20), default="active")  # active, resolved
    issued_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    affected_pharmacies_count: Mapped[int] = mapped_column(Integer, default=0)
    affected_units_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ChatConversation(Base):
    __tablename__ = "chat_conversations"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    panel: Mapped[str] = mapped_column(String(30), index=True)  # customer, pharmacy, prediction, admin
    messages: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class SupportTicket(Base):
    __tablename__ = "support_tickets"
    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_id: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), index=True)
    category: Mapped[str] = mapped_column(String(80))
    subject: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="open")  # open, in_progress, resolved, closed
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


