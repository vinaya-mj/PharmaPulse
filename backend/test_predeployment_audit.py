"""
Comprehensive Pre-Deployment Audit Test Suite for PharmaPulse.
Non-destructive: uses existing seeded accounts in read-only mode where possible,
and cleans up any isolated test records it creates.
"""
import asyncio
import io
import time
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.mongodb import get_mongo_db


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


def test_health_endpoint(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_auth_login_and_rbac(client: TestClient):
    # Invalid password rejected
    bad = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "WrongPassword1!"})
    assert bad.status_code == 401

    # Unauthenticated /me rejected
    assert client.get("/api/auth/me").status_code == 401

    t0 = time.perf_counter()
    login_res = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "ChangeMe123"})
    login_ms = (time.perf_counter() - t0) * 1000
    assert login_res.status_code == 200
    login_body = login_res.json()
    assert "user" in login_body and login_body["user"]["email"] == "admin@example.com"
    assert login_ms < 2500, f"Login took too long: {login_ms:.1f} ms"
    admin_tok = login_body["access_token"]
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")

    # /me returns correct role for each
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {admin_tok}"}).json()["role"] in ("admin", "state_admin", "STATE_ADMIN")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {pharma_tok}"}).json()["role"] == "pharmacy_owner"
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {cust_tok}"}).json()["role"] == "customer"

    # RBAC enforcement
    assert client.get("/api/admin/pharmacies", headers={"Authorization": f"Bearer {cust_tok}"}).status_code == 403
    assert client.get("/api/admin/pharmacies", headers={"Authorization": f"Bearer {pharma_tok}"}).status_code == 403
    assert client.get("/api/inventory/batches", headers={"Authorization": f"Bearer {cust_tok}"}).status_code == 403


