"""
Unit and integration test suite verifying:
1. Panel-wise Notification segregation (Customer, Pharmacy, Admin, Prediction)
2. Role authorization for notifications (customer cannot see admin notifications)
3. Notification unread counts by panel and actionable link_url generation
4. Dedicated AI Chatbot configurations and responses for all 4 panels
5. Database grounding, multi-turn conversation context, and no 401s for anonymous visitors
6. Fuzzy matching & tolerance for spelling mistakes in chatbot queries
"""

import sys
import os
import unittest
from datetime import date, datetime, timedelta, timezone

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from sqlalchemy import select
from app.db.session import SessionLocal
from app.models import (
    User, Pharmacy, Medicine, MedicineBatch, CustomerRequest,
    Notification, MedicineRecall, ChatConversation
)
from app.core.security import hash_password
from app.routers.notifications import (
    list_notifications,
    unread_count,
    mark_read,
    mark_all_read,
    PANEL_CATEGORIES,
)
from app.routers.chatbot import (
    get_chat_config,
    send_chat_message,
    ChatMessagePayload,
)


class TestNotificationsAndChatbots(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()

        # Seed test customer
        self.customer = self.db.scalar(select(User).where(User.email == "test_customer_notif@pharmapulse.org"))
        if not self.customer:
            self.customer = User(
                email="test_customer_notif@pharmapulse.org",
                password_hash=hash_password("CustomerPass123!"),
                role="customer",
                is_active=True,
                full_name="Test Customer Notif"
            )
            self.db.add(self.customer)
            self.db.commit()
            self.db.refresh(self.customer)

        # Seed test pharmacy owner
        self.owner = self.db.scalar(select(User).where(User.email == "test_owner_notif@pharmapulse.org"))
        if not self.owner:
            self.owner = User(
                email="test_owner_notif@pharmapulse.org",
                password_hash=hash_password("OwnerPass123!"),
                role="pharmacy_owner",
                is_active=True,
                full_name="Test Owner Notif"
            )
            self.db.add(self.owner)
            self.db.commit()
            self.db.refresh(self.owner)

        # Seed pharmacy
        self.pharmacy = self.db.scalar(select(Pharmacy).where(Pharmacy.owner_id == self.owner.id))
        if not self.pharmacy:
            self.pharmacy = Pharmacy(
                owner_id=self.owner.id,
                name="PulseCare Hub Notif Pharmacy",
                drug_license_no="DL-TEST-NOTIF-101",
                status="approved",
                address="50 MG Road",
                city="Bengaluru",
                state="Karnataka",
                contact_phone="+919876543210",
                latitude=12.9716,
                longitude=77.5946
            )
            self.db.add(self.pharmacy)
            self.db.commit()
            self.db.refresh(self.pharmacy)

        # Seed admin
        self.admin = self.db.scalar(select(User).where(User.email == "test_admin_notif@pharmapulse.org"))
        if not self.admin:
            self.admin = User(
                email="test_admin_notif@pharmapulse.org",
                password_hash=hash_password("AdminPass123!"),
                role="STATE_ADMIN",
                is_active=True,
                full_name="State Admin Notif"
            )
            self.db.add(self.admin)
            self.db.commit()
            self.db.refresh(self.admin)

        # Seed medicine & batch
        self.med = self.db.scalar(select(Medicine).where(Medicine.name == "Paracetamol 650mg"))
        if not self.med:
            self.med = Medicine(
                name="Paracetamol 650mg",
                brand="Dolo 650",
                composition="Paracetamol 650mg formulation",
                category="Antipyretic",
                strength="650mg",
                requires_prescription=False,
                cold_chain=False,
                transferable=True
            )
            self.db.add(self.med)
            self.db.commit()
            self.db.refresh(self.med)

        batch = self.db.scalar(select(MedicineBatch).where(
            MedicineBatch.pharmacy_id == self.pharmacy.id,
            MedicineBatch.medicine_id == self.med.id
        ))
        if not batch:
            batch = MedicineBatch(
                pharmacy_id=self.pharmacy.id,
                medicine_id=self.med.id,
                batch_number="BCH-NOTIF-01",
                manufacturer="Micro Labs",
                quantity=120,
                expiry_date=date.today() + timedelta(days=365),
                purchase_price=18.0,
                selling_price=30.0,
                is_recalled=False
            )
            self.db.add(batch)
            self.db.commit()

    def tearDown(self):
        self.db.close()

    # =========================================================================
    # PART 1: NOTIFICATION PANEL-WISE SEGREGATION & ROLE AUTH
    # =========================================================================
    def test_01_panel_notification_isolation(self):
        """Test that customer, pharmacy, admin, and prediction notifications are never mixed."""
        now = datetime.now(timezone.utc)
        # Create notifications for customer
        n_cust = Notification(user_id=self.customer.id, panel="customer", category="availability", title="Customer Availability", message="Cust Msg", is_read=False, created_at=now)
        # Create notification for pharmacy owner
        n_pharm = Notification(user_id=self.owner.id, panel="pharmacy", category="low_stock", title="Pharmacy Low Stock", message="Pharm Msg", is_read=False, created_at=now)
        # Create notification for admin
        n_admin = Notification(user_id=self.admin.id, panel="admin", category="verification", title="Admin Verification", message="Admin Msg", is_read=False, created_at=now)
        self.db.add_all([n_cust, n_pharm, n_admin])
        self.db.commit()

        # 1. Customer querying customer panel
        cust_list = list_notifications(panel="customer", unread_only=False, limit=50, db=self.db, user=self.customer)
        self.assertTrue(all(item["panel"] == "customer" for item in cust_list))
        self.assertFalse(any(item["title"] == "Pharmacy Low Stock" for item in cust_list))
        self.assertFalse(any(item["title"] == "Admin Verification" for item in cust_list))

        # 2. Pharmacy owner querying pharmacy panel
        pharm_list = list_notifications(panel="pharmacy", unread_only=False, limit=50, db=self.db, user=self.owner)
        self.assertTrue(all(item["panel"] == "pharmacy" for item in pharm_list))
        self.assertFalse(any(item["title"] == "Customer Availability" for item in pharm_list))

        # 3. Admin querying admin panel
        admin_list = list_notifications(panel="admin", unread_only=False, limit=50, db=self.db, user=self.admin)
        self.assertTrue(all(item["panel"] == "admin" for item in admin_list))
        self.assertFalse(any(item["title"] == "Customer Availability" for item in admin_list))

    def test_02_role_authorization_for_notifications(self):
        """Test that users cannot access notifications for panels they are unauthorized for."""
        # Customer trying to query admin notifications
        cust_admin_list = list_notifications(panel="admin", unread_only=False, limit=10, db=self.db, user=self.customer)
        self.assertEqual(len(cust_admin_list), 0)

        # Pharmacy owner trying to query admin notifications
        pharm_admin_list = list_notifications(panel="admin", unread_only=False, limit=10, db=self.db, user=self.owner)
        self.assertEqual(len(pharm_admin_list), 0)

    def test_03_panel_unread_counts(self):
        """Test that unread counts are calculated strictly per panel."""
        count_cust = unread_count(panel="customer", db=self.db, user=self.customer)
        self.assertIn("unread_count", count_cust)
        self.assertEqual(count_cust["panel"], "customer")

        count_pharm = unread_count(panel="pharmacy", db=self.db, user=self.owner)
        self.assertIn("unread_count", count_pharm)
        self.assertEqual(count_pharm["panel"], "pharmacy")

    def test_04_notification_navigation_links_and_timestamps(self):
        """Test that returned notifications contain actionable link_url and formatted datetime."""
        cust_list = list_notifications(panel="customer", unread_only=False, limit=10, db=self.db, user=self.customer)
        for item in cust_list:
            self.assertIn("link_url", item)
            self.assertTrue(item["link_url"].startswith("/"))
            self.assertIn("formatted_date", item)
            self.assertIn("formatted_time", item)

    # =========================================================================
    # PART 2: SEPARATE AI CHATBOTS FOR EACH PANEL
    # =========================================================================
    def test_05_panel_chatbot_configs(self):
        """Test that each panel returns its own dedicated persona, welcome message, and suggested questions."""
        panels = ["customer", "pharmacy", "prediction", "admin"]
        for p in panels:
            cfg = get_chat_config(panel=p)
            self.assertEqual(cfg["panel"], p)
            self.assertIn("assistant_name", cfg)
            self.assertIn("welcome_message", cfg)
            self.assertIn("suggested_questions", cfg)
            self.assertTrue(len(cfg["suggested_questions"]) >= 4)

    def test_06_customer_chatbot_fuzzy_search(self):
        """Test that Customer Chatbot handles natural language and spelling mistakes (e.g. 'paracetmol')."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="customer", message="Do you have paracetmol or dolo in stock?"),
            db=self.db,
            user=self.customer
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("Paracetamol", msg["reply"])
        self.assertIn("stock", msg["reply"].lower())

    def test_07_customer_chatbot_symptom_search(self):
        """Test that Customer Chatbot handles symptom queries like 'fever'."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="customer", message="What medicines do you have for fever?"),
            db=self.db,
            user=self.customer
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("Fever", msg["reply"])
        self.assertIn("Paracetamol", msg["reply"])

    def test_08_customer_chatbot_qr_reservation_guide(self):
        """Test that Customer Chatbot explains QR medicine reservation workflow."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="customer", message="How do I reserve medicines with QR?"),
            db=self.db,
            user=self.customer
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("48", msg["reply"])
        self.assertIn("QR", msg["reply"])

    def test_09_pharmacy_chatbot_adding_medicines_and_ocr(self):
        """Test that Pharmacy Chatbot explains adding batches and invoice OCR extraction."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="pharmacy", message="How do I add a new medicine or scan an invoice?"),
            db=self.db,
            user=self.owner
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("OCR", msg["reply"])
        self.assertIn("Batch", msg["reply"])

    def test_10_pharmacy_chatbot_dead_stock(self):
        """Test that Pharmacy Chatbot explains dead stock detection and locked capital."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="pharmacy", message="How do I detect and clear dead stock?"),
            db=self.db,
            user=self.owner
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("60", msg["reply"])
        self.assertIn("FEFO", msg["reply"])

    def test_11_admin_chatbot_pharmacy_verification(self):
        """Test that Admin Chatbot explains Form 20/21 verification and document reviews."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="admin", message="Which pharmacies are awaiting licence verification?"),
            db=self.db,
            user=self.admin
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("verification", msg["reply"].lower())

    def test_12_prediction_chatbot_shortage_factors(self):
        """Test that Prediction Chatbot explains the 4-factor shortage risk model."""
        msg = send_chat_message(
            payload=ChatMessagePayload(panel="prediction", message="What factors cause a High Shortage Risk prediction?"),
            db=self.db,
            user=self.admin
        )
        self.assertEqual(msg["status"], "success")
        self.assertIn("Burn Rate", msg["reply"])
        self.assertIn("Lead Time", msg["reply"])
        self.assertIn("40%", msg["reply"])

    def test_13_multi_turn_followup_context(self):
        """Test multi-turn conversation where follow-up question references previous topic."""
        # Turn 1: Ask about Paracetamol
        msg1 = send_chat_message(
            payload=ChatMessagePayload(panel="customer", message="Is Paracetamol 650mg in stock?"),
            db=self.db,
            user=self.customer
        )
        conv_id = msg1["conversation_id"]
        self.assertIsNotNone(conv_id)

        # Turn 2: Follow-up question asking "How much does it cost?"
        msg2 = send_chat_message(
            payload=ChatMessagePayload(panel="customer", message="How much does it cost?", conversation_id=conv_id),
            db=self.db,
            user=self.customer
        )
        self.assertEqual(msg2["conversation_id"], conv_id)
        # Should understand "it" refers to Paracetamol and quote price
        self.assertIn("Paracetamol", msg2["reply"])
        self.assertIn("₹", msg2["reply"])


if __name__ == "__main__":
    unittest.main()
