import pytest
from datetime import date, timedelta
from app.db.session import SessionLocal
from app.models import Medicine, MedicineBatch, Pharmacy, SalesHistory, User
from tests.conftest import login

PW = "Strong123"


def test_analytics_and_ml_endpoints(client):
    admin_auth = login(client, "admin@test.com", "Admin1234")

    # Test admin dashboard stats
    r = client.get("/api/analytics/admin/dashboard", headers=admin_auth)
    assert r.status_code == 200
    data = r.json()
    assert "pharmacies" in data
    assert "inventory" in data
    assert "coordination" in data

    # Test admin ML summary
    r_ml = client.get("/api/ml/admin/summary", headers=admin_auth)
    assert r_ml.status_code == 200
    assert "expiry_risk_distribution" in r_ml.json()


def test_notifications_flow(client):
    admin_auth = login(client, "admin@test.com", "Admin1234")

    # Get notifications
    r = client.get("/api/notifications", headers=admin_auth)
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    # Get unread count
    r_count = client.get("/api/notifications/unread-count", headers=admin_auth)
    assert r_count.status_code == 200
    assert "unread_count" in r_count.json()


def test_health_check(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

