# AI-Based Medicine Shortage Prediction and Expiry Waste Reduction System

An enterprise-grade, full-stack, AI/ML-driven healthcare supply chain web application designed to forecast medicine shortages, prevent expiry-related drug waste using FEFO algorithms, enable inter-pharmacy stock coordination, digitize bills via OCR, and provide real-time public availability maps with full compliance with Indian Drug Regulatory standards (CDSCO).

---

## 🌟 Key Project Highlights & Research Contribution

1. **Multi-Horizon Demand Forecasting (7, 15, and 30 Days)**:
   - Evaluates baseline heuristics (`naive_last_period`, `moving_avg_28d`) versus supervised ML regressors (`Ridge`, `Random Forest`, `Gradient Boosting`).
   - Leakage-controlled chronological 80/20 train/test split.
   - Evaluated on **MAE**, **RMSE**, and **WAPE**.
   - Feature engineering incorporates 7/14/28/56-day rolling means, 28-day standard deviation, momentum trends, 7-day lags, and sine/cosine yearly seasonality.

2. **Shortage & Stockout Prediction Engine**:
   - Compares real-time non-expired usable inventory against daily sales velocity and supplier replenishment lead times.
   - Computes safety stock buffers (~95% service level / $Z = 1.65$).
   - Calculates **Days of Cover** and dynamically suggests reorder quantities with human-interpretable rationale.

3. **FEFO-Based Expiry Waste Reduction**:
   - Simulates First-Expiry-First-Out dispensing queues against demand projections.
   - Categorizes batches into **Expired**, **High Risk** (>50% unsold), **Medium Risk** (20–50% unsold), or **Low Risk**.
   - Recommends actionable interventions: compliant transfer, promotional priority, pause reordering, or formal quarantine/write-off disposal.
   - **Zero Expired Sales Policy**: Strictly prevents expired stock from being dispensed or shown to customers.

4. **Inter-Pharmacy Stock Coordination**:
   - Identifies acute surplus-to-deficit imbalances across participating stores within configurable radial distances using the **Haversine formula**.
   - Enforces drug regulations: verifies recipient pharmacy license, ensures $\ge 45$ days shelf life, validates cold-chain requirements, and filters non-transferable scheduled drugs.
   - Multi-step authorization workflow: Sender Approval $\rightarrow$ Receiver Approval $\rightarrow$ Statutory Compliance Checklist $\rightarrow$ Physical Stock Balance.

5. **Invoice OCR Scanner**:
   - Digitizes paper invoices and PDF delivery challans.
   - Extracts medicine name, batch number, quantity, expiry date, and unit cost with field-level confidence scoring.
   - Full human-in-the-loop verification before database persistence.

6. **Public Live Inventory Locator & OpenStreetMap**:
   - Interactive Leaflet map displaying verified participating pharmacies holding active non-expired stock.
   - Distance calculation from user location.
   - Customer availability hold request workflow with prescription acknowledgement.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Axios, React Router v6 |
| **Data Visualization** | Recharts (LineChart, AreaChart, BarChart) |
| **Geographic Mapping** | OpenStreetMap, Leaflet, React-Leaflet |
| **Backend API** | Python 3.12, FastAPI, Pydantic v2, Uvicorn |
| **AI / ML** | Scikit-Learn, Pandas, NumPy, Joblib |
| **Database** | SQLite (Dev/Demo zero-setup) / PostgreSQL (Production ready), SQLAlchemy 2.0 ORM |
| **Authentication** | JWT (JSON Web Tokens), Bcrypt password hashing, RBAC |
| **OCR & Processing** | Pillow (PIL), Heuristic Regular Expression parsing, Tesseract support |
| **Notifications** | SMTP Email Dispatcher + In-App Event History |

---

## 📁 Project Architecture & Directory Structure