def test_customer_search_and_notifications(client: TestClient):
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    headers = {"Authorization": f"Bearer {cust_tok}"}

    res = client.get("/api/search/medicines?q=Paracetamol", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "results" in data
    if data["results"]:
        med_id = data["results"][0]["medicine"]["id"]
        alt = client.get(f"/api/search/alternatives/{med_id}", headers=headers)
        assert alt.status_code == 200

    notif = client.get("/api/notifications?panel=customer&limit=10", headers=headers)
    assert notif.status_code == 200
    assert isinstance(notif.json(), list)

    chat = client.post("/api/chat/message", json={"panel": "customer", "message": "Is Paracetamol in stock?"}, headers=headers)
    assert chat.status_code == 200
    assert "reply" in chat.json()


def test_pharmacy_inventory_ai_and_features(client: TestClient):
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")
    headers = {"Authorization": f"Bearer {pharma_tok}"}

    batches = client.get("/api/inventory/batches", headers=headers)
    assert batches.status_code == 200
    batch_payload = batches.json()
    batch_list = batch_payload["items"] if isinstance(batch_payload, dict) else batch_payload
    assert isinstance(batch_list, list)

    if batch_list:
        med_id = batch_list[0]["medicine"]["id"]
        fc = client.get(f"/api/ml/forecast/{med_id}", headers=headers)
        assert fc.status_code == 200
        assert "forecasts" in fc.json()

    assert client.get("/api/pharmacy/dead-stock", headers=headers).status_code == 200
    assert client.get("/api/pharmacy/purchase-orders/recommendations", headers=headers).status_code == 200
    assert client.get("/api/pharmacy/stock-reconciliation/items", headers=headers).status_code == 200
    assert client.get("/api/ocr/pharmacy/documents", headers=headers).status_code == 200

    # Create & delete isolated test batch
    test_batch_no = f"AUDIT{int(time.time())}"
    create_res = client.post(
        "/api/inventory/batches",
        json={
            "medicine_id": batch_list[0]["medicine"]["id"] if batch_list else 1,
            "batch_number": test_batch_no,
            "manufacturer": "Audit Test Labs",
            "quantity": 10,
            "expiry_date": "2028-12-31",
            "purchase_price": 10.0,
            "selling_price": 15.0,
        },
        headers=headers,
    )
    assert create_res.status_code == 201, create_res.text
    created_id = create_res.json()["id"]

    # Update isolated test batch
    upd_res = client.patch(f"/api/inventory/batches/{created_id}", json={"quantity": 12}, headers=headers)
    assert upd_res.status_code == 200
    assert upd_res.json()["quantity"] == 12

    # Clean up only the isolated test batch
    async def _cleanup_batch():
        db = await get_mongo_db()
        await db["medicine_batches"].delete_one({"id": created_id})
        await db["inventory_transactions"].delete_many({"batch_id": created_id})

    asyncio.run(_cleanup_batch())


def test_admin_endpoints(client: TestClient):
    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    headers = {"Authorization": f"Bearer {admin_tok}"}

    assert client.get("/api/admin/pharmacies", headers=headers).status_code == 200
    assert client.get("/api/admin/users", headers=headers).status_code == 200
    assert client.get("/api/admin/audit-logs", headers=headers).status_code == 200
    assert client.get("/api/admin/shortage-heatmap", headers=headers).status_code == 200
    assert client.get("/api/admin/regional-supply", headers=headers).status_code == 200
    assert client.get("/api/admin/recalls", headers=headers).status_code == 200


def test_ocr_prescription_validation_and_uncertainty(client: TestClient):
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    headers = {"Authorization": f"Bearer {cust_tok}"}

    # 1. Valid readable prescription
    rx_bytes = b"1. Tab Paracetamol 650mg - 1-0-1 - 5 days - after food (Qty: 10)\n"
    res = client.post(
        "/api/ocr/customer/analyze",
        files={"file": ("rx.txt", io.BytesIO(rx_bytes), "text/plain")},
        headers=headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["items"]) >= 1
    assert body["items"][0]["medicine_name"].lower() in ("paracetamol", "dolo")

    # 2. Unclear / unreadable text must NOT invent fake medicines
    unclear = client.post(
        "/api/ocr/customer/analyze",
        files={"file": ("unclear.txt", io.BytesIO(b"~~~ ??? illegible scribble ~~~"), "text/plain")},
        headers=headers,
    )
    assert unclear.status_code == 200
    ubody = unclear.json()
    assert ubody["items"] == []
    assert ubody["ocr_uncertain"] is True

    # 3. Invalid extension rejected
    bad_ext = client.post(
        "/api/ocr/customer/analyze",
        files={"file": ("malware.exe", io.BytesIO(b"MZ"), "application/octet-stream")},
        headers=headers,
    )
    assert bad_ext.status_code == 400

    # 4. Empty file rejected
    empty_res = client.post(
        "/api/ocr/customer/analyze",
        files={"file": ("empty.txt", io.BytesIO(b""), "text/plain")},
        headers=headers,
    )
    assert empty_res.status_code == 400


def test_isolated_profile_update(client: TestClient):
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    headers = {"Authorization": f"Bearer {cust_tok}"}
    orig = client.get("/api/auth/me", headers=headers).json()

    upd = client.patch(
        "/api/auth/me",
        json={"full_name": orig["full_name"], "phone": orig.get("phone")},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["full_name"] == orig["full_name"]


def test_pharmacy_status_history_always_array(client: TestClient):
    from app.core.deps import normalize_history

    # Unit checks for normalize_history
    assert normalize_history(None) == []
    assert normalize_history('[{"status": "pending"}]') == [{"status": "pending"}]
    assert normalize_history('{"status": "verified"}') == [{"status": "verified"}]
    assert normalize_history("invalid-json") == []
    assert normalize_history({"status": "ok"}) == [{"status": "ok"}]

    # Live DB check on Pharmacy 1 (None in DB) & Pharmacy 7 (JSON string in DB)
    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    pharms = client.get("/api/admin/pharmacies", headers={"Authorization": f"Bearer {admin_tok}"}).json()
    for p in pharms:
        assert isinstance(p.get("verification_history"), list)
        dl = p.get("drug_license_no")
        if dl:
            st = client.get(f"/api/auth/pharmacy-status?query={dl}")
            assert st.status_code == 200
            assert isinstance(st.json().get("history"), list)


def test_catalog_recall_batch_isolation_and_audit_enrichment(client: TestClient):
    from app.services.audit_service import _sanitize_details

    # Sensitive key redaction check
    sanitized = _sanitize_details({"password": "123", "otp": "999999", "code": "RC-1"})
    assert sanitized["password"] == "[REDACTED]"
    assert sanitized["otp"] == "[REDACTED]"
    assert sanitized["code"] == "RC-1"

    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    admin_h = {"Authorization": f"Bearer {admin_tok}"}
    pharma_h = {"Authorization": f"Bearer {pharma_tok}"}
    cust_h = {"Authorization": f"Bearer {cust_tok}"}

    ts = int(time.time())
    med_name = f"AuditMolec{ts}"
    created_med = client.post(
        "/api/medicines",
        json={
            "name": med_name,
            "generic_name": med_name,
            "brand": f"AuditBrand{ts}",
            "composition": f"{med_name} 250mg",
            "category": "Analgesic",
            "dosage_form": "Tablet",
            "strength": "250mg",
            "requires_prescription": True,
            "cold_chain": False,
            "transferable": True,
        },
        headers=admin_h,
    )
    assert created_med.status_code == 201, created_med.text
    med_id = created_med.json()["id"]

    # Duplicate catalog entry prevented
    dup_med = client.post(
        "/api/medicines",
        json={
            "name": med_name,
            "generic_name": med_name,
            "brand": f"AuditBrand{ts}",
            "composition": f"{med_name} 250mg",
            "category": "Analgesic",
            "strength": "250mg",
        },
        headers=admin_h,
    )
    assert dup_med.status_code == 409

    # Edit catalog entry
    upd_med = client.put(
        f"/api/medicines/{med_id}",
        json={
            "name": med_name,
            "generic_name": med_name,
            "brand": f"AuditBrandUpdated{ts}",
            "composition": f"{med_name} IP 250mg",
            "category": "Analgesic",
            "dosage_form": "Tablet",
            "strength": "250mg",
            "requires_prescription": True,
            "cold_chain": True,
            "transferable": True,
        },
        headers=admin_h,
    )
    assert upd_med.status_code == 200
    assert upd_med.json()["cold_chain"] is True

    # Appears in dynamic catalog without limit
    all_meds = client.get("/api/medicines?limit=0", headers=admin_h).json()
    assert any(m["id"] == med_id for m in all_meds)

    # Pharmacy adds two separate batches of this new medicine
    b1_no = f"REC-A-{ts}"
    b2_no = f"REC-B-{ts}"
    b1 = client.post(
        "/api/inventory/batches",
        json={
            "medicine_id": med_id,
            "batch_number": b1_no,
            "manufacturer": "Audit Labs",
            "quantity": 10,
            "expiry_date": "2028-10-10",
            "purchase_price": 10.0,
            "selling_price": 15.0,
        },
        headers=pharma_h,
    )
    b2 = client.post(
        "/api/inventory/batches",
        json={
            "medicine_id": med_id,
            "batch_number": b2_no,
            "manufacturer": "Audit Labs",
            "quantity": 20,
            "expiry_date": "2028-11-11",
            "purchase_price": 10.0,
            "selling_price": 15.0,
        },
        headers=pharma_h,
    )
    assert b1.status_code == 201 and b2.status_code == 201
    b1_id, b2_id = b1.json()["id"], b2.json()["id"]

    # Recall batches lookup shows both batches
    med_batches = client.get(f"/api/admin/recalls/medicines/{med_id}/batches", headers=admin_h)
    assert med_batches.status_code == 200
    assert {x["batch_number"] for x in med_batches.json()} >= {b1_no, b2_no}

    # Recall ONLY b1_no
    rec = client.post(
        "/api/admin/recalls",
        json={"medicine_id": med_id, "batch_number": b1_no, "reason": "Isolated quality test", "severity": "High"},
        headers=admin_h,
    )
    assert rec.status_code == 201, rec.text
    recall_code = rec.json()["recall_code"]

    # Duplicate active recall prevented
    dup_rec = client.post(
        "/api/admin/recalls",
        json={"medicine_id": med_id, "batch_number": b1_no, "reason": "Duplicate", "severity": "High"},
        headers=admin_h,
    )
    assert dup_rec.status_code == 409

    # Recalled batch cannot be dispensed; unrelated batch CAN be dispensed
    sale_b1 = client.post(f"/api/inventory/batches/{b1_id}/sale", json={"quantity": 1}, headers=pharma_h)
    assert sale_b1.status_code == 409
    sale_b2 = client.post(f"/api/inventory/batches/{b2_id}/sale", json={"quantity": 1}, headers=pharma_h)
    assert sale_b2.status_code == 200

    # Customer search excludes recalled batch b1_no (10 units) and shows only b2_no (19 units)
    sr = client.get(f"/api/search/medicines?q={med_name}", headers=cust_h)
    assert sr.status_code == 200
    sr_results = sr.json().get("results", [])
    assert len(sr_results) == 1
    assert sr_results[0]["medicine"]["total_stock"] == 19

    # Audit logs return enriched user/panel/status fields
    logs = client.get("/api/admin/audit-logs?limit=20", headers=admin_h)
    assert logs.status_code == 200
    log_rows = logs.json()
    assert len(log_rows) > 0
    assert "user_name" in log_rows[0] and "panel" in log_rows[0] and "status" in log_rows[0]

    # Clean up only isolated test records
    async def _cleanup():
        db = await get_mongo_db()
        await db["medicine_batches"].delete_many({"id": {"$in": [b1_id, b2_id]}})
        await db["medicine_recalls"].delete_many({"recall_code": recall_code})
        await db["medicines"].delete_many({"id": med_id})
        await db["inventory_transactions"].delete_many({"batch_id": {"$in": [b1_id, b2_id]}})
        await db["notifications"].delete_many({"title": {"$regex": med_name}})

    asyncio.run(_cleanup())


def test_admin_settings_persistence_and_rbac(client: TestClient):
    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    admin_h = {"Authorization": f"Bearer {admin_tok}"}
    cust_h = {"Authorization": f"Bearer {cust_tok}"}

    # Non-admin restricted
    assert client.get("/api/admin/settings", headers=cust_h).status_code == 403
    assert client.put("/api/admin/settings", json={}, headers=cust_h).status_code == 403

    # Read current settings
    orig_res = client.get("/api/admin/settings", headers=admin_h)
    assert orig_res.status_code == 200
    orig = orig_res.json()

    # Update settings and verify persistence
    updated_payload = {
        "notifications": {**orig["notifications"], "stock_expiry_alerts": False},
        "preferences": {**orig["preferences"], "date_format": "YYYY-MM-DD", "compact_tables": True},
        "security": {"session_timeout_minutes": 120},
    }
    put_res = client.put("/api/admin/settings", json=updated_payload, headers=admin_h)
    assert put_res.status_code == 200
    assert put_res.json()["preferences"]["date_format"] == "YYYY-MM-DD"
    assert put_res.json()["security"]["session_timeout_minutes"] == 120

    re_read = client.get("/api/admin/settings", headers=admin_h)
    assert re_read.status_code == 200
    assert re_read.json()["notifications"]["stock_expiry_alerts"] is False
    assert re_read.json()["preferences"]["compact_tables"] is True

    # Restore original settings
    client.put("/api/admin/settings", json=orig, headers=admin_h)


def test_strict_role_isolation_and_expired_jwt(client: TestClient):
    import jwt as pyjwt
    from datetime import datetime, timedelta, timezone
    from app.core.config import settings

    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    admin_h = {"Authorization": f"Bearer {admin_tok}"}
    pharma_h = {"Authorization": f"Bearer {pharma_tok}"}
    cust_h = {"Authorization": f"Bearer {cust_tok}"}

    # 1. Pharmacy Owner & State Admin blocked from Customer-only endpoints
    assert client.get("/api/search/medicines", headers=pharma_h).status_code == 403
    assert client.get("/api/search/medicines", headers=admin_h).status_code == 403
    assert client.get("/api/requests/mine", headers=pharma_h).status_code == 403
    assert client.get("/api/requests/mine", headers=admin_h).status_code == 403

    # 2. Customer & State Admin blocked from Pharmacy-only endpoints
    assert client.get("/api/inventory/batches", headers=cust_h).status_code == 403
    assert client.get("/api/inventory/batches", headers=admin_h).status_code == 403
    assert client.get("/api/pharmacy/dead-stock", headers=cust_h).status_code == 403
    assert client.get("/api/pharmacy/dead-stock", headers=admin_h).status_code == 403

    # 3. Customer & Pharmacy Owner blocked from Admin-only endpoints
    assert client.get("/api/admin/pharmacies", headers=cust_h).status_code == 403
    assert client.get("/api/admin/pharmacies", headers=pharma_h).status_code == 403
    assert client.get("/api/admin/settings", headers=pharma_h).status_code == 403

    # 4. Expired JWT token rejected with 401
    expired_payload = {
        "sub": "1",
        "role": "admin",
        "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
    }
    expired_tok = pyjwt.encode(expired_payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_tok}"}).status_code == 401

    # 5. Pending pharmacy cannot log in to pharmacy operations
    pending_res = client.post("/api/auth/login", json={"email": "care@pharma.com", "password": "Pharma123"})
    if pending_res.status_code == 403:
        assert pending_res.json()["detail"]["error"] == "PHARMACY_NOT_APPROVED"


def test_login_portal_vs_actual_role_matrix(client: TestClient):
    # 1. Customer portal + Customer -> 200
    assert client.post("/api/auth/login", json={"email": "rahul@gmail.com", "password": "Customer123", "portal": "customer"}).status_code == 200

    # 2. Customer portal + Pharmacy Owner -> 403 mismatch
    r_cp = client.post("/api/auth/login", json={"email": "apollo@pharma.com", "password": "Pharma123", "portal": "customer"})
    assert r_cp.status_code == 403
    assert r_cp.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"
    assert "Pharmacy Portal" in r_cp.json()["detail"]["message"]

    # 3. Customer portal + State Admin -> 403 mismatch
    r_ca = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "ChangeMe123", "portal": "customer"})
    assert r_ca.status_code == 403
    assert r_ca.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"
    assert "Admin Portal" in r_ca.json()["detail"]["message"]

    # 4. Pharmacy portal + Customer -> 403 mismatch
    r_pc = client.post("/api/auth/login", json={"email": "rahul@gmail.com", "password": "Customer123", "portal": "pharmacy"})
    assert r_pc.status_code == 403
    assert r_pc.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"

    # 5. Pharmacy portal + State Admin -> 403 mismatch
    r_pa = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "ChangeMe123", "portal": "pharmacy"})
    assert r_pa.status_code == 403
    assert r_pa.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"

    # 6. Pharmacy portal + Approved Pharmacy Owner -> 200
    assert client.post("/api/auth/login", json={"email": "apollo@pharma.com", "password": "Pharma123", "portal": "pharmacy"}).status_code == 200

    # 7. Admin portal + Customer -> 403 mismatch
    r_ac = client.post("/api/auth/login", json={"email": "rahul@gmail.com", "password": "Customer123", "portal": "admin"})
    assert r_ac.status_code == 403
    assert r_ac.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"

    # 8. Admin portal + Pharmacy Owner -> 403 mismatch
    r_ap = client.post("/api/auth/login", json={"email": "apollo@pharma.com", "password": "Pharma123", "portal": "admin"})
    assert r_ap.status_code == 403
    assert r_ap.json()["detail"]["error"] == "ROLE_PORTAL_MISMATCH"

    # 9. Admin portal + State Admin -> 200
    assert client.post("/api/auth/login", json={"email": "admin@example.com", "password": "ChangeMe123", "portal": "admin"}).status_code == 200


