from datetime import date, timedelta

from app.db.session import SessionLocal
from app.models import MedicineBatch
from tests.conftest import login

PW = "Strong123"
MED = {"name": "Paracetamol", "brand": "Dolo", "composition": "Paracetamol 650mg", "category": "Analgesic",
       "strength": "650mg", "requires_prescription": False}


def iso(days):
    return (date.today() + timedelta(days=days)).isoformat()


def make_owner(client, email="ravi@test.com", lic="KA-MNG-12345", lat=12.9141, lng=74.8560, verify=True):
    r = client.post("/api/auth/register/pharmacy", json={
        "full_name": "Ravi S", "email": email, "password": PW, "pharmacy_name": "City Meds " + lic,
        "drug_license_no": lic, "address": "MG Road, Mangaluru", "city": "Mangaluru",
        "latitude": lat, "longitude": lng, "contact_phone": "9123456780"})
    pid = r.json()["pharmacy"]["id"]
    if verify:
        admin = login(client, "admin@test.com", "Admin1234")
        client.post(f"/api/admin/pharmacies/{pid}/verify", json={"approve": True}, headers=admin)
    return login(client, email, PW), pid


def make_customer(client, email="asha@test.com"):
    client.post("/api/auth/register/customer", json={"full_name": "Asha K", "email": email, "password": PW})
    return login(client, email, PW)


def add_batch(client, h, med_id, number="B1", qty=100, days=200):
    return client.post("/api/inventory/batches", headers=h, json={
        "medicine_id": med_id, "batch_number": number, "manufacturer": "Micro Labs", "quantity": qty,
        "expiry_date": iso(days), "purchase_price": 10, "selling_price": 15})


def setup(client):
    h, pid = make_owner(client)
    med = client.post("/api/medicines", json=MED, headers=h).json()
    return h, pid, med["id"]


def test_unverified_pharmacy_cannot_manage_stock(client):
    h, _ = make_owner(client, verify=False)
    assert client.get("/api/inventory/batches", headers=h).status_code == 403
    assert client.post("/api/medicines", json=MED, headers=h).status_code == 403


def test_add_batch_and_list_with_expiry_status(client):
    h, _, mid = setup(client)
    assert add_batch(client, h, mid, "OK1", days=200).status_code == 201
    add_batch(client, h, mid, "SOON1", days=10)
    items = client.get("/api/inventory/batches", headers=h).json()["items"]
    status = {i["batch_number"]: i["expiry_status"] for i in items}
    assert status == {"OK1": "ok", "SOON1": "expiring_soon"}
    assert items[0]["batch_number"] == "SOON1"  # sorted by nearest expiry
    only = client.get("/api/inventory/batches?status=expiring_soon", headers=h).json()
    assert only["total"] == 1


def test_expired_batch_rejected_and_duplicate_rejected(client):
    h, _, mid = setup(client)
    assert add_batch(client, h, mid, "OLD", days=-5).status_code == 422
    assert add_batch(client, h, mid, "B1").status_code == 201
    assert add_batch(client, h, mid, "B1").status_code == 409


def test_sale_reduces_stock_and_is_logged(client):
    h, _, mid = setup(client)
    bid = add_batch(client, h, mid, qty=50).json()["id"]
    r = client.post(f"/api/inventory/batches/{bid}/sale", json={"quantity": 20}, headers=h)
    assert r.json()["quantity"] == 30
    assert client.post(f"/api/inventory/batches/{bid}/sale", json={"quantity": 31}, headers=h).status_code == 409
    types = [t["type"] for t in client.get(f"/api/inventory/batches/{bid}/history", headers=h).json()]
    assert types == ["sale", "purchase"]


def _expire(batch_id):
    with SessionLocal() as db:
        b = db.get(MedicineBatch, batch_id)
        b.expiry_date = date.today() - timedelta(days=3)
        db.commit()


