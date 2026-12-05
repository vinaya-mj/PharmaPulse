"""
Comprehensive database seeder for AI-Based Medicine Shortage Prediction and Expiry Waste Reduction System.
Populates admin, 5 pharmacies (4 verified, 1 pending), 3 customers, 12 medicine definitions,
batches with varied expiry states, 540 days of sales history for demand forecasting,
customer requests, sample transfer requests, and notifications.

Run: python -m app.seed_data
"""
from datetime import date, datetime, timedelta, timezone
import random
from sqlalchemy import select
from app.core.config import settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import (
    AuditLog, CustomerRequest, InventoryTransaction, Medicine,
    MedicineBatch, Notification, Pharmacy, SalesHistory,
    StockTransferRequest, User
)
from ml.data_generator import generate_daily_sales


def seed():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Check if already seeded
        existing_admin = db.scalar(select(User).where(User.email == settings.ADMIN_EMAIL.lower()))
        if existing_admin:
            print("Database already contains data. Updating admin credentials if required...")
            existing_admin.password_hash = hash_password(settings.ADMIN_PASSWORD)
            db.commit()
            print("Seed script completed (database already initialized).")
            return

        print("Creating Admin User...")
        admin = User(
            full_name="System Administrator",
            email=settings.ADMIN_EMAIL.lower(),
            phone="9876543210",
            password_hash=hash_password(settings.ADMIN_PASSWORD),
            role="admin",
            is_active=True
        )
        db.add(admin)
        db.flush()

        print("Creating Customer Users...")
        cust1 = User(
            full_name="Rahul Sharma",
            email="rahul@gmail.com",
            phone="9811223344",
            password_hash=hash_password("Customer123"),
            role="customer",
            is_active=True
        )
        cust2 = User(
            full_name="Priya Nair",
            email="priya@gmail.com",
            phone="9822334455",
            password_hash=hash_password("Customer123"),
            role="customer",
            is_active=True
        )
        cust3 = User(
            full_name="Asha Patel",
            email="asha@gmail.com",
            phone="9833445566",
            password_hash=hash_password("Customer123"),
            role="customer",
            is_active=True
        )
        db.add_all([cust1, cust2, cust3])
        db.flush()

        print("Creating Pharmacies and Owners...")
        pharmacies_data = [
            {
                "owner_name": "Dr. Suresh Reddy",
                "email": "apollo@pharma.com",
                "phone": "9844001122",
                "ph_name": "Apollo Pharmacy - Indiranagar",
                "lic": "KA-BLR-2023-0091",
                "addr": "100 Feet Road, Indiranagar, Bengaluru",
                "city": "Bengaluru",
                "lat": 12.9719,
                "lng": 77.6412,
                "status": "verified",
                "lead_time": 2
            },
            {
                "owner_name": "Vikram Mehta",
                "email": "medplus@pharma.com",
                "phone": "9844002233",
                "ph_name": "MedPlus Chemist - Koramangala",
                "lic": "KA-BLR-2023-0145",
                "addr": "80 Feet Road, 4th Block, Koramangala, Bengaluru",
                "city": "Bengaluru",
                "lat": 12.9352,
                "lng": 77.6245,
                "status": "verified",
                "lead_time": 3
            },
            {
                "owner_name": "Anita Rao",
                "email": "care@pharma.com",
                "phone": "9844003344",
                "ph_name": "Care & Cure Pharmacy - HSR Layout",
                "lic": "KA-BLR-2023-0219",
                "addr": "27th Main, Sector 1, HSR Layout, Bengaluru",
                "city": "Bengaluru",
                "lat": 12.9121,
                "lng": 77.6446,
                "status": "verified",
                "lead_time": 4
            },
            {
                "owner_name": "Rajesh Gupta",
                "email": "wellness@pharma.com",
                "phone": "9844004455",
                "ph_name": "Wellness Medicos - Whitefield",
                "lic": "KA-BLR-2023-0382",
                "addr": "ITPL Main Road, Whitefield, Bengaluru",
                "city": "Bengaluru",
                "lat": 12.9698,
                "lng": 77.7500,
                "status": "verified",
                "lead_time": 3
            },
            {
                "owner_name": "Mohan Kumar",
                "email": "relief@pharma.com",
                "phone": "9844005566",
                "ph_name": "City Relief Chemist - Malleshwaram",
                "lic": "KA-BLR-2024-0412",
                "addr": "8th Cross, Margosa Road, Malleshwaram, Bengaluru",
                "city": "Bengaluru",
                "lat": 13.0031,
                "lng": 77.5643,
                "status": "pending",
                "lead_time": 3
            }
        ]

        created_pharmacies = []
        for p in pharmacies_data:
            u = User(
                full_name=p["owner_name"],
                email=p["email"],
                phone=p["phone"],
                password_hash=hash_password("Pharma123"),
                role="pharmacy_owner",
                is_active=True
            )
            db.add(u)
            db.flush()

            ph = Pharmacy(
                owner_id=u.id,
                name=p["ph_name"],
                drug_license_no=p["lic"],
                address=p["addr"],
                city=p["city"],
                latitude=p["lat"],
                longitude=p["lng"],
                contact_phone=p["phone"],
                status=p["status"],
                supplier_lead_time_days=p["lead_time"]
            )
            db.add(ph)
            db.flush()
            created_pharmacies.append(ph)

        print("Seeding Essential Medicine Catalog...")
        medicines_list = [
            Medicine(name="Paracetamol", brand="Dolo 650", composition="Paracetamol 650mg", category="Analgesic", strength="650mg", requires_prescription=False, cold_chain=False, transferable=True),
            Medicine(name="Amoxicillin & Potassium Clavulanate", brand="Augmentin 625", composition="Amoxicillin 500mg + Clavulanic Acid 125mg", category="Antibiotic", strength="625mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Metformin Hydrochloride", brand="Glycomet 500", composition="Metformin 500mg", category="Antidiabetic", strength="500mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Atorvastatin", brand="Atorva 20", composition="Atorvastatin 20mg", category="Cardiovascular", strength="20mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Pantoprazole Gastro-resistant", brand="Pan 40", composition="Pantoprazole 40mg", category="Gastrointestinal", strength="40mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Cetirizine Hydrochloride", brand="Cetzine 10", composition="Cetirizine 10mg", category="Antihistamine", strength="10mg", requires_prescription=False, cold_chain=False, transferable=True),
            Medicine(name="Azithromycin Tablets", brand="Azithral 500", composition="Azithromycin 500mg", category="Antibiotic", strength="500mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Insulin Glargine Injection", brand="Lantus 100IU", composition="Insulin Glargine 100 units/ml", category="Antidiabetic", strength="100IU/ml", requires_prescription=True, cold_chain=True, transferable=True),
            Medicine(name="Telmisartan", brand="Telma 40", composition="Telmisartan 40mg", category="Cardiovascular", strength="40mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Montelukast Sodium", brand="Montair 10", composition="Montelukast 10mg", category="Respiratory", strength="10mg", requires_prescription=True, cold_chain=False, transferable=True),
            Medicine(name="Clonazepam Tablets", brand="Clona 0.5", composition="Clonazepam 0.5mg", category="Anticonvulsant", strength="0.5mg", requires_prescription=True, cold_chain=False, transferable=False),
            Medicine(name="Oral Rehydration Salts", brand="Electral Powder", composition="Sodium Chloride + Potassium Chloride + Dextrose", category="Electrolyte", strength="21.8g", requires_prescription=False, cold_chain=False, transferable=True),
        ]
        db.add_all(medicines_list)
        db.flush()

        print("Seeding Batches with realistic shelf life and expiry states...")
        today = date.today()
        apollo = created_pharmacies[0]
        medplus = created_pharmacies[1]
        care = created_pharmacies[2]
        wellness = created_pharmacies[3]

        batch_configs = [
            # Pharmacy 1 (Apollo): Healthy stock for most, surplus Dolo 650, one expiring soon, one expired batch
            (apollo.id, medicines_list[0].id, "DL650-B1", "Micro Labs", 250, today + timedelta(days=220), 18.0, 24.0),
            (apollo.id, medicines_list[0].id, "DL650-B2", "Micro Labs", 35, today + timedelta(days=18), 18.0, 24.0), # Expiring soon
            (apollo.id, medicines_list[0].id, "DL650-B0", "Micro Labs", 20, today - timedelta(days=12), 18.0, 24.0), # Expired!
            (apollo.id, medicines_list[1].id, "AUG-881", "GSK India", 120, today + timedelta(days=300), 120.0, 160.0),
            (apollo.id, medicines_list[2].id, "GLY-412", "USV Pvt Ltd", 180, today + timedelta(days=400), 32.0, 45.0),
            (apollo.id, medicines_list[3].id, "ATV-102", "Zydus Cadila", 90, today + timedelta(days=280), 65.0, 88.0),
            (apollo.id, medicines_list[4].id, "PAN-504", "Alkem Labs", 150, today + timedelta(days=360), 40.0, 56.0),
            (apollo.id, medicines_list[5].id, "CTZ-219", "Dr. Reddy's", 200, today + timedelta(days=180), 12.0, 18.0),
            (apollo.id, medicines_list[7].id, "LAN-991", "Sanofi India", 40, today + timedelta(days=150), 450.0, 580.0), # Cold chain

            # Pharmacy 2 (MedPlus): Shortage in Dolo 650 (only 8 units!), healthy in others
            (medplus.id, medicines_list[0].id, "DL650-M1", "Micro Labs", 8, today + timedelta(days=190), 18.0, 24.0), # SHORTAGE TRIGGER
            (medplus.id, medicines_list[1].id, "AUG-912", "GSK India", 85, today + timedelta(days=250), 120.0, 160.0),
            (medplus.id, medicines_list[2].id, "GLY-311", "USV Pvt Ltd", 140, today + timedelta(days=310), 32.0, 45.0),
            (medplus.id, medicines_list[3].id, "ATV-818", "Zydus Cadila", 110, today + timedelta(days=340), 65.0, 88.0),
            (medplus.id, medicines_list[4].id, "PAN-211", "Alkem Labs", 45, today + timedelta(days=22), 40.0, 56.0), # Expiring soon
            (medplus.id, medicines_list[6].id, "AZT-303", "Alembic", 70, today + timedelta(days=200), 85.0, 115.0),

            # Pharmacy 3 (Care & Cure)
            (care.id, medicines_list[0].id, "DL650-C1", "Micro Labs", 80, today + timedelta(days=240), 18.0, 24.0),
            (care.id, medicines_list[1].id, "AUG-501", "GSK India", 15, today + timedelta(days=210), 120.0, 160.0),
            (care.id, medicines_list[8].id, "TEL-772", "Glenmark", 95, today + timedelta(days=290), 55.0, 75.0),
            (care.id, medicines_list[9].id, "MON-314", "Cipla Ltd", 110, today + timedelta(days=320), 72.0, 98.0),

            # Pharmacy 4 (Wellness)
            (wellness.id, medicines_list[0].id, "DL650-W1", "Micro Labs", 120, today + timedelta(days=260), 18.0, 24.0),
            (wellness.id, medicines_list[2].id, "GLY-902", "USV Pvt Ltd", 160, today + timedelta(days=380), 32.0, 45.0),
            (wellness.id, medicines_list[11].id, "ELC-101", "FDC Ltd", 300, today + timedelta(days=500), 15.0, 22.0),
        ]

        created_batches = []
        for ph_id, m_id, b_num, mfr, qty, exp, pur, sell in batch_configs:
            batch = MedicineBatch(
                pharmacy_id=ph_id,
                medicine_id=m_id,
                batch_number=b_num,
                manufacturer=mfr,
                quantity=qty,
                expiry_date=exp,
                purchase_price=pur,
                selling_price=sell
            )
            db.add(batch)
            db.flush()
            created_batches.append(batch)

            # Record initial inventory transaction
            db.add(InventoryTransaction(
                batch_id=batch.id,
                pharmacy_id=ph_id,
                txn_type="purchase",
                quantity_change=qty,
                note="Opening stock initialization"
            ))

        print("Generating 540 days of realistic Sales History for Apollo and MedPlus...")
        # Medicines 1 to 8 for Apollo and MedPlus
        med_ids_for_sales = [m.id for m in medicines_list[:8]]
        
        # Apollo sales
        apollo_sales = generate_daily_sales(med_ids_for_sales, n_days=540, seed=42)
        sales_records = []
        for _, row in apollo_sales.iterrows():
            sales_records.append(SalesHistory(
                pharmacy_id=apollo.id,
                medicine_id=int(row["medicine_id"]),
                sale_date=row["sale_date"],
                quantity_sold=int(row["quantity_sold"]),
                is_synthetic=True
            ))

        # MedPlus sales
        medplus_sales = generate_daily_sales(med_ids_for_sales, n_days=540, seed=108)
        for _, row in medplus_sales.iterrows():
            sales_records.append(SalesHistory(
                pharmacy_id=medplus.id,
                medicine_id=int(row["medicine_id"]),
                sale_date=row["sale_date"],
                quantity_sold=int(row["quantity_sold"]),
                is_synthetic=True
            ))

        db.bulk_save_objects(sales_records)

        print("Creating Sample Customer Requests...")
        db.add(CustomerRequest(
            customer_id=cust1.id,
            pharmacy_id=apollo.id,
            medicine_id=medicines_list[1].id, # Augmentin
            quantity=2,
            status="pending",
            pharmacy_note=None
        ))
        db.add(CustomerRequest(
            customer_id=cust2.id,
            pharmacy_id=apollo.id,
            medicine_id=medicines_list[0].id, # Dolo 650
            quantity=1,
            status="confirmed",
            pharmacy_note="Reserved at front counter for pickup."
        ))

        print("Creating Sample Stock Coordination Request...")
        # Transfer from Apollo (surplus Dolo) to MedPlus (shortage Dolo)
        db.add(StockTransferRequest(
            from_pharmacy_id=apollo.id,
            to_pharmacy_id=medplus.id,
            batch_id=created_batches[0].id,
            quantity=40,
            distance_km=4.8,
            status="recommended",
            compliance_confirmed=False,
            history=[{
                "status": "recommended",
                "actor_id": admin.id,
                "actor_role": "system_algorithm",
                "note": "AI System detected MedPlus shortage (8 units) and Apollo surplus (250 units) within 4.8 km."
            }]
        ))

        print("Creating Sample Notifications...")
        db.add(Notification(
            user_id=apollo.owner_id,
            category="expiry",
            title="Batch Expiring Soon: DL650-B2",
            message="Batch DL650-B2 (35 units) will expire in 18 days. Consider FEFO prioritized dispensing or stock transfer.",
            is_read=False,
            email_sent=True
        ))
        db.add(Notification(
            user_id=medplus.owner_id,
            category="shortage",
            title="Critical Shortage Alert: Dolo 650",
            message="Current stock (8 units) is below lead-time consumption. Recommended reorder or transfer acceptance.",
            is_read=False,
            email_sent=True
        ))
        db.add(Notification(
            user_id=admin.id,
            category="system",
            title="Pharmacy Verification Pending",
            message="City Relief Chemist - Malleshwaram submitted license KA-BLR-2024-0412 for verification.",
            is_read=False,
            email_sent=False
        ))

        print("Creating Initial Audit Logs...")
        db.add(AuditLog(
            user_id=admin.id,
            action="system_seed_initialize",
            entity="system",
            entity_id=1,
            details={"version": "1.0.0", "seeded_pharmacies": len(created_pharmacies)}
        ))

        db.commit()
        print("Database seeding completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()

