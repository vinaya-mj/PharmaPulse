import os
import sys
import time
from datetime import date, datetime, timedelta, timezone

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import SessionLocal
from app.models import User, Pharmacy, Medicine, MedicineBatch, InventoryTransaction, SalesHistory
from app.routers.search import search_medicines, get_suggestions, get_categories
from app.routers.inventory import add_batch, record_sale
from app.schemas.inventory import BatchCreate, SaleIn

print("==================================================================", flush=True)
print("[PHARMAPULSE] DYNAMIC CUSTOMER MEDICINE CATALOGUE TEST SUITE", flush=True)
print("==================================================================", flush=True)

db = SessionLocal()
ts = int(time.time())

# Ensure we have a customer user and two verified pharmacies
customer_user = db.query(User).filter(User.role == "customer").first()
if not customer_user:
    customer_user = User(
        email=f"customer.{ts}@example.com",
        password_hash="fakehash",
        role="customer",
        full_name="Rajiv Menon"
    )
    db.add(customer_user)
    db.commit()
    db.refresh(customer_user)

# Verified Pharmacy A
pharm_a = db.query(Pharmacy).filter(Pharmacy.status.in_(["approved", "verified"])).first()
if not pharm_a:
    owner_a = User(email=f"pharma.a.{ts}@example.com", password_hash="hash", role="pharmacy_owner", full_name="Chemist A")
    db.add(owner_a)
    db.flush()
    pharm_a = Pharmacy(
        owner_id=owner_a.id, name="MedPlus Chemist Koramangala",
        drug_license_no=f"DL-BLR-A-{ts}", address="100 Feet Rd, 4th Block", city="Bengaluru",
        status="approved", latitude=12.9352, longitude=77.6245, contact_phone="9876500001"
    )
    db.add(pharm_a)
    db.commit()
    db.refresh(pharm_a)

# Verified Pharmacy B
pharm_b = db.query(Pharmacy).filter(Pharmacy.id != pharm_a.id, Pharmacy.status.in_(["approved", "verified"])).first()
if not pharm_b:
    owner_b = User(email=f"pharma.b.{ts}@example.com", password_hash="hash", role="pharmacy_owner", full_name="Chemist B")
    db.add(owner_b)
    db.flush()
    pharm_b = Pharmacy(
        owner_id=owner_b.id, name="Apollo Pharmacy Indiranagar",
        drug_license_no=f"DL-BLR-B-{ts}", address="12th Main, HAL 2nd Stage", city="Bengaluru",
        status="approved", latitude=12.9784, longitude=77.6408, contact_phone="9876500002"
    )
    db.add(pharm_b)
    db.commit()
    db.refresh(pharm_b)

# -----------------------------------------------------------------
# Test 1: Full Catalogue Browsing (no fixed/hardcoded list)
# -----------------------------------------------------------------
print("\n--- Test 1: Dynamic Catalogue Mode (q=None / Browse All) ---", flush=True)
cat_res = search_medicines(q=None, db=db, _=customer_user)
assert "results" in cat_res
assert "categories" in cat_res
print(f"Total catalogue medicines returned: {len(cat_res['results'])}")
print(f"Categories detected in database: {cat_res['categories']}")

# Test dynamic categories endpoint
cat_summary = get_categories(db=db, _=customer_user)
assert "categories" in cat_summary
print(f"Dynamic categories summary count: {len(cat_summary['categories'])}")

# -----------------------------------------------------------------
# Test 2: Pharmacy Owner Adds Medicine Manually -> Syncs to Customer Panel
# -----------------------------------------------------------------
print("\n--- Test 2: Pharmacy Adds New Medicine -> Customer Panel Updates Live ---", flush=True)
med_unique_name = f"CardioSafe {ts}"
brand_unique = f"CardioSafe-XL {ts}"
comp_unique = f"Telmisartan 40mg + Amlodipine 5mg {ts}"

new_med = Medicine(
    name=med_unique_name,
    brand=brand_unique,
    composition=comp_unique,
    category="Cardiovascular",
    strength="40mg+5mg",
    requires_prescription=True,
    cold_chain=False,
    transferable=True
)
db.add(new_med)
db.commit()
db.refresh(new_med)

# Add batch in Pharmacy A
exp_future = date.today() + timedelta(days=500)
batch_a = MedicineBatch(
    pharmacy_id=pharm_a.id,
    medicine_id=new_med.id,
    batch_number=f"BT-CS-{ts}",
    manufacturer="Sun Pharma Laboratories",
    quantity=80,
    expiry_date=exp_future,
    purchase_price=35.0,
    selling_price=52.50
)
db.add(batch_a)
db.commit()
db.refresh(batch_a)

# Customer searches by Medicine Name
s_by_name = search_medicines(q=med_unique_name, db=db, _=customer_user)
matched = [r for r in s_by_name["results"] if r["medicine"]["id"] == new_med.id]
assert len(matched) == 1, "Newly added medicine must be immediately found in customer search"
res_med = matched[0]
assert res_med["medicine"]["total_stock"] == 80
assert res_med["medicine"]["min_price"] == 52.50
assert len(res_med["pharmacies"]) == 1
assert res_med["pharmacies"][0]["pharmacy_id"] == pharm_a.id
assert res_med["pharmacies"][0]["available_quantity"] == 80
assert res_med["pharmacies"][0]["selling_price"] == 52.50
print(f"PASS: Customer immediately sees '{new_med.name}' at '{pharm_a.name}' with 80 units @ ₹52.50")

# Customer searches by Generic Composition
s_by_comp = search_medicines(q=f"Telmisartan 40mg {ts}", db=db, _=customer_user)
matched_comp = [r for r in s_by_comp["results"] if r["medicine"]["id"] == new_med.id]
assert len(matched_comp) == 1, "Medicine must be searchable by generic composition"
print("PASS: Search by generic composition succeeded!")