def test_expired_batch_cannot_be_sold_and_is_tracked_separately(client):
    h, _, mid = setup(client)
    bid = add_batch(client, h, mid, qty=40).json()["id"]
    _expire(bid)
    assert client.post(f"/api/inventory/batches/{bid}/sale", json={"quantity": 1}, headers=h).status_code == 409
    exp = client.get("/api/inventory/expired", headers=h).json()
    assert len(exp["items"]) == 1 and exp["estimated_loss_value"] == 400.0
    assert client.get("/api/inventory/alerts", headers=h).json()["expired"][0]["id"] == bid
    w = client.post(f"/api/inventory/batches/{bid}/write-off", headers=h).json()
    assert w["quantity"] == 0


def test_cannot_write_off_valid_batch(client):
    h, _, mid = setup(client)
    bid = add_batch(client, h, mid).json()["id"]
    assert client.post(f"/api/inventory/batches/{bid}/write-off", headers=h).status_code == 409


def test_alerts_low_stock_and_expiring(client):
    h, _, mid = setup(client)
    add_batch(client, h, mid, "A", qty=5, days=15)
    a = client.get("/api/inventory/alerts?low_stock_threshold=20", headers=h).json()
    assert len(a["expiring_soon"]) == 1 and a["low_stock"][0]["usable_quantity"] == 5


def test_owner_cannot_touch_other_pharmacy_batch(client):
    h1, _, mid = setup(client)
    bid = add_batch(client, h1, mid).json()["id"]
    h2, _ = make_owner(client, "other@test.com", "KA-UDU-99999")
    assert client.patch(f"/api/inventory/batches/{bid}", json={"quantity": 1}, headers=h2).status_code == 404


def test_customer_cannot_access_inventory(client):
    c = make_customer(client)
    assert client.get("/api/inventory/batches", headers=c).status_code == 403


def test_customer_search_hides_expired_and_unverified(client):
    h, _, mid = setup(client)
    good = add_batch(client, h, mid, "GOOD", qty=10).json()["id"]
    bad = add_batch(client, h, mid, "BAD", qty=500).json()["id"]
    _expire(bad)
    h2, _ = make_owner(client, "pend@test.com", "KA-PEND-11111", verify=False)  # unverified, no access
    c = make_customer(client)
    res = client.get("/api/search/medicines?q=dolo&lat=12.91&lng=74.85", headers=c).json()
    pharm = res["results"][0]["pharmacies"]
    assert len(pharm) == 1 and pharm[0]["available_quantity"] == 10   # expired 500 not counted
    assert pharm[0]["distance_km"] is not None and "indicative" in res["notice"]
    assert "password" not in str(res)
    assert good


def test_search_returns_nothing_when_only_expired(client):
    h, _, mid = setup(client)
    _expire(add_batch(client, h, mid).json()["id"])
    c = make_customer(client)
    assert client.get("/api/search/medicines?q=paracetamol", headers=c).json()["results"] == []


def test_customer_request_flow(client):
    h, pid, mid = setup(client)
    add_batch(client, h, mid)
    c = make_customer(client)
    r = client.post("/api/requests", json={"pharmacy_id": pid, "medicine_id": mid, "quantity": 2}, headers=c)
    assert r.status_code == 201 and r.json()["status"] == "pending"
    rid = r.json()["id"]
    assert client.get("/api/requests/incoming", headers=h).json()[0]["id"] == rid
    assert client.patch(f"/api/requests/{rid}", json={"status": "confirmed"}, headers=h).json()["status"] == "confirmed"
    assert client.get("/api/requests/mine", headers=c).json()[0]["status"] == "confirmed"
    assert client.post(f"/api/requests/{rid}/cancel", headers=c).status_code == 409


def test_request_to_unverified_pharmacy_fails(client):
    _, pid = make_owner(client, verify=False)
    c = make_customer(client)
    r = client.post("/api/requests", json={"pharmacy_id": pid, "medicine_id": 1, "quantity": 1}, headers=c)
    assert r.status_code == 404
