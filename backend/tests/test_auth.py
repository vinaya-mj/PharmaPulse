from tests.conftest import login

CUSTOMER = {"full_name": "Asha K", "email": "asha@test.com", "phone": "9876543210", "password": "Strong123"}
PHARMACY = {**{"full_name": "Ravi S", "email": "ravi@test.com", "phone": "9123456780", "password": "Strong123"},
            "pharmacy_name": "City Meds", "drug_license_no": "KA-MNG-12345",
            "address": "MG Road, Mangaluru", "city": "Mangaluru",
            "latitude": 12.9141, "longitude": 74.8560, "contact_phone": "9123456780"}


def test_register_and_login_customer(client):
    r = client.post("/api/auth/register/customer", json=CUSTOMER)
    assert r.status_code == 201
    assert "password" not in r.text and "password_hash" not in r.text
    h = login(client, CUSTOMER["email"], CUSTOMER["password"])
    assert client.get("/api/auth/me", headers=h).json()["role"] == "customer"


def test_weak_password_rejected(client):
    r = client.post("/api/auth/register/customer", json={**CUSTOMER, "password": "short"})
    assert r.status_code == 422


def test_duplicate_email_rejected(client):
    client.post("/api/auth/register/customer", json=CUSTOMER)
    assert client.post("/api/auth/register/customer", json=CUSTOMER).status_code == 409


def test_wrong_password_and_unknown_user_same_error(client):
    client.post("/api/auth/register/customer", json=CUSTOMER)
    a = client.post("/api/auth/login", json={"email": CUSTOMER["email"], "password": "Wrong1234"})
    b = client.post("/api/auth/login", json={"email": "nobody@test.com", "password": "Wrong1234"})
    assert a.status_code == b.status_code == 401 and a.json() == b.json()


def test_protected_routes_need_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/admin/users").status_code == 401


def test_role_guard_blocks_non_admin(client):
    client.post("/api/auth/register/customer", json=CUSTOMER)
    h = login(client, CUSTOMER["email"], CUSTOMER["password"])
    assert client.get("/api/admin/users", headers=h).status_code == 403


def test_pharmacy_registration_pending_then_admin_verifies(client):
    r = client.post("/api/auth/register/pharmacy", json=PHARMACY)
    assert r.status_code == 201 and r.json()["pharmacy"]["status"] == "pending"
    pid = r.json()["pharmacy"]["id"]
    admin = login(client, "admin@test.com", "Admin1234")
    assert len(client.get("/api/admin/pharmacies?status=pending", headers=admin).json()) == 1
    assert client.post(f"/api/admin/pharmacies/{pid}/verify", json={"approve": False}, headers=admin).status_code == 422
    v = client.post(f"/api/admin/pharmacies/{pid}/verify", json={"approve": True}, headers=admin)
    assert v.json()["status"] == "verified"


def test_audit_log_records_actions(client):
    client.post("/api/auth/register/customer", json=CUSTOMER)
    admin = login(client, "admin@test.com", "Admin1234")
    actions = [x["action"] for x in client.get("/api/admin/audit-logs", headers=admin).json()]
    assert "register_customer" in actions


def test_deactivated_user_cannot_login(client):
    uid = client.post("/api/auth/register/customer", json=CUSTOMER).json()["id"]
    admin = login(client, "admin@test.com", "Admin1234")
    client.patch(f"/api/admin/users/{uid}/active", json={"is_active": False}, headers=admin)
    r = client.post("/api/auth/login", json={"email": CUSTOMER["email"], "password": CUSTOMER["password"]})
    assert r.status_code == 401