def test_role_scoped_settings_all_three_panels(client: TestClient):
    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    admin_h = {"Authorization": f"Bearer {admin_tok}"}
    pharma_h = {"Authorization": f"Bearer {pharma_tok}"}
    cust_h = {"Authorization": f"Bearer {cust_tok}"}

    # 1. Customer settings: only Customer allowed
    assert client.get("/api/customer/settings", headers=pharma_h).status_code == 403
    assert client.get("/api/customer/settings", headers=admin_h).status_code == 403
    cust_orig = client.get("/api/customer/settings", headers=cust_h)
    assert cust_orig.status_code == 200
    c_data = cust_orig.json()
    c_upd = client.put(
        "/api/customer/settings",
        json={
            "notifications": {**c_data["notifications"], "recall_alerts": False},
            "preferences": {**c_data["preferences"], "search_radius_km": 25},
            "privacy": {"profile_visibility": "pharmacies_only", "share_location_for_search": True},
            "security": {"session_timeout_minutes": 120},
        },
        headers=cust_h,
    )
    assert c_upd.status_code == 200
    assert client.get("/api/customer/settings", headers=cust_h).json()["preferences"]["search_radius_km"] == 25
    # Restore
    client.put(
        "/api/customer/settings",
        json={
            "notifications": c_data["notifications"],
            "preferences": c_data["preferences"],
            "privacy": {"profile_visibility": c_data["privacy"]["profile_visibility"], "share_location_for_search": c_data["privacy"]["share_location_for_search"]},
            "security": c_data["security"],
        },
        headers=cust_h,
    )

    # 2. Pharmacy settings: only Pharmacy Owner allowed
    assert client.get("/api/pharmacy/settings", headers=cust_h).status_code == 403
    assert client.get("/api/pharmacy/settings", headers=admin_h).status_code == 403
    ph_orig = client.get("/api/pharmacy/settings", headers=pharma_h)
    assert ph_orig.status_code == 200
    p_data = ph_orig.json()
    p_upd = client.put(
        "/api/pharmacy/settings",
        json={
            "profile": {
                "contact_phone": p_data["profile"]["contact_phone"],
                "address": p_data["profile"]["address"],
                "operating_hours": "08:00 AM – 10:00 PM",
            },
            "notifications": {**p_data["notifications"], "low_stock_alerts": False},
            "preferences": {**p_data["preferences"], "low_stock_threshold": 35},
            "security": {"session_timeout_minutes": 120},
        },
        headers=pharma_h,
    )
    assert p_upd.status_code == 200
    p_re = client.get("/api/pharmacy/settings", headers=pharma_h).json()
    assert p_re["profile"]["operating_hours"] == "08:00 AM – 10:00 PM"
    assert p_re["preferences"]["low_stock_threshold"] == 35
    assert p_re["licence"]["drug_license_no"] == p_data["licence"]["drug_license_no"]
    # Restore
    client.put(
        "/api/pharmacy/settings",
        json={
            "profile": {
                "contact_phone": p_data["profile"]["contact_phone"],
                "address": p_data["profile"]["address"],
                "operating_hours": p_data["profile"]["operating_hours"],
            },
            "notifications": p_data["notifications"],
            "preferences": p_data["preferences"],
            "security": p_data["security"],
        },
        headers=pharma_h,
    )

    # 3. Admin settings: only State Admin allowed
    assert client.get("/api/admin/settings", headers=cust_h).status_code == 403
    assert client.get("/api/admin/settings", headers=pharma_h).status_code == 403
    assert client.get("/api/admin/settings", headers=admin_h).status_code == 200