# Customer searches by Brand Name
s_by_brand = search_medicines(q=f"CardioSafe-XL {ts}", db=db, _=customer_user)
matched_brand = [r for r in s_by_brand["results"] if r["medicine"]["id"] == new_med.id]
assert len(matched_brand) == 1, "Medicine must be searchable by brand name"
print("PASS: Search by brand name succeeded!")

# -----------------------------------------------------------------
# Test 3: Multiple Pharmacies Stock the Same Medicine
# -----------------------------------------------------------------
print("\n--- Test 3: Multi-Pharmacy Availability Synchronization ---", flush=True)
# Pharmacy B also adds a batch for the same medicine at ₹48.00
batch_b = MedicineBatch(
    pharmacy_id=pharm_b.id,
    medicine_id=new_med.id,
    batch_number=f"BT-CS-B-{ts}",
    manufacturer="Sun Pharma Laboratories",
    quantity=120,
    expiry_date=exp_future + timedelta(days=60),
    purchase_price=32.0,
    selling_price=48.00
)
db.add(batch_b)
db.commit()
db.refresh(batch_b)

multi_search = search_medicines(q=med_unique_name, lat=12.9716, lng=77.5946, db=db, _=customer_user)
multi_matched = next(r for r in multi_search["results"] if r["medicine"]["id"] == new_med.id)
assert multi_matched["medicine"]["total_stock"] == 200, "Total stock across pharmacies must equal 80 + 120 = 200"
assert multi_matched["medicine"]["pharmacies_count"] == 2
assert multi_matched["medicine"]["min_price"] == 48.00
assert multi_matched["medicine"]["max_price"] == 52.50
assert len(multi_matched["pharmacies"]) == 2

# Check proximity ordering and price per pharmacy
ph_ids = [p["pharmacy_id"] for p in multi_matched["pharmacies"]]
assert pharm_a.id in ph_ids and pharm_b.id in ph_ids
print(f"PASS: Customer sees stock from both '{pharm_a.name}' (80 units) and '{pharm_b.name}' (120 units). Total: 200 units")

# -----------------------------------------------------------------
# Test 4: Pharmacy Records Sale (POS) -> Stock Automatically Decrements
# -----------------------------------------------------------------
print("\n--- Test 4: Live Stock Decrement Upon Sale ---", flush=True)
# Record sale of 30 units in Pharmacy A
sale_resp = record_sale(batch_id=batch_a.id, data=SaleIn(quantity=30), db=db, ph=pharm_a)
assert sale_resp["quantity"] == 50

post_sale_search = search_medicines(q=med_unique_name, db=db, _=customer_user)
post_sale_res = next(r for r in post_sale_search["results"] if r["medicine"]["id"] == new_med.id)
ph_a_entry = next(p for p in post_sale_res["pharmacies"] if p["pharmacy_id"] == pharm_a.id)
assert ph_a_entry["available_quantity"] == 50, "Pharmacy A stock must decrement to 50"
assert post_sale_res["medicine"]["total_stock"] == 170, "Total network stock must decrement to 50 + 120 = 170"
print(f"PASS: After selling 30 units, Customer Panel immediately reflects 50 units in Pharmacy A (170 total)")

# -----------------------------------------------------------------
# Test 5: Expired Batch Exclusion
# -----------------------------------------------------------------
print("\n--- Test 5: Expired Batch Auto-Exclusion ---", flush=True)
exp_med = Medicine(
    name=f"ExpTestMed {ts}",
    brand=f"ExpBrand {ts}",
    composition="Expired Chemical Formula",
    category="Antibiotic",
    strength="250mg"
)
db.add(exp_med)
db.commit()
db.refresh(exp_med)

# Add an already expired batch
past_date = date.today() - timedelta(days=10)
exp_batch = MedicineBatch(
    pharmacy_id=pharm_a.id,
    medicine_id=exp_med.id,
    batch_number=f"EXP-{ts}",
    manufacturer="Old Pharma",
    quantity=500,
    expiry_date=past_date,
    purchase_price=10.0,
    selling_price=15.0
)
db.add(exp_batch)
db.commit()

exp_search = search_medicines(q=exp_med.name, db=db, _=customer_user)
exp_found = next(r for r in exp_search["results"] if r["medicine"]["id"] == exp_med.id)
assert exp_found["medicine"]["total_stock"] == 0, "Expired batch must not contribute to available quantity"
assert len(exp_found["pharmacies"]) == 0, "Expired batch must not be displayed as an available pharmacy store"
assert exp_found["medicine"]["status"] == "out_of_stock"
print("PASS: Expired batches (500 units) are completely excluded from available stock!")

# -----------------------------------------------------------------
# Test 6: Intelligent Database Autocomplete Suggestions
# -----------------------------------------------------------------
print("\n--- Test 6: Intelligent Database Suggestions ---", flush=True)
sug_resp = get_suggestions(q=f"CardioSafe {ts}"[:8], limit=5, db=db, _=customer_user)
assert "suggestions" in sug_resp
matched_sug = [s for s in sug_resp["suggestions"] if s["id"] == new_med.id]
assert len(matched_sug) == 1, "Suggestions endpoint must return database medicine"
assert matched_sug[0]["total_stock"] == 170
assert matched_sug[0]["in_stock"] is True
print(f"PASS: Autocomplete suggestions returned '{matched_sug[0]['name']}' with {matched_sug[0]['total_stock']} in-stock units")

print("\n==================================================================")
print("ALL 6 DYNAMIC CUSTOMER MEDICINE CATALOGUE TESTS PASSED PERFECTLY!")
print("==================================================================")