```
medicine-backend-complete/
├── run_all.bat                  # One-click launcher for both Frontend & Backend
├── run_backend.bat              # Backend launcher script
├── run_frontend.bat             # Frontend launcher script
├── medicine.db                  # Pre-seeded SQLite database (~740 KB)
│
├── backend/
│   ├── app/
│   │   ├── core/                # Configuration, JWT security, auth dependencies
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── deps.py
│   │   ├── db/                  # SQLAlchemy Base & SessionLocal engine
│   │   │   ├── base.py
│   │   │   └── session.py
│   │   ├── models/              # 14 SQLAlchemy database tables
│   │   │   └── models.py
│   │   ├── routers/             # Modular REST API endpoints
│   │   │   ├── auth.py          # Register (customer/pharmacy) & login
│   │   │   ├── admin.py         # Pharmacy verification & user accounts
│   │   │   ├── medicines.py     # Master medicine definitions
│   │   │   ├── inventory.py     # Batches, sales, write-offs, expiry alerts
│   │   │   ├── search.py        # Public stock availability search + geo
│   │   │   ├── requests.py      # Customer availability requests
│   │   │   ├── ml_router.py     # Forecasting, shortages, expiry risks
│   │   │   ├── coordination.py  # Inter-pharmacy transfer workflows
│   │   │   ├── ocr_router.py    # Invoice OCR upload & verification
│   │   │   ├── notifications.py # Notification center
│   │   │   └── analytics.py     # Dashboard KPIs & aggregated charts
│   │   ├── services/            # Core business logic
│   │   │   ├── audit_service.py # Tamper-evident audit logging
│   │   │   ├── expiry_service.py# Shelf life calculation
│   │   │   ├── geo.py           # Haversine distance formula
│   │   │   └── notification_service.py # In-app and SMTP email dispatcher
│   │   ├── main.py              # FastAPI app registration & CORS
│   │   ├── seed_data.py         # Comprehensive demo dataset generator
│   │   └── seed_admin.py        # Standalone admin seeder
│   ├── ml/                      # Machine learning engine
│   │   ├── data_generator.py    # Time-series generator with seasonality & trends
│   │   ├── forecasting.py       # Baseline vs Ridge/RF/GBRegressor pipeline
│   │   ├── shortage.py          # Shortage risk and safety stock algorithms
│   │   ├── expiry_risk.py       # FEFO unsold waste probability model
│   │   ├── train_forecast.py    # Offline batch model training & metrics
│   │   └── models/              # Saved model weights (.joblib) & metrics.json
│   ├── tests/                   # Pytest test suite
│   ├── requirements.txt         # Python dependencies
│   └── .env                     # Backend configuration
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── api/                 # Axios client with JWT interceptor
    │   ├── components/          # Reusable UI components
    │   │   ├── Layout.jsx       # Responsive sidebar + top navbar
    │   │   ├── Navbar.jsx       # Notification badge + user profile
    │   │   ├── Sidebar.jsx      # Role-based menu links
    │   │   ├── StatusBadge.jsx  # Standardized risk/status chips
    │   │   ├── ConfirmModal.jsx # Action confirmation modals
    │   │   └── RegulatoryDisclaimer.jsx # CDSCO statutory compliance notices
    │   ├── context/             # AuthContext & NotificationContext
    │   ├── pages/
    │   │   ├── auth/            # Login, Customer Register, Pharmacy Register
    │   │   ├── customer/        # Medicine Locator (Leaflet map), My Requests
    │   │   ├── pharmacy/        # Dashboard, Inventory, Forecast, Shortages,
    │   │   │                    # Expiry Waste, Coordination, Invoice OCR, Inquiries
    │   │   └── admin/           # Admin Dashboard, Verifications, Users,
    │   │                        # Medicine Master, Network Transfers, Audit Logs
    │   ├── App.jsx              # Role-protected route definitions
    │   ├── main.jsx             # React entrypoint
    │   └── index.css            # Tailwind CSS directives
    ├── package.json             # NPM dependencies
    ├── vite.config.js           # Vite dev server + API proxy
    └── tailwind.config.js       # Healthcare theme styling palette
```

---

## 🚀 Installation and Windows Execution

### Prerequisites
- **Python 3.12+**
- **Node.js v18+ & npm**

### Option A: One-Click Execution (Recommended)
Simply double-click `run_all.bat` in the project root:
- Automatically initializes the database if not present.
- Launches the **FastAPI Backend** on `http://127.0.0.1:8000`.
- Launches the **React Vite Frontend** on `http://localhost:5173`.

### Option B: Manual Execution