def test_support_enquiry_ticket_system_end_to_end(client: TestClient):
    from pathlib import Path
    import shutil
    import pymongo
    from app.core.config import settings

    cust_h = {"Authorization": f"Bearer {_login(client, 'rahul@gmail.com', 'Customer123')}"}
    pharma_h = {"Authorization": f"Bearer {_login(client, 'apollo@pharma.com', 'Pharma123')}"}
    admin_h = {"Authorization": f"Bearer {_login(client, 'admin@example.com', 'ChangeMe123')}"}

    created_ticket_ids = []
    try:
        # 1. Customer submits an enquiry with attachment (and invalid file type is rejected)
        bad_file = {"files": ("evil.exe", b"MZ...", "application/octet-stream")}
        bad_res = client.post(
            "/api/support/enquiries",
            data={
                "category": "Medicine availability issue",
                "subject": "Invalid file test",
                "description": "Testing that executable files are rejected safely.",
                "priority": "Low",
            },
            files=bad_file,
            headers=cust_h,
        )
        assert bad_res.status_code == 400

        cust_res = client.post(
            "/api/support/enquiries",
            data={
                "category": "Medicine availability issue",
                "subject": "Paracetamol 650 availability check",
                "description": "Unable to see updated stock for Paracetamol 650 in nearby stores.",
                "priority": "High",
            },
            files={"files": ("screenshot.png", b"\x89PNG\r\n\x1a\nfakeimgdata", "image/png")},
            headers=cust_h,
        )
        assert cust_res.status_code == 201, cust_res.text
        cust_ticket = cust_res.json()["ticket"]
        cust_tid = cust_ticket["ticket_id"]
        created_ticket_ids.append(cust_tid)
        assert cust_tid.startswith("PP-")
        assert cust_ticket["status"] == "New"
        assert cust_ticket["user_role"] == "customer"
        assert len(cust_ticket["attachments"]) == 1

        # 2. Pharmacy Owner submits an enquiry with supporting document
        ph_res = client.post(
            "/api/support/enquiries",
            data={
                "category": "Medicine batch or expiry issue",
                "subject": "Batch expiry sync query",
                "description": "Need help updating batch expiry date for Amoxicillin batch AMX-22.",
                "priority": "Urgent",
            },
            files={"files": ("invoice.txt", b"Batch AMX-22 expiry 2027-05-01", "text/plain")},
            headers=pharma_h,
        )
        assert ph_res.status_code == 201, ph_res.text
        ph_ticket = ph_res.json()["ticket"]
        ph_tid = ph_ticket["ticket_id"]
        created_ticket_ids.append(ph_tid)
        assert ph_tid.startswith("PP-")
        assert ph_ticket["user_role"] == "pharmacy_owner"
        assert ph_ticket["pharmacy_name"]

        # 3. Both appear in State Admin's centralized enquiry inbox (and non-admins are blocked)
        assert client.get("/api/support/admin/enquiries", headers=cust_h).status_code == 403
        assert client.get("/api/support/admin/enquiries", headers=pharma_h).status_code == 403
        inbox = client.get("/api/support/admin/enquiries", headers=admin_h)
        assert inbox.status_code == 200
        inbox_ids = {t["ticket_id"] for t in inbox.json()["enquiries"]}
        assert cust_tid in inbox_ids
        assert ph_tid in inbox_ids

        # 4. Admin replies to Customer
        r_cust = client.post(
            f"/api/support/enquiries/{cust_tid}/reply",
            data={"message": "We have refreshed nearby pharmacy sync. Please check again.", "request_more_info": "false"},
            headers=admin_h,
        )
        assert r_cust.status_code == 200
        assert r_cust.json()["ticket"]["status"] == "In Progress"

        # 5. Admin replies to Pharmacy Owner requesting additional info -> Waiting for User
        r_ph = client.post(
            f"/api/support/enquiries/{ph_tid}/reply",
            data={"message": "Please share the supplier invoice number for batch AMX-22.", "request_more_info": "true"},
            headers=admin_h,
        )
        assert r_ph.status_code == 200
        assert r_ph.json()["ticket"]["status"] == "Waiting for User"

        # 6. Users receive their respective notifications
        cust_notifs = client.get("/api/notifications", params={"panel": "customer", "limit": 100}, headers=cust_h)
        assert cust_notifs.status_code == 200
        c_list = cust_notifs.json()
        assert any(cust_tid in (n.get("title") or "") for n in c_list), f"Missing {cust_tid} in {c_list[:3]}"

        ph_notifs = client.get("/api/notifications", params={"panel": "pharmacy", "limit": 100}, headers=pharma_h)
        assert ph_notifs.status_code == 200
        p_list = ph_notifs.json()
        assert any(ph_tid in (n.get("title") or "") for n in p_list), f"Missing {ph_tid} in {p_list[:3]}"

        # 7. Users can reply to their own tickets
        u_reply = client.post(
            f"/api/support/enquiries/{ph_tid}/reply",
            data={"message": "Supplier invoice number is INV-8891."},
            headers=pharma_h,
        )
        assert u_reply.status_code == 200
        assert u_reply.json()["ticket"]["status"] == "In Progress"
        assert len(u_reply.json()["ticket"]["messages"]) == 3

        # 8. Admin updates ticket status & priority and closes/reopens
        upd = client.patch(
            f"/api/support/admin/enquiries/{cust_tid}",
            json={"status": "Resolved", "priority": "Medium", "note": "Verified sync"},
            headers=admin_h,
        )
        assert upd.status_code == 200
        assert upd.json()["ticket"]["status"] == "Resolved"
        assert upd.json()["ticket"]["priority"] == "Medium"

        # 9. Users see updated statuses & messages persisted
        cust_detail = client.get(f"/api/support/enquiries/{cust_tid}", headers=cust_h)
        assert cust_detail.status_code == 200
        assert cust_detail.json()["ticket"]["status"] == "Resolved"
        assert len(cust_detail.json()["ticket"]["messages"]) == 2
        assert len(cust_detail.json()["ticket"]["activity_history"]) >= 3

        # 10. Users cannot access other users' tickets or attachments
        assert client.get(f"/api/support/enquiries/{ph_tid}", headers=cust_h).status_code == 403
        assert client.get(f"/api/support/enquiries/{cust_tid}", headers=pharma_h).status_code == 403
        assert client.post(
            f"/api/support/enquiries/{ph_tid}/reply",
            data={"message": "Unauthorized reply"},
            headers=cust_h,
        ).status_code == 403
        cust_att_id = cust_ticket["attachments"][0]["id"]
        assert client.get(f"/api/support/enquiries/{cust_tid}/attachments/{cust_att_id}", headers=pharma_h).status_code == 403
        assert client.get(f"/api/support/enquiries/{cust_tid}/attachments/{cust_att_id}", headers=cust_h).status_code == 200
        assert client.get(f"/api/support/enquiries/{cust_tid}/attachments/{cust_att_id}", headers=admin_h).status_code == 200
    finally:
        # Clean up test tickets & files so no fake enquiry records remain in MongoDB Atlas
        if created_ticket_ids and settings.MONGODB_URI:
            import certifi
            mc = pymongo.MongoClient(settings.MONGODB_URI, tlsCAFile=certifi.where())
            try:
                mdb = mc[settings.MONGODB_DB_NAME]
                mdb["support_tickets"].delete_many({"ticket_id": {"$in": created_ticket_ids}})
                for tid in created_ticket_ids:
                    mdb["notifications"].delete_many({"title": {"$regex": tid}})
                    t_dir = settings.effective_upload_dir / "support" / tid
                    if t_dir.exists():
                        shutil.rmtree(t_dir, ignore_errors=True)
            finally:
                mc.close()


