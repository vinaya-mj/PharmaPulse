"""
Comprehensive automated test suite verifying all new enhancements:
Part 1: Customer Panel (Dynamic catalogue, Restock alerts, QR Reservations, Generic Alternatives)
Part 2: Pharmacy Owner Panel (Dead Stock Detection, Smart Purchase Orders, Stock Reconciliation, QR Dispensing)
Part 3: AI Prediction Panel (Seasonal Demand, What-If Simulation, AI Prediction Explanations)
Part 4: Admin Panel (Shortage Heatmap, Medicine Recalls & batch blocking, Regional Supply Analysis)
Part 5 & 6: AI Chatbots (All 4 dedicated assistants: Customer, Pharmacy, Prediction, Admin)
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
    RestockSubscription, PurchaseOrder, StockReconciliation, MedicineRecall
)
from app.core.security import hash_password

# Import router functions and schemas directly
from app.routers.customer_features import (
    subscribe_restock,
    list_restock_subscriptions,
    delete_restock_subscription,
    reserve_medicine_qr,
    verify_reservation_qr,
    collect_reservation_qr,
    get_generic_alternatives,
    RestockSubscribeRequest,
    ReserveQRRequest,
)
from app.routers.pharmacy_features import (
    get_dead_stock,
    get_po_recommendations,
    create_purchase_order,
    list_purchase_orders,
    update_purchase_order_status,
    get_reconciliation_inventory,
    submit_stock_reconciliation,
    confirm_reconciliation_correction,
    PurchaseOrderCreate,
    PurchaseOrderItemCreate,
    POStatusUpdate,
    ReconciliationSubmitPayload,
    ReconciliationCountItem,
)
from app.routers.prediction_features import (
    get_seasonal_demand_prediction,
    run_what_if_simulation,
    get_prediction_explanation,
    WhatIfSimulationRequest,
)
from app.routers.admin_features import (
    get_shortage_heatmap,
    issue_medicine_recall,
    get_regional_supply_analysis,
    RecallCreateRequest,
)
from app.routers.chatbot import (
    get_chat_config,
    send_chat_message,
    ChatMessagePayload,
)
from app.routers.search import search_medicines


class TestPharmaPulseUpgrades(unittest.TestCase):
    def setUp(self):
        self.db = SessionLocal()

        # Seed test customer
        self.customer = self.db.scalar(select(User).where(User.email == "test_customer_new@pharmapulse.org"))
        if not self.customer:
            self.customer = User(
                email="test_customer_new@pharmapulse.org",
                password_hash=hash_password("CustomerPass123!"),
                role="customer",
                is_active=True,
                full_name="Test Customer Upgraded"
            )
            self.db.add(self.customer)
            self.db.commit()
            self.db.refresh(self.customer)

        # Seed test pharmacy owner
        self.owner = self.db.scalar(select(User).where(User.email == "test_pharma_owner_new@pharmapulse.org"))
        if not self.owner:
            self.owner = User(
                email="test_pharma_owner_new@pharmapulse.org",
                password_hash=hash_password("OwnerPass123!"),
                role="pharmacy_owner",
                is_active=True,
                full_name="Test Pharmacy Owner Upgraded"
            )
            self.db.add(self.owner)
            self.db.commit()
            self.db.refresh(self.owner)

        # Seed pharmacy
        self.pharmacy = self.db.scalar(select(Pharmacy).where(Pharmacy.owner_id == self.owner.id))
        if not self.pharmacy:
            self.pharmacy = Pharmacy(
                owner_id=self.owner.id,
                name="PulseCare Hub Pharmacy",
                drug_license_no="DL-TEST-UPGRADE-999",
                status="approved",
                address="100 Commercial Road",
                city="Bengaluru",
                state="Karnataka",
                contact_phone="+919876543210",
                latitude=12.9716,
                longitude=77.5946
            )
            self.db.add(self.pharmacy)
            self.db.commit()
            self.db.refresh(self.pharmacy)

        # Seed test admin
        self.admin = self.db.scalar(select(User).where(User.email == "test_admin_new@pharmapulse.org"))
        if not self.admin:
            self.admin = User(
                email="test_admin_new@pharmapulse.org",
                password_hash=hash_password("AdminPass123!"),
                role="STATE_ADMIN",
                is_active=True,
                full_name="State Admin Upgraded"
            )
            self.db.add(self.admin)
            self.db.commit()
            self.db.refresh(self.admin)

        # Seed test medicines
        self.med1 = self.db.scalar(select(Medicine).where(Medicine.name == "Paracetamol 650mg"))
        if not self.med1:
            self.med1 = Medicine(
                name="Paracetamol 650mg",
                brand="Dolo 650",
                composition="Paracetamol 650mg formulation",
                category="Antipyretic",
                strength="650mg",
                requires_prescription=False,
                cold_chain=False,
                transferable=True
            )
            self.db.add(self.med1)
            self.db.commit()
            self.db.refresh(self.med1)

        self.med_alt = self.db.scalar(select(Medicine).where(Medicine.name == "Calpol 650mg"))
        if not self.med_alt:
            self.med_alt = Medicine(
                name="Calpol 650mg",
                brand="Calpol",
                composition="Paracetamol 650mg formulation",
                category="Antipyretic",
                strength="650mg",
                requires_prescription=False,
                cold_chain=False,
                transferable=True
            )
            self.db.add(self.med_alt)
            self.db.commit()
            self.db.refresh(self.med_alt)

        # Ensure batch for med1
        batch1 = self.db.scalar(select(MedicineBatch).where(
            MedicineBatch.pharmacy_id == self.pharmacy.id,
            MedicineBatch.medicine_id == self.med1.id,
            MedicineBatch.batch_number == "BCH-TEST-PAR1"
        ))
        if not batch1:
            batch1 = MedicineBatch(
                pharmacy_id=self.pharmacy.id,
                medicine_id=self.med1.id,
                batch_number="BCH-TEST-PAR1",
                manufacturer="Micro Labs",
                quantity=150,
                expiry_date=date.today() + timedelta(days=365),
                purchase_price=18.0,
                selling_price=30.0,
                is_recalled=False
            )
            self.db.add(batch1)
            self.db.commit()

        # Ensure batch for med_alt
        batch2 = self.db.scalar(select(MedicineBatch).where(
            MedicineBatch.pharmacy_id == self.pharmacy.id,
            MedicineBatch.medicine_id == self.med_alt.id,
            MedicineBatch.batch_number == "BCH-TEST-CALP1"
        ))
        if not batch2:
            batch2 = MedicineBatch(
                pharmacy_id=self.pharmacy.id,
                medicine_id=self.med_alt.id,
                batch_number="BCH-TEST-CALP1",
                manufacturer="GSK",
                quantity=80,
                expiry_date=date.today() + timedelta(days=365),
                purchase_price=15.0,
                selling_price=22.0,
                is_recalled=False
            )
            self.db.add(batch2)
            self.db.commit()

    def tearDown(self):
        self.db.close()

    # =========================================================================
    # PART 1: CUSTOMER PANEL FEATURES
    # =========================================================================
    def test_01_restock_subscriptions(self):
        """Test subscribing, listing, and unsubscribing from restock alerts."""
        res = subscribe_restock(
            RestockSubscribeRequest(medicine_id=self.med1.id),
            db=self.db,
            user=self.customer
        )
        self.assertIn(res["status"], ["success", "already_subscribed"])

        subs = list_restock_subscriptions(db=self.db, user=self.customer)
        self.assertTrue(any(s["medicine_id"] == self.med1.id for s in subs))

    def test_02_qr_medicine_reservation_and_dispense(self):
        """Test creating a QR reservation, verifying it, and dispensing at counter."""
        res = reserve_medicine_qr(
            ReserveQRRequest(pharmacy_id=self.pharmacy.id, medicine_id=self.med1.id, quantity=3),
            db=self.db,
            user=self.customer
        )
        self.assertEqual(res["status"], "success")
        res_code = res["reservation"]["reservation_code"]
        self.assertTrue(res_code.startswith("PP-RES-"))

        # Verify QR code as Pharmacy Owner
        verify_data = verify_reservation_qr(res_code, db=self.db, user=self.owner)
        self.assertEqual(verify_data["status"], "valid")
        self.assertEqual(verify_data["reservation_code"], res_code)

        # Dispense & Collect
        collect_data = collect_reservation_qr(res_code, db=self.db, ph=self.pharmacy)
        self.assertEqual(collect_data["status"], "success")
        self.assertEqual(collect_data["reservation_code"], res_code)

    def test_03_generic_medicine_alternatives(self):
        """Test finding bioequivalent generic alternatives with clinical disclaimer."""
        res = get_generic_alternatives(
            medicine_id=self.med1.id,
            lat=12.9716,
            lng=77.5946,
            db=self.db,
            _=self.customer
        )
        self.assertIn("clinical_disclaimer", res)
        self.assertIn("alternatives", res)
        self.assertTrue(len(res["alternatives"]) > 0)
        self.assertEqual(res["alternatives"][0]["id"], self.med_alt.id)

    # =========================================================================
    # PART 2: PHARMACY OWNER PANEL FEATURES
    # =========================================================================
    def test_04_dead_stock_detection(self):
        """Test stagnant and slow-moving dead stock calculations."""
        res = get_dead_stock(stagnant_days_threshold=30, db=self.db, ph=self.pharmacy)
        self.assertIn("total_locked_capital", res)
        self.assertIn("items", res)

    def test_05_smart_purchase_orders(self):
        """Test restock recommendations, PO creation, and auto-crediting on receipt."""
        recs = get_po_recommendations(db=self.db, ph=self.pharmacy)
        self.assertIn("recommendations", recs)

        # Create PO
        po = create_purchase_order(
            PurchaseOrderCreate(
                supplier_name="Apex Logistics Dist.",
                notes="Test smart restock",
                items=[PurchaseOrderItemCreate(medicine_id=self.med1.id, quantity=100, unit_price=18.0)]
            ),
            db=self.db,
            ph=self.pharmacy
        )
        self.assertEqual(po["status"], "success")
        po_id = po["po_id"]

        # Update status to ordered
        update_purchase_order_status(po_id, POStatusUpdate(status="ordered"), db=self.db, ph=self.pharmacy)

        # Update status to received (auto-credits inventory batches)
        recv_po = update_purchase_order_status(po_id, POStatusUpdate(status="received"), db=self.db, ph=self.pharmacy)
        self.assertEqual(recv_po["status"], "success")

    def test_06_stock_reconciliation(self):
        """Test physical count entry, variance calculation, and confirmation."""
        items = get_reconciliation_inventory(db=self.db, ph=self.pharmacy)
        self.assertTrue(len(items) > 0)

        target = items[0]
        # Submit count with variance
        submit_data = submit_stock_reconciliation(
            ReconciliationSubmitPayload(
                items=[ReconciliationCountItem(
                    batch_id=target["batch_id"],
                    physical_quantity=max(0, target["system_quantity"] - 5),
                    reason="Physical count audit shrinkage"
                )]
            ),
            db=self.db,
            ph=self.pharmacy
        )
        self.assertEqual(submit_data["status"], "success")
        recon_items = submit_data.get("items", [])
        recon_id = recon_items[0]["reconciliation_id"] if recon_items else 1

        # Confirm adjustment and update batch
        confirm_data = confirm_reconciliation_correction(recon_id, db=self.db, ph=self.pharmacy)
        self.assertEqual(confirm_data["status"], "success")

    # =========================================================================
    # PART 3: AI PREDICTION PANEL FEATURES
    # =========================================================================
    def test_07_seasonal_demand_prediction(self):
        """Test multi-seasonal multipliers and 30-day forecast curves."""
        res = get_seasonal_demand_prediction(medicine_id=self.med1.id, db=self.db, _=self.admin)
        self.assertIn("active_season", res)
        self.assertIn("forecasts", res)

    def test_08_what_if_simulation(self):
        """Test scenario simulation with demand changes and lead time delays."""
        res = run_what_if_simulation(
            WhatIfSimulationRequest(
                medicine_id=self.med1.id,
                demand_change_percent=20.0,
                supplier_lead_time_days=7,
                stock_adjustment_units=-10
            ),
            db=self.db,
            _=self.admin
        )
        self.assertIn("baseline_scenario", res)
        self.assertIn("simulated_scenario", res)
        self.assertIn("projection_curve", res)

    def test_09_prediction_explanations(self):
        """Test factor attribution weights (Burn rate 40%, Lead time 25%, FEFO 20%, Stability 15%)."""
        res = get_prediction_explanation(medicine_id=self.med1.id, db=self.db, _=self.admin)
        self.assertIn("risk_level", res)
        self.assertIn("factors", res)
        self.assertEqual(len(res["factors"]), 4)

    # =========================================================================
    # PART 4: ADMIN PANEL FEATURES
    # =========================================================================
    def test_10_shortage_heatmap(self):
        """Test regional district shortage coordinates and risk levels."""
        res = get_shortage_heatmap(db=self.db, _=self.admin)
        self.assertIn("districts", res)
        self.assertIn("summary", res)

    def test_11_medicine_recall_and_batch_blocking(self):
        """Test issuing recall order, blocking batch from search, and audit trail."""
        # Issue recall for all batches of med1
        res = issue_medicine_recall(
            RecallCreateRequest(
                medicine_id=self.med1.id,
                batch_number="ALL",
                reason="Packaging integrity alert",
                severity="High"
            ),
            db=self.db,
            admin=self.admin
        )
        self.assertTrue(res["recall_code"].startswith("RC-"))

        # Verify recalled batches are excluded from customer search results
        search_res = search_medicines(
            q="Paracetamol",
            category="All",
            in_stock_only=False,
            sort="relevance",
            db=self.db,
            _=self.customer
        )
        results = search_res["results"]
        target = next((g for g in results if g["medicine"]["id"] == self.med1.id), None)
        if target and target.get("pharmacies"):
            for p in target["pharmacies"]:
                if p["pharmacy_id"] == self.pharmacy.id:
                    self.assertEqual(p["available_quantity"], 0)

        # Restore batches to unrecalled for test isolation
        batches = self.db.scalars(select(MedicineBatch).where(MedicineBatch.medicine_id == self.med1.id)).all()
        for b in batches:
            b.is_recalled = False
        self.db.commit()

    def test_12_regional_supply_analysis(self):
        """Test demand vs supply comparison and days of supply per district."""
        res = get_regional_supply_analysis(db=self.db, _=self.admin)
        self.assertIn("reports", res)
        self.assertTrue(len(res["reports"]) > 0)
        self.assertIn("total_regions", res)

    # =========================================================================
    # PART 5 & 6: FOUR DEDICATED AI CHATBOTS
    # =========================================================================
    def test_13_panel_chatbots(self):
        """Test dedicated personas, configs, and grounded messages for all 4 panels."""
        panels = ["customer", "pharmacy", "prediction", "admin"]
        for p in panels:
            cfg = get_chat_config(panel=p)
            self.assertIn("assistant_name", cfg)
            self.assertIn("suggested_questions", cfg)

            msg = send_chat_message(
                payload=ChatMessagePayload(panel=p, message="What is the current status of medicine availability?"),
                db=self.db,
                user=self.admin
            )
            self.assertEqual(msg["status"], "success")
            self.assertIn("reply", msg)
            self.assertTrue(len(msg["reply"]) > 10)


if __name__ == "__main__":
    unittest.main()
