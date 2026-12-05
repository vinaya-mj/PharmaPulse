from datetime import date

from pydantic import BaseModel, Field


class MedicineCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    brand: str = Field(default="Generic", min_length=1, max_length=150)
    generic_name: str | None = Field(default=None, max_length=150)
    composition: str | None = Field(default=None, max_length=300)
    category: str | None = Field(default="General", max_length=80)
    dosage_form: str | None = Field(default="Tablet", max_length=50)
    strength: str | None = Field(default="Standard", max_length=50)
    requires_prescription: bool = True
    cold_chain: bool = False
    transferable: bool = True


class BatchCreate(BaseModel):
    medicine_id: int | None = None
    medicine_name: str | None = Field(default=None, max_length=150)
    brand: str | None = Field(default=None, max_length=150)
    generic_name: str | None = Field(default=None, max_length=150)
    composition: str | None = Field(default=None, max_length=300)
    category: str | None = Field(default="General", max_length=80)
    dosage_form: str | None = Field(default="Tablet", max_length=50)
    strength: str | None = Field(default="Standard", max_length=50)
    requires_prescription: bool = True
    cold_chain: bool = False
    transferable: bool = True

    batch_number: str = Field(min_length=1, max_length=60)
    manufacturer: str = Field(default="Standard Pharma Labs", min_length=1, max_length=150)
    quantity: int = Field(ge=0, le=1_000_000)
    manufacturing_date: date | None = None
    expiry_date: date
    purchase_price: float = Field(ge=0, le=1_000_000)
    selling_price: float = Field(ge=0, le=1_000_000)


class BatchUpdate(BaseModel):
    quantity: int | None = Field(default=None, ge=0, le=1_000_000)
    purchase_price: float | None = Field(default=None, ge=0, le=1_000_000)
    selling_price: float | None = Field(default=None, ge=0, le=1_000_000)
    note: str | None = Field(default=None, max_length=300)


class SaleIn(BaseModel):
    quantity: int = Field(gt=0, le=100_000)


class RequestCreate(BaseModel):
    pharmacy_id: int
    medicine_id: int
    quantity: int = Field(ge=1, le=100)


class RequestUpdate(BaseModel):
    status: str = Field(pattern="^(confirmed|unavailable)$")
    pharmacy_note: str | None = Field(default=None, max_length=300)