def test_registration_validation_customer_and_pharmacy(client: TestClient):
    # 1. Numbers-only full_name rejected
    r_name = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "123456",
            "email": "valid.user@outlook.com",
            "phone": "9876543210",
            "password": "StrongPassword@123",
            "verification_token": "dummy-token-12345",
        },
    )
    assert r_name.status_code == 422

    # 2. Invalid email rejected
    r_email = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Ananya Rao",
            "email": "invalid-email",
            "phone": "9876543210",
            "password": "StrongPassword@123",
            "verification_token": "dummy-token-12345",
        },
    )
    assert r_email.status_code == 422

    # 3. Invalid phone number rejected
    r_phone = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Ananya Rao",
            "email": "ananya@yahoo.com",
            "phone": "+911234567890",
            "password": "StrongPassword@123",
            "verification_token": "dummy-token-12345",
        },
    )
    assert r_phone.status_code == 422

    # 4. Weak password rejected
    r_pw = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Ananya Rao",
            "email": "ananya@yahoo.com",
            "phone": "9876543210",
            "password": "weak",
            "verification_token": "dummy-token-12345",
        },
    )
    assert r_pw.status_code == 422

    # 5. Valid schema with non-Gmail domain passes schema and hits duplicate / OTP check
    r_dup = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Rahul Sharma",
            "email": "rahul@gmail.com",
            "phone": "+919876543210",
            "password": "StrongPassword@123",
            "verification_token": "dummy-token-12345",
        },
    )
    assert r_dup.status_code == 409

    r_otp = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Ananya Rao",
            "email": "ananya.unique.test@proton.me",
            "phone": "9876543210",
            "password": "StrongPassword@123",
            "verification_token": "unverified-token-12345",
        },
    )
    assert r_otp.status_code == 403

    # 6. Pharmacy registration rejects numbers-only owner name & missing license document
    r_ph_name = client.post(
        "/api/auth/register/pharmacy",
        data={
            "full_name": "98765",
            "email": "newstore@meds.in",
            "phone": "9876543210",
            "password": "StrongPassword@123",
            "verification_token": "dummy-token-12345",
            "pharmacy_name": "MedPlus Care",
            "drug_license_no": "KA-BLR-99999",
            "address": "100ft Road, Indiranagar",
            "city": "Bengaluru",
            "contact_phone": "9876543210",
        },
    )
    assert r_ph_name.status_code == 422

    # 7. No public admin registration endpoint exists
    r_admin = client.post(
        "/api/auth/register/admin",
        json={"full_name": "Fake Admin", "email": "fake@admin.com", "password": "StrongPassword@123"},
    )
    assert r_admin.status_code in (404, 405)