#### 1. Backend Setup
```powershell
cd backend
.\venv312\Scripts\activate

# Install dependencies if starting fresh
pip install -r requirements.txt

# Seed sample database (Pharmacies, Medicines, Batches, 540 Days Sales)
python -m app.seed_data

# Start FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Frontend Setup
```powershell
cd frontend

# Install packages
npm install

# Start Vite dev server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 👥 Default Demo User Credentials

The database comes pre-seeded with all roles ready to test:

| Role | Email | Password | Description |
|---|---|---|---|
| **System Admin** | `admin@example.com` | `ChangeMe123` | Full administrative control, verify pharmacies, oversee network transfers, audit logs |
| **Pharmacy Owner (Surplus)** | `apollo@pharma.com` | `Pharma123` | Apollo Pharmacy (Indiranagar) - Surplus Dolo 650, active inventory, OCR bill upload |
| **Pharmacy Owner (Shortage)**| `medplus@pharma.com` | `Pharma123` | MedPlus Chemist (Koramangala) - Shortage in Dolo 650 (triggers transfer recommendation) |
| **Customer User** | `rahul@gmail.com` | `Customer123` | Search medicines on interactive map, submit availability hold requests |

*(Quick 1-click credential buttons are conveniently available on the Login screen!)*

---

## 📋 Comprehensive Database Schema (14 Tables)

1. `users`: Authentication records, role (`customer`, `pharmacy_owner`, `admin`), active status.
2. `pharmacies`: Pharmacy store details, drug license number, GPS latitude/longitude, approval status (`pending`, `verified`, `rejected`), lead time.
3. `medicines`: Global medicine definitions, brand, generic composition, category, Rx flag, cold chain flag, transferable flag.
4. `medicine_batches`: Specific batches per pharmacy, batch number, manufacturer, quantity, expiry date, purchase and selling prices.
5. `inventory_transactions`: Complete audit ledger for purchases, sales, adjustments, expired write-offs, and transfers.
6. `sales_history`: Daily aggregated medicine sales for demand modeling.
7. `customer_requests`: Patient availability hold inquiries and pharmacy responses.
8. `demand_forecasts`: Cached multi-horizon predictions, chosen model name, MAE/RMSE metrics.
9. `shortage_predictions`: Stockout risk classification, days of cover, recommended reorder quantities.
10. `expiry_risk_predictions`: FEFO-based predicted unsold quantities, ratio, and recommended actions.
11. `stock_transfer_requests`: Inter-pharmacy surplus/deficit transfers, distance, approval steps, compliance checklist.
12. `notifications`: In-app alert history and SMTP email dispatch status.
13. `invoice_uploads`: Uploaded purchase bills, OCR raw data, extraction confidence scores.
14. `audit_logs`: Tamper-evident record of administrative and inventory actions.

---

## ⚖️ Medical and Regulatory Safety Compliance

- **CDSCO / Drugs & Cosmetics Act Alignment**: Requires physical verification of Drug License numbers before pharmacies can manage stock or participate in coordination.
- **Schedule H/H1/X Controls**: Medicines marked `requires_prescription = True` strictly require valid physical doctor prescriptions upon collection.
- **Zero Expired Sales**: Expired batches are excluded from public search and cannot be sold. They must be quarantined and written off for disposal.
- **Non-Transferable Controlled Substances**: Scheduled narcotic/psychotropic drugs (`transferable = False`) are blocked from inter-pharmacy stock transfers.

---

## 🚀 Cloud Deployment Preparation (MongoDB Atlas + Render + Vercel)

### 1. Backend on Render (`render.yaml`)
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/health`
- **Required Environment Variables**:
  - `MONGODB_URI` (MongoDB Atlas connection string)
  - `MONGODB_DB_NAME=PharmaPulse`
  - `JWT_SECRET` (strong random 32+ char secret)
  - `CORS_ORIGINS=https://pharmapulse.vercel.app,http://localhost:5173`
  - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (optional Gmail App Password for OTP & ticket email alerts)

### 2. Frontend on Vercel (`frontend/vercel.json`)
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Environment Variable**:
  - `VITE_API_URL=https://<your-render-backend>.onrender.com`