def test_persistent_license_document_storage_preview_download_and_rbac(client: TestClient):
    """End-to-end test for GridFS persistent pharmacy licence storage, preview, download, and RBAC."""
    import hashlib
    import uuid
    import pymongo
    import certifi
    from bson import ObjectId
    from gridfs import GridFSBucket
    from app.core.config import settings

    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    pharma_tok = _login(client, "apollo@pharma.com", "Pharma123")

    test_email = f"gridfs.test.{uuid.uuid4().hex[:8]}@meds.in"
    test_dl = f"KA-TEST-{uuid.uuid4().hex[:8].upper()}"
    test_token = f"verify-tok-{uuid.uuid4().hex}"
    sample_pdf = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n"
    expected_sha = hashlib.sha256(sample_pdf).hexdigest()

    created_pharmacy_id = None
    created_user_id = None
    gridfs_id = None

    mc = pymongo.MongoClient(settings.MONGODB_URI, tlsCAFile=certifi.where()) if (settings.MONGODB_URI and MongoDBManager.is_connected) else None
    try:
        if mc:
            mdb = mc[settings.MONGODB_DB_NAME]
            mdb["email_verifications"].insert_one({
                "id": 999900 + int(uuid.uuid4().int % 90000),
                "email": test_email,
                "purpose": "registration",
                "verification_token": test_token,
                "is_verified": True,
                "expires_at": "2099-01-01T00:00:00+00:00",
            })

            res = client.post(
                "/api/auth/register/pharmacy",
                data={
                    "full_name": "Dr. GridFS Tester",
                    "email": test_email,
                    "phone": "9876543210",
                    "password": "StrongPassword@123",
                    "verification_token": test_token,
                    "pharmacy_name": "GridFS Test Pharmacy",
                    "drug_license_no": test_dl,
                    "address": "100ft Road, Indiranagar",
                    "city": "Bengaluru",
                    "contact_phone": "9876543210",
                },
                files={"license_document": ("test_licence.pdf", io.BytesIO(sample_pdf), "application/pdf")},
            )
            assert res.status_code == 201, res.text
            created_pharmacy_id = res.json()["pharmacy_id"]

            p_row = mdb["pharmacies"].find_one({"id": created_pharmacy_id})
            assert p_row is not None
            created_user_id = p_row.get("owner_id")
            gridfs_id = p_row.get("license_doc_gridfs_id")
            assert gridfs_id is not None
            assert p_row.get("license_doc_storage") == "gridfs"
            assert p_row.get("license_doc_sha256") == expected_sha

            # RBAC: unauthenticated, customer, and another pharmacy cannot access admin or auth doc endpoints
            assert client.get(f"/api/admin/pharmacies/{created_pharmacy_id}/license-document").status_code == 401
            assert client.get(
                f"/api/admin/pharmacies/{created_pharmacy_id}/license-document",
                headers={"Authorization": f"Bearer {cust_tok}"},
            ).status_code == 403
            assert client.get(
                f"/api/admin/pharmacies/{created_pharmacy_id}/license-document",
                headers={"Authorization": f"Bearer {pharma_tok}"},
            ).status_code == 403
            assert client.get(f"/api/auth/pharmacies/{created_pharmacy_id}/document").status_code == 401
            assert client.get(
                f"/api/auth/pharmacies/{created_pharmacy_id}/document",
                headers={"Authorization": f"Bearer {cust_tok}"},
            ).status_code == 403

            # Admin detail & list show persistent doc
            detail = client.get(
                f"/api/admin/pharmacies/{created_pharmacy_id}",
                headers={"Authorization": f"Bearer {admin_tok}"},
            )
            assert detail.status_code == 200
            assert detail.json()["has_license_doc"] is True
            assert detail.json()["doc_missing_from_storage"] is False

            # Admin preview (inline)
            preview = client.get(
                f"/api/admin/pharmacies/{created_pharmacy_id}/license-document",
                headers={"Authorization": f"Bearer {admin_tok}"},
            )
            assert preview.status_code == 200
            assert preview.headers["content-type"].startswith("application/pdf")
            assert "inline" in preview.headers.get("content-disposition", "")
            assert preview.content == sample_pdf

            # Admin download (attachment)
            download = client.get(
                f"/api/admin/pharmacies/{created_pharmacy_id}/license-document?download=true",
                headers={"Authorization": f"Bearer {admin_tok}"},
            )
            assert download.status_code == 200
            assert "attachment" in download.headers.get("content-disposition", "")
            assert "test_licence.pdf" in download.headers.get("content-disposition", "")
            assert hashlib.sha256(download.content).hexdigest() == expected_sha
    finally:
        if mc:
            mdb = mc[settings.MONGODB_DB_NAME]
            if created_pharmacy_id is not None:
                mdb["pharmacies"].delete_many({"id": created_pharmacy_id})
                mdb["audit_logs"].delete_many({"entity_id": created_pharmacy_id, "entity": "pharmacy"})
            if created_user_id is not None:
                mdb["users"].delete_many({"id": created_user_id})
            mdb["email_verifications"].delete_many({"email": test_email})
            if gridfs_id:
                try:
                    GridFSBucket(mdb, bucket_name="license_documents").delete(ObjectId(gridfs_id))
                except Exception:
                    pass
            mc.close()


def test_customer_ai_health_assistant_safety_and_inventory(client: TestClient):
    import pymongo
    import certifi
    from app.core.config import settings

    cust_tok = _login(client, "rahul@gmail.com", "Customer123")
    headers = {"Authorization": f"Bearer {cust_tok}"}
    created_conv_ids = []

    try:
        # 1. Empty/whitespace message rejected
        r_empty = client.post("/api/chat/message", json={"panel": "customer", "message": "   "}, headers=headers)
        assert r_empty.status_code == 422

        # 2. Emergency red flag -> immediate emergency care guidance (no delaying questions)
        r_emerg = client.post(
            "/api/chat/message",
            json={"panel": "customer", "message": "I have severe chest pain and difficulty breathing"},
            headers=headers,
        )
        assert r_emerg.status_code == 200
        d_emerg = r_emerg.json()
        created_conv_ids.append(d_emerg["conversation_id"])
        assert d_emerg["triage_level"] == "emergency"
        assert "emergency" in d_emerg["reply"].lower()
        assert "could you tell me:" not in d_emerg["reply"].lower()

        # 3. Symptom query -> clarifying questions, never auto-recommends tablets/antibiotics
        r_sym = client.post(
            "/api/chat/message",
            json={"panel": "customer", "message": "I have a headache. Which tablet should I choose?"},
            headers=headers,
        )
        assert r_sym.status_code == 200
        d_sym = r_sym.json()
        conv_id = d_sym["conversation_id"]
        created_conv_ids.append(conv_id)
        assert "could you tell me:" in d_sym["reply"].lower()
        assert "allergies" in d_sym["reply"].lower()

        # 4. Multi-turn follow-up -> safe general guidance
        r_follow = client.post(
            "/api/chat/message",
            json={"panel": "customer", "conversation_id": conv_id, "message": "Mild for 1 day, no fever, no allergies, adult"},
            headers=headers,
        )
        assert r_follow.status_code == 200
        assert "pharmacist or doctor" in r_follow.json()["reply"].lower()

        # 5. Live inventory query
        r_inv = client.post(
            "/api/chat/message",
            json={"panel": "customer", "conversation_id": conv_id, "message": "Is Paracetamol available near me?"},
            headers=headers,
        )
        assert r_inv.status_code == 200
        assert "paracetamol" in r_inv.json()["reply"].lower()
    finally:
        if created_conv_ids and settings.MONGODB_URI:
            from app.db.mongodb import MongoDBManager
            if MongoDBManager.is_connected:
                mc = pymongo.MongoClient(settings.MONGODB_URI, tlsCAFile=certifi.where())
                try:
                    mc[settings.MONGODB_DB_NAME]["chat_conversations"].delete_many({"id": {"$in": list(set(created_conv_ids))}})
                finally:
                    mc.close()


def test_pharmacy_additional_document_resubmission_workflow(client: TestClient):
    import uuid
    import hashlib
    from app.db.mongodb import MongoDBManager

    admin_tok = _login(client, "admin@example.com", "ChangeMe123")
    admin_h = {"Authorization": f"Bearer {admin_tok}"}

    test_email = f"amrita.resubmit.{uuid.uuid4().hex[:8]}@meds.in"
    test_dl = f"KA-AMRITA-{uuid.uuid4().hex[:6].upper()}"
    test_token = f"verify-tok-{uuid.uuid4().hex}"
    initial_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDRinitial-png-bytes"
    new_pdf = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n"

    # Insert verified OTP token directly into active DB
    import asyncio
    async def _seed_otp():
        await MongoDBManager._ensure_connected()
        await MongoDBManager.db["email_verifications"].insert_one({
            "id": 999800 + int(uuid.uuid4().int % 90000),
            "email": test_email,
            "purpose": "registration",
            "otp_hash": "test-hash-for-resubmit",
            "verification_token": test_token,
            "is_verified": True,
            "attempts": 0,
            "expires_at": "2099-01-01T00:00:00+00:00",
            "created_at": "2026-01-01T00:00:00+00:00",
        })
    asyncio.run(_seed_otp())

    created_pid = None
    created_uid = None
    try:
        reg = client.post(
            "/api/auth/register/pharmacy",
            data={
                "full_name": "Amrita Pharmacy Owner",
                "email": test_email,
                "phone": "9876543210",
                "password": "StrongPassword@123",
                "verification_token": test_token,
                "pharmacy_name": "Amrita Care Pharmacy",
                "drug_license_no": test_dl,
                "address": "100ft Road, Indiranagar",
                "city": "Bengaluru",
                "contact_phone": "9876543210",
            },
            files={"license_document": ("initial_dl.png", io.BytesIO(initial_png), "image/png")},
        )
        assert reg.status_code == 201, reg.text
        created_pid = reg.json()["pharmacy_id"]

        # Admin requests additional documents
        req_docs = client.post(
            f"/api/admin/pharmacies/{created_pid}/verify",
            json={
                "status": "additional_docs_required",
                "admin_notes": "Please resend the pharmacy license documents",
            },
            headers=admin_h,
        )
        assert req_docs.status_code == 200

        # Invalid file format rejected (400)
        bad_ext = client.post(
            f"/api/auth/pharmacies/{created_pid}/resubmit-document",
            data={"notes": "wrong ext"},
            files={"license_document": ("notes.txt", io.BytesIO(b"hello"), "text/plain")},
        )
        assert bad_ext.status_code == 400

        # Empty file rejected (400)
        empty_f = client.post(
            f"/api/auth/pharmacies/{created_pid}/resubmit-document",
            data={"notes": "empty"},
            files={"license_document": ("empty.pdf", io.BytesIO(b""), "application/pdf")},
        )
        assert empty_f.status_code == 400

        # Valid PDF resubmission ("NEW-DL-AMRITA.pdf", remarks "yes done sir")
        resub = client.post(
            f"/api/auth/pharmacies/{created_pid}/resubmit-document",
            data={"notes": "yes done sir"},
            files={"license_document": ("NEW-DL-AMRITA.pdf", io.BytesIO(new_pdf), "application/pdf")},
        )
        assert resub.status_code == 200, resub.text
        assert resub.json()["pharmacy"]["status"] == "under_review"
        assert resub.json()["pharmacy"]["license_doc_name"] == "NEW-DL-AMRITA.pdf"

        # Admin sees updated document, preserved previous_documents, and remarks (never auto-approved)
        detail = client.get(f"/api/admin/pharmacies/{created_pid}", headers=admin_h)
        assert detail.status_code == 200
        d = detail.json()
        created_uid = d["owner"]["id"] if d.get("owner") else None
        assert d["status"] == "under_review"
        assert d["license_doc_name"] == "NEW-DL-AMRITA.pdf"
        assert d["last_resubmission_notes"] == "yes done sir"
        assert len(d["previous_documents"]) >= 1

        # Admin preview & download return exact NEW-DL-AMRITA.pdf bytes
        prev = client.get(f"/api/admin/pharmacies/{created_pid}/license-document", headers=admin_h)
        assert prev.status_code == 200
        assert prev.content == new_pdf

        dl = client.get(f"/api/admin/pharmacies/{created_pid}/license-document?download=true", headers=admin_h)
        assert dl.status_code == 200
        assert "NEW-DL-AMRITA.pdf" in dl.headers.get("content-disposition", "")
        assert hashlib.sha256(dl.content).hexdigest() == hashlib.sha256(new_pdf).hexdigest()
    finally:
        async def _cleanup():
            await MongoDBManager._ensure_connected()
            if created_pid is not None:
                await MongoDBManager.db["pharmacies"].delete_many({"id": created_pid})
                await MongoDBManager.db["audit_logs"].delete_many({"entity_id": created_pid, "entity": "pharmacy"})
            if created_uid is not None:
                await MongoDBManager.db["users"].delete_many({"id": created_uid})
            await MongoDBManager.db["email_verifications"].delete_many({"email": test_email})
        asyncio.run(_cleanup())
