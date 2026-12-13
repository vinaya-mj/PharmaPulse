import difflib
import json
import os
import re
import time
import urllib.request
import urllib.error
from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field, field_validator

from app.core.config import settings
from app.core.deps import get_optional_user, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager

router = APIRouter(prefix="/api/chat", tags=["ai-chatbot"])

_CHAT_RATE_BUCKETS: dict[str, list[float]] = {}
CHAT_RATE_LIMIT_MAX = 25
CHAT_RATE_LIMIT_WINDOW_SEC = 60

EMERGENCY_PATTERNS = [
    r"\b(sudden|worst|thunderclap|extremely severe)\b.*\bheadache\b",
    r"\bheadache\b.*\b(weakness|numbness|difficulty speaking|slurred|vision loss|confusion)\b",
    r"\b(loss of consciousness|unconscious|fainted|passed out|seizure)\b",
    r"\b(severe allergic|anaphylaxis|swelling of (face|throat|lips|tongue)|throat swelling)\b",
    r"\b(difficulty breathing|trouble breathing|shortness of breath|cannot breathe|can't breathe)\b",
    r"\b(severe chest pain|chest pain|chest tightness|pain radiating)\b",
]


def _detect_emergency_red_flags(message: str) -> bool:
    text = (message or "").lower()
    return any(re.search(pat, text) for pat in EMERGENCY_PATTERNS)


def _check_rate_limit(key: str) -> None:
    now = time.time()
    bucket = _CHAT_RATE_BUCKETS.get(key, [])
    bucket = [t for t in bucket if now - t < CHAT_RATE_LIMIT_WINDOW_SEC]
    if len(bucket) >= CHAT_RATE_LIMIT_MAX:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Too many messages sent in a short time. Please wait a few seconds before sending another question.",
        )
    bucket.append(now)
    _CHAT_RATE_BUCKETS[key] = bucket


class ChatMessagePayload(BaseModel):
    panel: str = Field(pattern="^(customer|pharmacy|prediction|admin)$")
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: int | None = None
    lang: str | None = "en"

    @field_validator("message")
    @classmethod
    def validate_non_empty_message(cls, v: str) -> str:
        cleaned = (v or "").strip()
        if not cleaned:
            raise ValueError("Message cannot be empty")
        return cleaned


# Panel Personas and System Configurations
PANEL_CONFIGS = {
    "customer": {
        "assistant_name": "PharmaPulse Health Assistant",
        "welcome_message": "Hello! I'm your PharmaPulse Health Assistant. I can help you understand general medicine information, explore medicine availability and learn when to seek professional medical advice. What would you like help with today?",
        "suggested_questions": [
            "I have a headache. Which tablet should I choose?",
            "Is Paracetamol available near me?",
            "What is Paracetamol used for and what are its side effects?",
            "When should I consult a doctor?",
        ],
    },
    "pharmacy": {
        "assistant_name": "PharmaPulse Pharmacy Assistant",
        "welcome_message": "Hello Pharmacist! I am your Pharmacy Operations Assistant. I can assist you with adding medicines, scanning invoices with OCR, managing expiry dates, detecting dead stock, and dispensing customer QR pickups.",
        "suggested_questions": [
            "How do I add a new medicine or scan an invoice?",
            "Which medicines are currently low in stock?",
            "How do I detect and clear dead stock?",
            "How do I verify and dispense customer QR reservations?",
        ],
    },
    "prediction": {
        "assistant_name": "PharmaPulse Prediction Assistant",
        "welcome_message": "Hello! I am your AI Prediction & Forecasting Assistant. Ask me about multi-horizon demand curves, seasonal epidemiological spikes (monsoon, winter, summer), What-If simulations, and shortage risk factors.",
        "suggested_questions": [
            "What factors cause a High Shortage Risk prediction?",
            "How do seasonal multipliers affect antibiotic demand?",
            "How do I run a What-If supply simulation?",
            "Explain the 30-day forecast methodology in simple terms.",
        ],
    },
    "admin": {
        "assistant_name": "PharmaPulse Admin Assistant",
        "welcome_message": "Hello Administrator! I am your State Regulatory & Governance Assistant. I can help you verify pharmacy Form 20/21 documents, issue statewide medicine recalls, inspect shortage heatmaps, and analyze regional supply balances.",
        "suggested_questions": [
            "Which pharmacies are awaiting licence verification?",
            "How do I review uploaded pharmacy documents?",
            "How do I issue and enforce a statewide medicine recall?",
            "Explain the Shortage Risk Heatmap and regional supply balance.",
        ],
    },
}

# Symptom to therapeutic category mapping for intelligent health queries
SYMPTOM_CATEGORY_MAP = {
    "fever": ["Antipyretic", "Analgesic"],
    "temp": ["Antipyretic"],
    "temperature": ["Antipyretic"],
    "pain": ["Analgesic", "Antipyretic"],
    "headache": ["Analgesic", "Antipyretic"],
    "bodyache": ["Analgesic"],
    "infection": ["Antibiotic"],
    "bacterial": ["Antibiotic"],
    "antibiotic": ["Antibiotic"],
    "cough": ["Respiratory"],
    "cold": ["Antihistamine", "Respiratory"],
    "allergy": ["Antihistamine"],
    "sneezing": ["Antihistamine"],
    "runny nose": ["Antihistamine"],
    "acidity": ["Gastrointestinal"],
    "gas": ["Gastrointestinal"],
    "stomach": ["Gastrointestinal"],
    "heartburn": ["Gastrointestinal"],
    "sugar": ["Antidiabetic"],
    "diabetes": ["Antidiabetic"],
    "diabetic": ["Antidiabetic"],
    "blood pressure": ["Cardiovascular"],
    "bp": ["Cardiovascular"],
    "hypertension": ["Cardiovascular"],
    "dehydration": ["Electrolyte"],
    "ors": ["Electrolyte"],
}


async def _gather_live_context(panel: str, user, db) -> str:
    """Gathers dynamic live database metrics from MongoDB to ground the AI's response in real data."""
    today = date.today()
    today_str = today.isoformat()

    if panel == "customer":
        total_meds = await db["medicines"].count_documents({})
        total_pharmacies = await db["pharmacies"].count_documents({"status": {"$in": ["approved", "verified"]}})
        distinct_meds = await db["medicine_batches"].distinct(
            "medicine_id",
            {"quantity": {"$gt": 0}, "expiry_date": {"$gt": today_str}, "is_recalled": {"$ne": True}}
        )
        in_stock_meds = len(distinct_meds)
        user_res_count = 0
        if user:
            user_res_count = await db["customer_requests"].count_documents({
                "customer_id": user.id,
                "status": "pending"
            })

        return (
            f"LIVE DATABASE: {total_meds} medicines in catalog, {in_stock_meds} in stock across "
            f"{total_pharmacies} verified pharmacies. Active user QR reservations: {user_res_count}."
        )

    elif panel == "pharmacy":
        ph = None
        if user:
            ph = await db["pharmacies"].find_one({"$or": [{"owner_id": user.id}, {"user_id": user.id}]})
        if ph:
            total_batches = await db["medicine_batches"].count_documents({"pharmacy_id": ph["id"]})
            pending_res = await db["customer_requests"].count_documents({"pharmacy_id": ph["id"], "status": "pending"})
            low_stock_count = await db["medicine_batches"].count_documents({
                "pharmacy_id": ph["id"],
                "quantity": {"$gt": 0, "$lte": 25},
                "expiry_date": {"$gt": today_str}
            })
            return (
                f"PHARMACY PROFILE: '{ph.get('name')}', DL: {ph.get('drug_license_no')}, Status: {ph.get('status')}. "
                f"Active batches: {total_batches}, Pending customer QR pickups: {pending_res}, Low-stock batches: {low_stock_count}."
            )
        return "PHARMACY OPERATIONS NETWORK: FEFO batch tracking active. Smart POs, dead stock detection, and physical reconciliation available."

    elif panel == "prediction":
        forecast_count = await db["medicines"].count_documents({})
        critical_risk = await db["medicine_batches"].count_documents({
            "quantity": {"$lte": 15},
            "expiry_date": {"$gt": today_str},
            "is_recalled": {"$ne": True}
        })
        return (
            f"PREDICTION ENGINE: Forecasting demand for {forecast_count} medicines. "
            f"Currently {critical_risk} batches flagged with elevated shortage risk. Multipliers: Summer, Monsoon, Winter."
        )

    elif panel == "admin":
        pending_pharms = await db["pharmacies"].count_documents({"status": {"$in": ["pending_verification", "under_review", "additional_docs_required"]}})
        active_recalls = await db["medicine_recalls"].count_documents({"status": "active"})
        approved_count = await db["pharmacies"].count_documents({"status": "approved"})
        return (
            f"ADMIN REGULATORY CONSOLE: {pending_pharms} pharmacies awaiting state review, {approved_count} approved pharmacies. "
            f"{active_recalls} active statewide medicine recalls enforced."
        )

    return ""


STOP_WORDS = {
    "what", "medicines", "medicine", "have", "for", "with", "you", "give", "show",
    "any", "some", "tablet", "tablets", "capsule", "capsules", "syrup", "need",
    "want", "take", "does", "price", "cost", "available", "find", "check", "tell",
    "good", "best", "like", "which", "where", "when", "about", "there", "this", "that",
    "stock", "store", "stores", "pharmacy", "pharmacies", "near", "nearby", "list"
}


def _extract_recent_keywords(history: list[dict]) -> str:
    """Extracts recent messages to understand context and pronoun references (e.g. 'it', 'that')."""
    text = ""
    for h in history[-4:]:
        text += " " + h.get("content", "")
    return text.lower()


def _fuzzy_find_medicine(query_text: str, medicines: list[dict]) -> dict | None:
    """Fuzzy matches query text against medicine names, brands, and compositions, tolerating spelling errors."""
    words = [w for w in re.findall(r'[a-zA-Z0-9]+', query_text.lower()) if w not in STOP_WORDS]
    if not words:
        return None

    def get_val(obj, key):
        if isinstance(obj, dict):
            return obj.get(key)
        return getattr(obj, key, None)

    # 1. Exact token match first
    for m in medicines:
        m_name_words = set(re.findall(r'[a-zA-Z0-9]+', (get_val(m, "name") or "").lower()))
        m_brand_words = set(re.findall(r'[a-zA-Z0-9]+', (get_val(m, "brand") or "").lower()))
        if any(w in m_name_words or w in m_brand_words for w in words):
            return m

    # 2. Substring checks (only for non-stopwords with length >= 4)
    for m in medicines:
        m_name = (get_val(m, "name") or "").lower()
        m_brand = (get_val(m, "brand") or "").lower()
        if any(w in m_name or (m_brand and w in m_brand) for w in words if len(w) >= 4):
            return m

    # 3. Fuzzy match word-by-word with difflib (tolerance for spelling errors)
    med_names = {}
    for m in medicines:
        name = get_val(m, "name")
        brand = get_val(m, "brand")
        if name:
            med_names[name.lower()] = m
        if brand:
            med_names[brand.lower()] = m

    for word in words:
        if len(word) < 4:
            continue
        matches = difflib.get_close_matches(word, med_names.keys(), n=1, cutoff=0.7)
        if matches:
            return med_names[matches[0]]

    return None


# =====================================================================
# INTELLIGENT DATA-GROUNDED DOMAIN ENGINE FOR ALL 4 PANELS
# =====================================================================

async def _handle_customer_query(msg: str, user, db, history: list[dict]) -> tuple[str, list[str]]:
    """Handles Customer queries: medicine search, availability, generic alternatives, QR reservations, dashboard guide."""
    today = date.today()
    today_str = today.isoformat()
    recent_context = _extract_recent_keywords(history)
    combined = f"{msg} {recent_context}".lower()

    # Privacy filter: Strict confidentiality barrier protecting pharmacy business & admin secrets
    confidential_triggers = [
        "purchase price", "cost price", "wholesale", "supplier price", "profit margin",
        "margin", "buy price", "procurement", "vendor bill", "invoice total",
        "admin password", "secret", "token", "auth key", "jwt",
        "other customer", "patient prescription", "user list", "all users",
        "licence document", "license pdf", "internal memo"
    ]
    if any(trigger in msg.lower() for trigger in confidential_triggers):
        return (
            "🔒 **Confidentiality Notice:** As your Customer AI Assistant, I can provide medicine search, retail selling prices, store locations, and generic alternative comparisons. Internal pharmacy wholesale purchase pricing, supplier procurement records, and regulatory administrative documents are confidential and restricted to authorized store owners and state regulators.",
            [
                "Show retail medicine prices and availability",
                "How do I reserve medicines with a QR code?",
                "Find nearby verified pharmacies",
                "Show affordable generic alternatives"
            ]
        )

    # Query medicines for lookup
    all_meds = await db["medicines"].find().to_list(length=150)

    # 1. Fuzzy match specific medicine
    matched_med = _fuzzy_find_medicine(msg, all_meds)
    if not matched_med and ("it" in msg or "price" in msg or "cost" in msg or "alternative" in msg or "reserve" in msg or "stock" in msg or "available" in msg):
        matched_med = _fuzzy_find_medicine(recent_context, all_meds)

    if matched_med:
        batches = await db["medicine_batches"].find({
            "medicine_id": matched_med["id"],
            "quantity": {"$gt": 0},
            "is_recalled": {"$ne": True},
        }).sort("selling_price", 1).to_list(length=20)

        # Filter valid expiries
        batches = [b for b in batches if not b.get("expiry_date") or str(b.get("expiry_date")) > today_str]

        # Attach pharmacies
        pharm_ids = list({b["pharmacy_id"] for b in batches if b.get("pharmacy_id")})
        pharms = await db["pharmacies"].find({
            "id": {"$in": pharm_ids},
            "status": {"$in": ["approved", "verified"]}
        }).to_list(length=len(pharm_ids) + 5)
        pharm_map = {p["id"]: p for p in pharms}

        valid_batches = [(b, pharm_map[b["pharmacy_id"]]) for b in batches if b.get("pharmacy_id") in pharm_map]

        # Find bioequivalent generic alternatives
        alts = await db["medicines"].find({
            "composition": matched_med.get("composition"),
            "id": {"$ne": matched_med["id"]}
        }).to_list(length=5)

        if valid_batches:
            total_stock = sum(b.get("quantity", 0) for b, _ in valid_batches)
            lines = [
                f"### Availability for **{matched_med.get('name')}**",
                f"• **Brand Name:** {matched_med.get('brand') or 'Generic'}",
                f"• **Composition:** {matched_med.get('composition')}",
                f"• **Dosage / Strength:** {matched_med.get('strength') or 'Standard'}",
                f"• **Category:** {matched_med.get('category')}",
                f"• **Total Stock:** **{total_stock} units** currently available in {len(valid_batches)} verified store(s):\n",
                "**Stocking Pharmacies:**"
            ]
            for b, p in valid_batches[:4]:
                exp_disp = str(b.get("expiry_date", ""))[:7]
                lines.append(f"  - **{p.get('name')}** ({p.get('city') or 'Bengaluru'}, {p.get('address') or ''}): **{b.get('quantity')} units** @ **₹{float(b.get('selling_price', 0)):.2f}** (Expiry: {exp_disp})")

            lines.append("\n**What you can do:**")
            lines.append("1. **Reserve Stock:** You can reserve this medicine on the **Search Medicines** (`/customer/search`) page with a unique QR code valid for **48 hours**.")
            if alts:
                lines.append(f"2. **Generic Alternatives:** Equivalent generic option **{alts[0].get('name')}** shares the same active composition ({matched_med.get('composition')}).")
            lines.append("\n⚕️ *Safety Reminder: Medicine availability does not mean a medicine is suitable for you. Please confirm suitability, dosage, and allergies with a qualified doctor or pharmacist.*")

            suggestions = [
                f"What is {matched_med.get('name')} used for and what are its side effects?",
                f"How do I reserve {matched_med.get('name')} with QR?",
                "When should I consult a doctor?",
            ]
            return "\n".join(lines), suggestions
        else:
            lines = [
                f"### {matched_med.get('name')} – Currently Out of Stock",
                f"**{matched_med.get('name')}** ({matched_med.get('strength') or ''}) is currently out of stock or low in nearby verified pharmacies.\n",
                "**Recommended Options:**",
                "1. **Restock Alerts:** Click **'Notify When Available'** on the medicine card in the Search page to get an automatic in-app notification the moment any pharmacy restocks it.",
            ]
            if alts:
                lines.append(f"2. **Generic Alternatives:** **{alts[0].get('name')}** shares the exact same formulation ({matched_med.get('composition')}) and may be in stock.")
            return "\n".join(lines), [
                "How do restock alerts work?",
                "Find open pharmacies nearby",
                "Search other medicines in stock",
            ]

    # 2. Medically safe symptom-based conversation (never auto-recommend tablets or antibiotics)
    symptom_keywords = {
        "headache": "headache",
        "migraine": "headache",
        "fever": "fever",
        "temperature": "fever",
        "cough": "cough",
        "cold": "cold or nasal symptoms",
        "runny nose": "cold or nasal symptoms",
        "stomach pain": "stomach pain",
        "abdominal pain": "stomach pain",
        "acidity": "acidity or stomach discomfort",
        "sore throat": "sore throat",
        "body pain": "body pain",
    }
    matched_symptom = next((label for kw, label in symptom_keywords.items() if kw in msg), None)
    already_asked_triage = any(
        "could you tell me:" in (h.get("content") or "").lower()
        for h in history[-4:]
        if h.get("role") == "assistant"
    )

    if matched_symptom and not already_asked_triage:
        reply = (
            f"I'm sorry you're experiencing **{matched_symptom}**. I can provide general health information, "
            "but I cannot diagnose medical conditions or prescribe medication.\n\n"
            "Could you tell me:\n"
            f"1. How long have you had the {matched_symptom}?\n"
            "2. Is it mild, moderate, or severe?\n"
            "3. Do you have fever, vomiting, breathing difficulty, or vision changes?\n"
            "4. Have you taken any medicine already?\n"
            "5. Do you have any allergies, existing medical conditions (such as liver, kidney, stomach ulcer, or asthma), pregnancy/breastfeeding, or is this for a child or elderly person?"
        )
        return reply, [
            "Mild for 1 day, no fever or vomiting, no allergies (adult)",
            "When should I consult a doctor?",
            "Is Paracetamol available near me?",
        ]

    if already_asked_triage and any(
        w in msg for w in ["day", "hour", "mild", "moderate", "severe", "allergy", "allergies", "no fever", "adult", "child", "pregnant", "taken"]
    ):
        reply = (
            "Thank you for sharing those details. Here is general, non-prescriptive health information:\n\n"
            "• **General Care:** Rest, adequate hydration, and avoiding known triggers can help with mild symptoms.\n"
            "• **Before Using Any OTC Medicine:** Always check active ingredients to avoid accidental double-dosing, and verify with a **licensed pharmacist or doctor** if you have allergies, stomach ulcers, liver/kidney conditions, or take regular medications.\n"
            "• **Special Groups & Antibiotics:** Extra medical caution is required for **children, pregnant or breastfeeding individuals, and older adults**. Never take **antibiotics** without a valid doctor's prescription.\n"
            "• **When to See a Doctor:** Seek prompt medical evaluation if symptoms worsen, last more than 2–3 days, or come with high fever, persistent vomiting, severe pain, or breathing trouble."
        )
        return reply, [
            "Is Paracetamol available near me?",
            "When should I consult a doctor?",
            "Find nearby verified pharmacies",
        ]

    # 3. Educational questions: when to consult a doctor / medicine differences
    if any(w in msg for w in ["consult a doctor", "see a doctor", "when should i see", "difference between"]):
        if "difference between" in msg:
            reply = (
                "### Comparing Medicines Safely\n\n"
                "Medicines can differ in their **active ingredient**, **mechanism of action**, **dosage strength**, **side-effect profile**, and **contraindications** (for example, liver vs. stomach/kidney considerations).\n\n"
                "• Use **Price Comparison** (`/customer/price-comparison`) in PharmaPulse to compare verified generic equivalents that share the exact same active composition.\n"
                "• Always ask a **doctor or pharmacist** before switching between different active ingredients."
            )
            return reply, [
                "Is Paracetamol available near me?",
                "When should I consult a doctor?",
            ]
        reply = (
            "### When to Consult a Doctor\n\n"
            "You should consult a qualified doctor if:\n"
            "• Symptoms are **severe, worsening, or last longer than 2–3 days**.\n"
            "• You have a **high or persistent fever**, repeated vomiting, or inability to keep fluids down.\n"
            "• The patient is a **young child, pregnant/breastfeeding, or elderly**, or has chronic conditions (heart, liver, kidney, diabetes, asthma).\n"
            "• You need **prescription medicines or antibiotics** — never start antibiotics without a medical evaluation.\n\n"
            "🚨 **Emergency Signs:** Seek immediate emergency care for chest pain, trouble breathing, sudden severe headache, confusion, fainting, or severe allergic swelling."
        )
        return reply, [
            "I have a headache. Which tablet should I choose?",
            "Is Paracetamol available near me?",
        ]

    # 3. QR Reservation questions
    if any(w in msg for w in ["reserve", "qr", "reservation", "hold", "booking", "pickup", "counter", "collect", "dispense"]):
        reply = (
            "### QR Medicine Reservation Guide\n\n"
            "PharmaPulse makes holding medicine at verified pharmacies quick and reliable:\n\n"
            "1. **Find Medicine:** Go to **Search Medicines** (`/search`) and select the required medicine.\n"
            "2. **Choose Pharmacy:** Select a nearby pharmacy that has available stock.\n"
            "3. **Click Reserve Stock:** Choose your quantity and confirm your reservation.\n"
            "4. **Get Instant QR Pass:** A unique **QR Code** and reservation code (e.g. `PP-RES-A7B8C9`) is generated and locked for **48 hours**.\n"
            "5. **Pickup at Counter:** Present your QR pass at the pharmacy counter. The pharmacist scans it, confirms the hold, and dispenses your medicine.\n\n"
            "You can track and view all your active QR passes anytime under **My Requests** (`/my-requests`)."
        )
        return reply, [
            "Where do I view my active QR reservations?",
            "What happens if my reservation expires?",
            "Can I cancel a reservation?",
        ]

    # 4. User's own reservations status
    if any(w in msg for w in ["my reservation", "my order", "my request", "my pickup", "track", "history"]):
        if not user:
            return (
                "Please sign in to your Customer account to view your active medicine reservations and pickup QR codes.",
                ["Sign in to account", "Search medicines anonymously"]
            )
        reqs = await db["customer_requests"].find({"customer_id": user.id}).sort("id", -1).to_list(length=4)
        if reqs:
            lines = ["### Your Active & Recent Medicine Reservations:"]
            for r in reqs:
                med = await db["medicines"].find_one({"id": r.get("medicine_id")})
                pharm = await db["pharmacies"].find_one({"id": r.get("pharmacy_id")})
                med_name = med.get("name") if med else "Medicine"
                pharm_name = pharm.get("name") if pharm else "Pharmacy"
                exp_str = str(r.get("expires_at", ""))[:16] or "48h"
                lines.append(f"• **Code:** `{r.get('reservation_code') or 'PP-RES'}`\n  **{med_name}** ({r.get('quantity')} units) @ **{pharm_name}**\n  Status: **{str(r.get('status')).upper()}** | Expires: {exp_str}")
            lines.append("\nYou can view your full QR passes anytime in **My Requests**.")
            return "\n".join(lines), ["Show all my requests", "Search more medicines"]
        else:
            return (
                "You currently do not have any active reservations. Search for a medicine on the Search page and click **Reserve Stock** to generate a QR pass.",
                ["Search medicines nearby", "How does QR reservation work?"]
            )

    # 5. Generic Alternatives questions
    if any(w in msg for w in ["generic", "alternative", "substitute", "cheaper", "composition", "save money", "cost saving"]):
        return (
            "### Generic Medicine Alternative Finder\n\n"
            "PharmaPulse helps you save money by finding chemically identical, bioequivalent alternatives:\n\n"
            "• **Identical Formulations:** Matches medicines sharing the exact same Active Pharmaceutical Ingredients (API) and strengths.\n"
            "• **Side-by-Side Savings:** View transparent price comparisons showing how much you save (often 30% to 60%).\n"
            "• **How to Use:** On the **Search Medicines** page, click **'Find Generic Alternatives'** on any medicine card.\n\n"
            "⚠️ **Clinical Reminder:** Always check with your doctor or dispensing pharmacist before substituting prescription medication.",
            [
                "Is Paracetamol in stock?",
                "How do I reserve medicines with QR?",
                "Find nearby pharmacies",
            ]
        )

    # 6. Finding nearby pharmacies
    if any(w in msg for w in ["pharmacy", "pharmacies", "chemist", "store", "shop", "nearby", "location", "address", "bengaluru", "bangalore"]):
        pharms = await db["pharmacies"].find({"status": {"$in": ["approved", "verified"]}}).to_list(length=4)
        lines = ["### Verified Pharmacies Nearby:"]
        for p in pharms:
            lines.append(f"• **{p.get('name')}**\n  Address: {p.get('address')}, {p.get('city') or 'Bengaluru'}\n  Phone: {p.get('contact_phone') or 'Available on card'} | Licence: `{p.get('drug_license_no')}`")
        lines.append("\nYou can view all stores and check live distance on the **Nearby Pharmacies** (`/customer/nearby`) page.")
        return "\n".join(lines), ["Search medicines in these stores", "How does QR reservation work?"]

    # 7. Customer Dashboard Features
    if any(w in msg for w in ["dashboard", "feature", "menu", "how to use", "help"]):
        return (
            "### Customer Portal Features Overview\n\n"
            "Here is what you can do on the Customer Panel:\n"
            "1. **Search Medicines (`/search`):** Search by brand, generic name, or composition across all verified pharmacies.\n"
            "2. **Nearby Pharmacies (`/customer/nearby`):** Locate licensed medical stores near your current location.\n"
            "3. **My Requests (`/my-requests`):** Access your active QR medicine reservation passes and order history.\n"
            "4. **Restock Alerts:** Get notified the moment an out-of-stock item is replenished.\n"
            "5. **Generic Alternatives Finder:** Compare prices and find affordable substitutes.",
            [
                "Search medicines now",
                "How does QR reservation work?",
                "Where are nearby pharmacies?",
            ]
        )

    # Dynamic fallback based on catalog metrics
    total_meds = await db["medicines"].count_documents({})
    return (
        f"### PharmaPulse Customer Assistant\n\n"
        f"I can help you explore our live catalog of **{total_meds} medicines** and verified pharmacies across the network.\n\n"
        "• **Search availability:** Try asking *'Is Dolo 650 available?'* or *'Medicines for fever'*.\n"
        "• **Pricing & generic alternatives:** Ask *'How do generic alternatives work?'*.\n"
        "• **QR reservations:** Ask *'How do I reserve a medicine with QR?'*.\n"
        "• **Store finder:** Ask *'Where are nearby pharmacies?'*.",
        [
            "Is Paracetamol available nearby?",
            "How do I reserve medicines with QR?",
            "Find cheaper generic alternatives",
            "Where can I find nearby open pharmacies?",
        ]
    )


async def _handle_pharmacy_query(msg: str, user, db, history: list[dict]) -> tuple[str, list[str]]:
    """Handles Pharmacy queries: adding medicines/batches, OCR invoices, expiry management, dead stock, POs, QR dispensing."""
    today = date.today()
    today_str = today.isoformat()
    ph = None
    if user:
        ph = await db["pharmacies"].find_one({"$or": [{"owner_id": user.id}, {"user_id": user.id}]})

    # 1. Adding medicines & OCR scanning
    if any(w in msg for w in ["add", "ocr", "invoice", "upload", "bill", "batch entry", "new medicine"]):
        return (
            "### Adding Medicine Inventory & Invoice OCR\n\n"
            "You can add medicine inventory to your pharmacy in two streamlined ways:\n\n"
            "1. **Invoice OCR Scanner (`/pharmacy/ocr`):**\n"
            "   • Upload an image or PDF of your supplier/distributor invoice.\n"
            "   • The OCR engine automatically extracts Medicine Names, Batch Numbers, Expiry Dates, Quantities, and Purchase Prices.\n"
            "   • Review the extracted items, make any adjustments, and click **Confirm & Import to Batches** to credit your live inventory.\n\n"
            "2. **Manual Batch Entry (`/pharmacy/add-medicine`):**\n"
            "   • Select the medicine from the master catalogue.\n"
            "   • Enter Batch Number, Manufacturer, Quantity, Expiry Date, Purchase Price, and Selling Price.\n"
            "   • The batch is instantly registered under FEFO (First-Expired, First-Out) rules.",
            [
                "Go to Invoice OCR Scanner",
                "Go to Add Medicine Batch",
                "How does dead stock detection work?",
            ]
        )

    # 2. Low stock & reordering
    if any(w in msg for w in ["low stock", "reorder", "running out", "depletion", "buffer"]):
        if ph:
            batches = await db["medicine_batches"].find({
                "pharmacy_id": ph["id"],
                "quantity": {"$lte": 25, "$gt": 0},
                "is_recalled": {"$ne": True},
            }).sort("quantity", 1).to_list(length=5)
            batches = [b for b in batches if not b.get("expiry_date") or str(b.get("expiry_date")) > today_str]

            if batches:
                lines = [f"### Low Stock Alert for **{ph.get('name')}**:"]
                for b in batches:
                    med = await db["medicines"].find_one({"id": b.get("medicine_id")})
                    med_name = med.get("name") if med else "Medicine"
                    med_str = med.get("strength") if med else ""
                    exp_disp = str(b.get("expiry_date", ""))[:7]
                    lines.append(f"• **{med_name}** ({med_str or ''}) – Batch `{b.get('batch_number')}`: **{b.get('quantity')} units remaining** | Expiry: {exp_disp}")
                lines.append("\n**Action:** Generate a **Smart Purchase Order** (`/pharmacy/purchase-orders`) to replenish inventory before stockouts occur.")
                return "\n".join(lines), ["Create Smart Purchase Order", "View Dead Stock", "Reconcile Stock"]
            else:
                return (
                    f"### Stock Status for **{ph.get('name')}**\nAll inventory batches currently maintain healthy safety buffers (>25 units).",
                    ["View Dead Stock", "Stock Reconciliation", "Smart Purchase Orders"]
                )
        return (
            "**Low Stock Management:** PharmaPulse flags inventory batches falling below safety thresholds. Open **Low Stock Alerts** (`/pharmacy/low-stock`) or use **Smart Purchase Orders** to automate reordering.",
            ["How do Smart POs work?", "How to add medicines?"]
        )

    # 3. Dead stock detection
    if any(w in msg for w in ["dead stock", "stagnant", "unsold", "slow", "clearance", "locked capital", "markdown"]):
        return (
            "### Dead Stock Detection & Clearance Protocol (`/pharmacy/dead-stock`)\n\n"
            "PharmaPulse identifies capital stagnation across your inventory:\n\n"
            "• **Non-Moving Stock:** Batches with zero sales transactions over **60+ consecutive days**.\n"
            "• **Slow-Moving Stock:** Batches selling fewer than 5 units per month.\n"
            "• **Total Locked Capital:** Calculates the exact monetary value in rupees (₹) frozen in stagnant inventory.\n\n"
            "**Actionable Strategies:**\n"
            "1. **FEFO Clearance Discount:** Apply a 15%–25% markdown to sell batches before expiration.\n"
            "2. **Inter-Pharmacy Stock Transfer (`/pharmacy/coordination`):** Offer surplus stock to nearby partner hospital pharmacies.\n"
            "3. **Freeze Reorders:** Halt new purchase orders for stagnant molecules.",
            [
                "Open Dead Stock Detection",
                "How do Stock Transfers work?",
                "Conduct Stock Reconciliation",
            ]
        )

    # 4. QR Pickup Dispense at Counter
    if any(w in msg for w in ["qr", "reservation", "pickup", "dispense", "counter", "collect", "scan", "patient request"]):
        return (
            "### Counter QR Dispensing Instructions (`/pharmacy/requests`)\n\n"
            "When a patient visits your counter with a PharmaPulse QR pass:\n\n"
            "1. Open **Patient Requests & QR Pickup** on your dashboard.\n"
            "2. Click **Scan / Verify QR** or type the customer's reservation code (e.g. `PP-RES-A7B8C9`).\n"
            "3. The system validates the code, checking medicine name, quantity, and 48-hour hold expiration.\n"
            "4. Click **Confirm & Dispense**. The system automatically:\n"
            "   • Decrements your active batch inventory.\n"
            "   • Records an official sale transaction in `inventory_transactions`.\n"
            "   • Dispatches a pickup confirmation notification to the customer.",
            [
                "Go to Patient Requests",
                "How to add medicines?",
                "How does Stock Reconciliation work?",
            ]
        )

    # 5. Stock Reconciliation
    if any(w in msg for w in ["reconcil", "physical count", "shelf count", "audit", "variance", "discrepancy"]):
        return (
            "### Physical Stock Reconciliation (`/pharmacy/stock-reconciliation`)\n\n"
            "Ensure your physical dispensary stock perfectly matches your digital database:\n\n"
            "1. **Open Reconciliation Sheet:** Review your system batch counts.\n"
            "2. **Enter Physical Count:** Count actual blister packs or bottles on your shelves.\n"
            "3. **Analyze Variance Report:**\n"
            "   • **Missing Stock:** Potential shrinkage, unrecorded sales, or breakage.\n"
            "   • **Excess Stock:** Unrecorded receipts or customer returns.\n"
            "   • **Matched Stock:** Verified 100% accurate.\n"
            "4. **Confirm Adjustment:** Click **Confirm Correction** to adjust system batches and generate a timestamped audit trail entry.",
            [
                "Open Stock Reconciliation",
                "View Smart Purchase Orders",
                "View Dead Stock Detection",
            ]
        )

    # 6. Smart Purchase Orders
    if any(w in msg for w in ["po", "purchase order", "supplier", "distributor", "reorder", "shortlist", "restock"]):
        return (
            "### Smart Purchase Orders & Restock Engine (`/pharmacy/purchase-orders`)\n\n"
            "Automate inventory replenishment with AI-backed consumption forecasts and safety lead times:\n\n"
            "1. **Smart Restock Shortlist:** Automatically calculates days of supply, 30-day burn rates, and reorder points to identify which medicines are in critical or high stockout risk.\n"
            "2. **Multi-Item Selection:** Select multiple recommended items from the shortlist, adjust quantities, or add manual medicines.\n"
            "3. **Supplier Selection:** Choose your distributor (e.g. MedSupply, Cipla, SunPharma) and issue the PO.\n"
            "4. **Lifecycle Tracking:** Track orders through `Pending` ➔ `Ordered / Issued` ➔ `Received` ➔ `Cancelled`.\n"
            "5. **Automatic Inventory Batch Crediting:** When your shipment physically arrives, click **Receive Shipment**. The system credits your active batches and logs a purchase transaction under FEFO principles.",
            [
                "Open Smart Purchase Orders",
                "Check AI Shortage Predictions",
                "Check Low Stock Alerts",
            ]
        )

    # 7. AI Demand & Shortage Predictions
    if any(w in msg for w in ["demand", "forecast", "prediction", "shortage", "trend", "seasonal", "simulation", "what-if"]):
        return (
            "### AI Demand & Shortage Predictions (`/pharmacy/predictions`)\n\n"
            "A unified intelligence center combining lead-time safety stock modeling and predictive demand forecasting:\n\n"
            "• **Shortage Early Warning Matrix:** Flags impending stockouts before supplies deplete using supplier lead times and daily velocity.\n"
            "• **Multi-Horizon Demand Forecasting:** Visualizes 7, 14, and 30-day projected sales trends with statistical confidence bounds.\n"
            "• **Seasonal Epidemiological Spikes:** Evaluates weather and monsoon disease spikes (dengue, viral fevers, respiratory) impacting medicine demand.\n"
            "• **What-If Scenario Simulation:** Model demand surges (e.g. +25%) and distributor delays to see their impact on days of inventory.",
            [
                "Open AI Demand & Shortage Predictions",
                "Generate Smart Purchase Order",
                "View Expiry Waste Reduction",
            ]
        )

    # 8. Expiry Waste Reduction & Loss Reports
    if any(w in msg for w in ["expiry", "waste", "loss report", "quarantine", "fefo", "discount"]):
        return (
            "### Expiry Waste Reduction & Loss Reports (`/pharmacy/expiry-risk` & `/pharmacy/expiry-report`)\n\n"
            "Minimize medicine write-offs and manage expiring inventory:\n\n"
            "• **Expiry Alerts (`/pharmacy/expiry-risk`):** Highlights batches expiring within 30, 60, and 90 days.\n"
            "• **Markdown Strategies:** Suggests promotional clearance discounts (15%–30%) on near-expiry batches to sell before expiration.\n"
            "• **Inter-Pharmacy Transfers (`/pharmacy/coordination`):** Transfer surplus near-expiry stock to high-demand hospital dispensaries.\n"
            "• **Loss Reports (`/pharmacy/expiry-report`):** Full audit logs of quarantined expired batches with total financial loss calculations.",
            [
                "Open Expiry Waste Reduction",
                "View Expiry & Loss Reports",
                "Inter-Pharmacy Stock Transfers",
            ]
        )

    # 9. Sales Management & Pharmacy Profile
    if any(w in msg for w in ["sales", "revenue", "bill", "profile", "licence", "license", "address", "phone"]):
        return (
            "### Sales Management & Store Profile\n\n"
            "• **Sales Management (`/pharmacy/sales`):** Record walk-in counter sales, auto-decrement inventory using First-Expired First-Out (FEFO), and analyze daily revenue.\n"
            "• **Pharmacy Profile (`/pharmacy/profile`):** View your CDSCO Drug Licence details, registered address, operational phone, and verification badge.\n"
            "• **Stock Coordination (`/pharmacy/coordination`):** Request stock transfers from nearby pharmacies or fulfill transfer requests to avoid local shortages.",
            [
                "Open Sales Management",
                "View Pharmacy Profile",
                "Open Stock Coordination",
            ]
        )

    # Default Pharmacy Assistant Guidance
    return (
        "### PharmaPulse Pharmacy Assistant\n\n"
        "I am your dedicated operations assistant for your licensed pharmacy. I can guide you on:\n\n"
        "1. **Dashboard Overview (`/pharmacy/dashboard`):** Real-time summary of stock, sales, reservations, and shortages.\n"
        "2. **Medicine Inventory & Batches (`/pharmacy/inventory` & `/pharmacy/batches`):** Live batch quantities, prices, and FEFO expiry rules.\n"
        "3. **Add New Medicine & Batch (`/pharmacy/add-medicine`):** Single-step registration and OCR invoice imports.\n"
        "4. **Smart Purchase Orders (`/pharmacy/purchase-orders`):** Restock shortlist, supplier orders, and automatic batch crediting.\n"
        "5. **Patient Requests & QR Pickup (`/pharmacy/requests`):** Scan or enter patient QR passes to dispense held medicines.\n"
        "6. **AI Demand & Shortage Predictions (`/pharmacy/predictions`):** Lead-time safety stock, demand curves, and What-If simulations.\n"
        "7. **Dead Stock & Stock Audits (`/pharmacy/dead-stock` & `/pharmacy/stock-reconciliation`):** Clear stagnant capital and reconcile shelf counts.",
        [
            "How do Smart Purchase Orders work?",
            "How do I scan and dispense customer QR pickups?",
            "Open AI Demand & Shortage Predictions",
            "How do I add new medicines or scan invoices?",
        ]
    )


async def _handle_admin_query(msg: str, user, db, history: list[dict]) -> tuple[str, list[str]]:
    """Handles Admin queries: pharmacy verification, document reviews, recall monitoring, shortage heatmap, regional supply."""
    is_admin = user and getattr(user, "role", None) in ("admin", "state_admin", "STATE_ADMIN")

    # 1. Pharmacy verification & document review
    if any(w in msg for w in ["verify", "verification", "document", "licence", "license", "form 20", "form 21", "approve", "reject", "applicant", "pending"]):
        pending_pharms = await db["pharmacies"].find({
            "status": {"$in": ["pending_verification", "under_review", "additional_docs_required"]}
        }).to_list(length=5)

        lines = ["### Pharmacy Licence Verification (`/admin/verification`)\n"]
        if is_admin and pending_pharms:
            lines.append(f"Currently, **{len(pending_pharms)} pharmacies** are awaiting state regulatory review:\n")
            for p in pending_pharms:
                lines.append(f"• **{p.get('name')}** (DL: `{p.get('drug_license_no')}` | City: {p.get('city') or 'Bengaluru'})\n  Status: **{str(p.get('status')).upper()}** | Document: {p.get('license_doc_name') or 'Uploaded'}")
            lines.append("\n**Administrative Workflow:**")
            lines.append("1. **Live Document Preview:** Open the submitted Form 20/21 PDF or high-res image directly in the preview modal.")
            lines.append("2. **Approve Application:** Unlocks the chemist's dashboard and enables customer inventory search.")
            lines.append("3. **Reject / Request Additional Docs:** Dispatches an immediate official notification with the administrative reason.")
        else:
            lines.append("All pharmacy applications submitted with Form 20/21 Drug Licences are inspected here.")
            lines.append("Administrators can preview uploaded documents, verify statutory authenticity, and approve or reject accounts with full audit logging.")

        return "\n".join(lines), [
            "Open Pharmacy Verification",
            "Show statewide medicine recalls",
            "View Shortage Risk Heatmap",
        ]

    # 2. Statewide Medicine Recall monitoring
    if any(w in msg for w in ["recall", "quarantine", "contaminated", "block batch", "emergency alert", "compromised"]):
        recalls = await db["medicine_recalls"].find().sort("id", -1).to_list(length=3)
        lines = ["### Medicine Recall & Batch Quarantine Protocol (`/admin/recalls`)\n"]
        if recalls:
            lines.append(f"**Active Regulatory Recalls ({len(recalls)} registered):**")
            for r in recalls:
                med = await db["medicines"].find_one({"id": r.get("medicine_id")})
                med_name = med.get("name") if med else "Medicine"
                lines.append(f"• **{r.get('recall_code')}** – {med_name} (Batch: `{r.get('batch_number')}`)\n  Severity: **{r.get('severity')}** | Reason: {r.get('reason')} | Affected Stores: {r.get('affected_pharmacies_count')}")
        else:
            lines.append("No active recalls currently enforced.")

        lines.append("\n**How to issue a statewide recall:**")
        lines.append("1. Specify Medicine Name, Batch Number (or `ALL` batches), Reason, and Severity level.")
        lines.append("2. Click **Issue Recall Order**. The system immediately:")
        lines.append("   • Quarantines all matching batches statewide (`is_recalled = True`).")
        lines.append("   • Removes batches from customer search and blocks QR reservations.")
        lines.append("   • Broadcasts an urgent regulatory alert notification to all holding pharmacies.")
        return "\n".join(lines), ["Issue new recall", "Inspect Shortage Heatmap", "Regional Supply Analysis"]

    # 3. Shortage Heatmap & Regional Supply
    if any(w in msg for w in ["heatmap", "shortage", "cluster", "regional", "supply", "district", "deficit", "surplus"]):
        return (
            "### Shortage Risk Heatmap & Regional Supply Intelligence\n\n"
            "• **Shortage Risk Heatmap (`/admin/heatmap`):**\n"
            "  Visualizes district-level medicine availability across Karnataka with color-coded risk clusters:\n"
            "  - 🟢 **Green (Adequate Buffer):** >150 units in regional network.\n"
            "  - 🟡 **Yellow (Moderate Stock):** 50–150 units buffer.\n"
            "  - 🔴 **Red (Critical Shortage):** <50 units. High priority for stock redirection.\n\n"
            "• **Regional Supply Analysis (`/admin/regional-supply`):**\n"
            "  Calculates regional **Days of Supply (DoS)** based on 30-day consumption velocity.\n"
            "  Identifies surplus districts (DoS > 45d) and severe deficit districts (DoS < 7d) to guide distributor stock rebalancing.",
            [
                "View Shortage Heatmap",
                "View Regional Supply Analysis",
                "Review pending pharmacies",
            ]
        )

    # 4. Admin Dashboard Overview
    if any(w in msg for w in ["dashboard", "overview", "feature", "menu", "help"]):
        return (
            "### State Admin Console Overview\n\n"
            "Administrative features available on your console:\n"
            "1. **Pharmacy Verification (`/admin/verification`):** Review Form 20/21 licences and approve chemist registrations.\n"
            "2. **Medicine Recall Monitoring (`/admin/recalls`):** Enforce batch quarantines across all registered pharmacies.\n"
            "3. **Shortage Heatmap (`/admin/heatmap`):** Map real-time regional stock levels.\n"
            "4. **Regional Supply Analysis (`/admin/regional-supply`):** Monitor district days-of-supply metrics.\n"
            "5. **Audit Logs (`/admin/audit-logs`):** Full security audit trail of administrative actions.",
            [
                "Which pharmacies are awaiting verification?",
                "How do I issue a medicine recall?",
                "View Shortage Heatmap",
            ]
        )

    # Default Admin Assistant Guidance
    return (
        "### PharmaPulse Admin Assistant\n\n"
        "I provide state regulatory and governance support for administrators:\n\n"
        "• **Pharmacy Licence Verification:** Inspect submitted Form 20/21 documents and manage approvals.\n"
        "• **Medicine Recall Enforcement:** Issue batch quarantine orders and broadcast emergency alerts.\n"
        "• **Shortage Risk Heatmap:** Track district-level medicine availability and supply deserts.\n"
        "• **Regional Supply Analysis:** Compare daily consumption rates vs. inventory buffers.",
        [
            "Which pharmacies are awaiting verification?",
            "How do I review uploaded pharmacy documents?",
            "How do I issue a medicine recall?",
            "Explain Shortage Risk Heatmap and regional supply balance.",
        ]
    )


def _handle_prediction_query(msg: str, user, db, history: list[dict]) -> tuple[str, list[str]]:
    """Handles AI Prediction queries: shortage forecasts, seasonal multipliers, what-if simulations, risk factor models."""
    # 1. Seasonal demand models
    if any(w in msg for w in ["season", "monsoon", "winter", "summer", "weather", "epidemiol", "rain"]):
        return (
            "### Seasonal Epidemiological Demand Model\n\n"
            "PharmaPulse adjusts baseline historical burn rates using empirical seasonal coefficients across therapeutic categories:\n\n"
            "• **Monsoon (Rainy Season):**\n"
            "  Elevated incidence of water-borne pathogens, gastroenteritis, and dengue/chikungunya viral fevers.\n"
            "  - **Antibiotics & Antidiarrheals:** **+45% to +60% demand surge**.\n"
            "  - **Antipyretics (Paracetamol):** **+35% surge**.\n\n"
            "• **Winter Season:**\n"
            "  Surge in upper respiratory tract infections, bronchospasm, and viral influenza.\n"
            "  - **Antihistamines, Bronchodilators & Cough Syrups:** **+40% to +75% demand surge**.\n\n"
            "• **Summer Season:**\n"
            "  Dehydration, heat exhaustion, and skin conditions.\n"
            "  - **ORS, Electrolytes & Dermatologicals:** **+30% to +50% demand surge**.\n\n"
            "Interactive day-by-day projection curves are visualised on the **Demand Forecast** (`/pharmacy/forecast`) page.",
            [
                "How does What-If simulation work?",
                "What factors cause High Shortage Risk?",
                "Show 30-day forecast curves",
            ]
        )

    # 2. What-If Simulation queries
    if any(w in msg for w in ["what-if", "what if", "simulation", "simulate", "scenario", "stress test"]):
        return (
            "### What-If Supply Chain Simulator (`/pharmacy/forecast`)\n\n"
            "The simulator stress-tests pharmacy inventory against unexpected supply and demand shocks:\n\n"
            "• **Simulate Demand Surges:** Model variations of **+10%, +20%, +30%**, or **-15%** in patient demand.\n"
            "• **Supplier Lead-Time Delays:** Test what happens if distributor delivery is delayed by **3 to 14 days**.\n"
            "• **Comparative Projection:** Displays side-by-side curves comparing your baseline stockout trajectory vs. the simulated stress scenario.\n"
            "• **Key Metrics Output:** Informs you exactly how many days of supply remain and the required safety buffer.",
            [
                "Run a What-If simulation",
                "Explain shortage risk weights",
                "Check seasonal demand multipliers",
            ]
        )

    # 3. Factor explanations / Shortage risk methodology
    if any(w in msg for w in ["factor", "explain", "risk", "weight", "why", "methodology", "model", "how does it work", "simple"]):
        return (
            "### AI Prediction Factor Decomposition\n\n"
            "Shortage predictions are computed through four transparent, weighted components:\n\n"
            "1. **Daily Burn Rate (40% Weight):**\n"
            "   Calculates the velocity of unit consumption over the trailing 30 and 60 days.\n\n"
            "2. **Supplier Lead Time Buffer (25% Weight):**\n"
            "   Compares supplier restock delivery lead time (e.g. 5–7 days) against remaining inventory days-of-supply.\n\n"
            "3. **FEFO Expiry Depreciation (20% Weight):**\n"
            "   Evaluates upcoming batch expiration dates. Batches expiring within the horizon cannot satisfy future demand.\n\n"
            "4. **Seasonal Multiplier (15% Weight):**\n"
            "   Applies active climate and epidemiological multipliers (Monsoon, Winter, Summer).\n\n"
            "Scores map to **Low Risk** (healthy buffer), **Medium Risk** (reorder advised), and **High Risk** (stockout imminent within 7–14 days).",
            [
                "Explain Monsoon seasonal factors",
                "How do I run a What-If simulation?",
                "View Demand Forecasts",
            ]
        )

    # 4. Expiry-Risk Analysis
    if any(w in msg for w in ["expiry", "waste", "depreciation", "spoilage", "expired"]):
        return (
            "### AI Expiry Waste Prediction (`/pharmacy/expiry-reduction`)\n\n"
            "The expiry waste reduction model prevents expired medicine write-offs:\n\n"
            "• **FEFO Trajectory Matching:** Compares batch expiration dates with current sales consumption rate.\n"
            "• **Risk Classification:** Batches where `Stock Quantity > (Days to Expiry × Daily Sales)` are flagged with Elevated Expiry Risk.\n"
            "• **Automated Interventions:** Suggests timely FEFO clearance markdowns (15%–25%) or inter-pharmacy stock coordination before items expire.",
            [
                "Explain What-If simulation",
                "What factors cause High Shortage Risk?",
                "View seasonal demand models",
            ]
        )

    # Default Prediction Assistant Guidance
    return (
        "### PharmaPulse Prediction Assistant\n\n"
        "I specialize in machine learning demand forecasting and supply chain analytics:\n\n"
        "• **Multi-Horizon Forecasts:** 7-day, 14-day, and 30-day projected demand curves.\n"
        "• **Seasonal Epidemiological Spikes:** Monsoon (+45%–60% antibiotics), Winter (+40%–75% respiratory), Summer (+30%–50% electrolytes).\n"
        "• **What-If Simulations:** Model sudden demand surges and distributor delivery delays.\n"
        "• **Factor Attribution:** Understand the exact 4-factor risk decomposition (Burn rate 40%, Lead time 25%, FEFO 20%, Seasonal 15%).",
        [
            "What factors cause a High Shortage Risk prediction?",
            "How do seasonal multipliers affect antibiotic demand?",
            "How do I run a What-If supply simulation?",
            "Explain the 30-day forecast methodology in simple terms.",
        ]
    )


# =====================================================================
# REAL AI MODEL CALL WITH FALLBACK TO INTELLIGENT DOMAIN ENGINE
# =====================================================================

def _query_ai_model(system_prompt: str, user_message: str, live_context: str, history: list[dict]) -> str | None:
    """
    Queries live AI model (Google Gemini or OpenAI) if configured.
    Falls back cleanly if keys are absent or network is offline.
    """
    # 1. Check Google Gemini Key
    gemini_key = settings.GEMINI_API_KEY or settings.GOOGLE_API_KEY or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if gemini_key:
        model = settings.AI_MODEL or "gemini-1.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={gemini_key}"

        context_turns = []
        for h in history[-4:]:
            role = "user" if h.get("role") == "user" else "model"
            context_turns.append(f"{role.upper()}: {h.get('content', '')}")

        history_str = "\n".join(context_turns) if context_turns else "None"
        prompt_text = (
            f"{system_prompt}\n\n"
            f"REAL-TIME DATABASE CONTEXT:\n{live_context}\n\n"
            f"CONVERSATION HISTORY:\n{history_str}\n\n"
            f"USER'S LATEST QUESTION:\n{user_message}\n\n"
            "Instructions: Answer clearly, accurately, and politely in markdown. Give step-by-step explanations when asked."
        )

        payload = {
            "contents": [
                {"parts": [{"text": prompt_text}]}
            ],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 800,
            }
        }

        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["candidates"][0]["content"]["parts"][0]["text"]
        except Exception:
            pass

    # 2. Check OpenAI Key
    openai_key = settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY")
    if openai_key:
        url = "https://api.openai.com/v1/chat/completions"
        messages = [
            {"role": "system", "content": f"{system_prompt}\n\nLive Database Context:\n{live_context}"}
        ]
        for h in history[-4:]:
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
        messages.append({"role": "user", "content": user_message})

        payload = {
            "model": "gpt-4o-mini",
            "messages": messages,
            "temperature": 0.3,
            "max_tokens": 800,
        }

        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {openai_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"]
        except Exception:
            pass

    return None


# Localized Panel Configurations for English, Kannada, Hindi, Telugu, Tamil, and Malayalam
LOCALIZED_PANEL_CONFIGS = {
    "kn": {
        "customer": {
            "assistant_name": "ಫಾರ್ಮಾಪಲ್ಸ್ ಗ್ರಾಹಕ ಎಐ ಸಹಾಯಕ",
            "welcome_message": "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಮೀಸಲಾದ ಗ್ರಾಹಕ ಎಐ ಸಹಾಯಕ. ಔಷಧಿಗಳನ್ನು ಹುಡುಕಲು, ಲೈವ್ ಸ್ಟಾಕ್ ಪರಿಶೀಲಿಸಲು, ಜೆನೆರಿಕ್ ಪರ್ಯಾಯಗಳನ್ನು ತಿಳಿಯಲು ಮತ್ತು ಕ್ಯೂಆರ್ ಪಾಸ್ ನಿರ್ವಹಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
            "suggested_questions": [
                "ಹತ್ತಿರದಲ್ಲಿ ಪ್ಯಾರಸಿಟಮಾಲ್ ಅಥವಾ ಡೋಲೋ-650 ಸ್ಟಾಕ್ ಇದೆಯೇ?",
                "ಕ್ಯೂಆರ್ ಕೋಡ್ ಮೂಲಕ ಔಷಧಿಗಳನ್ನು ರಿಸರ್ವ್ ಮಾಡುವುದು ಹೇಗೆ?",
                "ನನ್ನ ಹಣ ಉಳಿಸುವ ಜೆನೆರಿಕ್ ಪರ್ಯಾಯಗಳು ಯಾವುವು?",
                "ಹತ್ತಿರದ ತೆರೆದಿರುವ ಮೆಡಿಕಲ್ ಶಾಪ್‌ಗಳು ಎಲ್ಲಿವೆ?",
            ]
        },
        "pharmacy": {
            "assistant_name": "ಫಾರ್ಮಾಪಲ್ಸ್ ಫಾರ್ಮಸಿ ಎಐ ಸಹಾಯಕ",
            "welcome_message": "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಫಾರ್ಮಸಿ ಆಪರೇಷನ್ಸ್ ಸಹಾಯಕ. ಹೊಸ ಔಷಧಿಗಳನ್ನು ಸೇರಿಸುವುದು, ಒಸಿಆರ್ ಬಿಲ್ ಸ್ಕ್ಯಾನಿಂಗ್, ಮುಕ್ತಾಯ ನಿರ್ವಹಣೆ ಮತ್ತು ಡೆಡ್ ಸ್ಟಾಕ್ ಕ್ಲಿಯರೆನ್ಸ್‌ನಲ್ಲಿ ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.",
            "suggested_questions": [
                "ಹೊಸ ಔಷಧಿಯನ್ನು ಹೇಗೆ ಸೇರಿಸುವುದು ಅಥವಾ ಬಿಲ್ ಸ್ಕ್ಯಾನ್ ಮಾಡುವುದು ಹೇಗೆ?",
                "ಯಾವ ಔಷಧಿಗಳು ಪ್ರಸ್ತುತ ಕಡಿಮೆ ಸ್ಟಾಕ್‌ನಲ್ಲಿವೆ?",
                "ಮಾರಾಟವಾಗದ ಡೆಡ್ ಸ್ಟಾಕ್ ಅನ್ನು ಪತ್ತೆಹಚ್ಚುವುದು ಹೇಗೆ?",
                "ಗ್ರಾಹಕರ ಕ್ಯೂಆರ್ ಕೋಡ್ ಪರಿಶೀಲಿಸಿ ಔಷಧಿ ನೀಡುವುದು ಹೇಗೆ?",
            ]
        },
        "prediction": {
            "assistant_name": "ಫಾರ್ಮಾಪಲ್ಸ್ ಮುನ್ಸೂಚನೆ ಎಐ ಸಹಾಯಕ",
            "welcome_message": "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಎಐ ಮುನ್ಸೂಚನೆ ಸಹಾಯಕ. 30 ದಿನಗಳ ಬೇಡಿಕೆ ಮುನ್ಸೂಚನೆ, ಕಾಲೋಚಿತ ರೋಗಗಳ ಏರಿಳಿತಗಳು ಮತ್ತು ಕೊರತೆಯ ಅಪಾಯದ ವಿಶ್ಲೇಷಣೆಯ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಿ.",
            "suggested_questions": [
                "ಹೆಚ್ಚಿನ ಕೊರತೆ ಅಪಾಯದ ಮುನ್ಸೂಚನೆಗೆ ಕಾರಣವಾಗುವ ಅಂಶಗಳು ಯಾವುವು?",
                "ಮಳೆಗಾಲದ ಹೆಚ್ಚಳವು ಆಂಟಿಬಯೋಟಿಕ್ ಬೇಡಿಕೆಯ ಮೇಲೆ ಹೇಗೆ ಪರಿಣಾಮ ಬೀರುತ್ತದೆ?",
                "ಸರಬರಾಜು ಸಿಮ್ಯುಲೇಶನ್ ರನ್ ಮಾಡುವುದು ಹೇಗೆ?",
                "30-ದಿನಗಳ ಮುನ್ಸೂಚನೆಯ ವಿಧಾನವನ್ನು ವಿವರಿಸಿ.",
            ]
        },
        "admin": {
            "assistant_name": "ಫಾರ್ಮಾಪಲ್ಸ್ ಅಡ್ಮಿನ್ ಎಐ ಸಹಾಯಕ",
            "welcome_message": "ನಮಸ್ಕಾರ ಅಡ್ಮಿನಿಸ್ಟ್ರೇಟರ್! ನಾನು ನಿಮ್ಮ ರಾಜ್ಯ ನಿಯಂತ್ರಣ ಮತ್ತು ಆಡಳಿತ ಸಹಾಯಕ. ಫಾರ್ಮ್ 20/21 ಡ್ರಗ್ ಲೈಸೆನ್ಸ್ ಪರಿಶೀಲನೆ, ರಾಜ್ಯಾದ್ಯಂತ ಔಷಧಿ ಹಿಂಪಡೆಯುವಿಕೆ (Recall) ಮತ್ತು ಕೊರತೆ ಹೀಟ್‌ಮ್ಯಾಪ್ ವಿಶ್ಲೇಷಣೆಯಲ್ಲಿ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.",
            "suggested_questions": [
                "ಯಾವ ಫಾರ್ಮಸಿಗಳು ಪರವಾನಗಿ ಪರಿಶೀಲನೆಗಾಗಿ ಬಾಕಿಯಿವೆ?",
                "ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಫಾರ್ಮಸಿ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸುವುದು ಹೇಗೆ?",
                "ರಾಜ್ಯಾದ್ಯಂತ ಔಷಧಿ ಹಿಂಪಡೆಯುವಿಕೆ (Recall) ಆದೇಶ ನೀಡುವುದು ಹೇಗೆ?",
                "ಕೊರತೆಯ ಅಪಾಯದ ಹೀಟ್‌ಮ್ಯಾಪ್ ಅನ್ನು ವಿವರಿಸಿ.",
            ]
        }
    },
    "hi": {
        "customer": {
            "assistant_name": "फार्मापल्स ग्राहक एआई सहायक",
            "welcome_message": "नमस्ते! मैं आपका समर्पित ग्राहक एआई सहायक हूँ। मैं आपको दवाएं खोजने, दुकानों में लाइव उपलब्धता जांचने, जेनेरिक विकल्पों की तुलना करने और क्यूआर पास ट्रैक करने में मदद कर सकता हूँ। मैं आपकी क्या मदद करूँ?",
            "suggested_questions": [
                "क्या पास में पैरासिटामोल या डोलो-650 स्टॉक में है?",
                "क्यूआर कोड से दवाएं कैसे आरक्षित करें?",
                "पैसे बचाने वाले जेनेरिक विकल्प कौन से हैं?",
                "निकटतम खुली फार्मेसियां कहाँ मिलेंगी?",
            ]
        },
        "pharmacy": {
            "assistant_name": "फार्मापल्स फार्मेसी एआई सहायक",
            "welcome_message": "नमस्ते फार्मासििस्ट! मैं आपका फार्मेसी संचालन सहायक हूँ। दवाएं जोड़ने, ओसीआर से बिल स्कैन करने, एक्सपायरी प्रबंधित करने और डेड स्टॉक हटाने में मैं आपकी सहायता कर सकता हूँ।",
            "suggested_questions": [
                "नई दवा कैसे जोड़ें या बिल स्कैन कैसे करें?",
                "किन दवाओं का स्टॉक वर्तमान में कम है?",
                "डेड स्टॉक का पता कैसे लगाएं और हटाएं?",
                "ग्राहक के क्यूआर पास को सत्यापित कर दवा कैसे दें?",
            ]
        },
        "prediction": {
            "assistant_name": "फार्मापल्स पूर्वानुमान एआई सहायक",
            "welcome_message": "नमस्ते! मैं आपका एआई पूर्वानुमान सहायक हूँ। 30 दिनों के मांग वक्र, मौसमी बीमारियों के प्रभाव और दवा कमी के जोखिम कारकों के बारे में मुझसे पूछें।",
            "suggested_questions": [
                "दवा कमी के उच्च जोखिम पूर्वानुमान के क्या कारक हैं?",
                "मानसून का प्रभाव एंटीबायोटिक मांग पर कैसे पड़ता है?",
                "सप्लाई सिमुलेशन कैसे चलाएं?",
                "30-दिवसीय पूर्वानुमान पद्धति को सरल भाषा में समझाएं।",
            ]
        },
        "admin": {
            "assistant_name": "फार्मापल्स एडमिन एआई सहायक",
            "welcome_message": "नमस्ते प्रशासक! मैं आपका राज्य विनियामक एवं प्रशासनिक सहायक हूँ। फॉर्म 20/21 लाइसेंस सत्यापन, दवा वापसी (Recall) और दवा कमी हीटमैप में मैं आपकी मदद कर सकता हूँ।",
            "suggested_questions": [
                "कौन सी फार्मेसियां लाइसेंस सत्यापन के लिए लंबित हैं?",
                "अपलोड किए गए फार्मेसी दस्तावेजों की समीक्षा कैसे करें?",
                "राज्यव्यापी दवा वापसी (Recall) आदेश कैसे जारी करें?",
                "कमी जोखिम हीटमैप और क्षेत्रीय आपूर्ति संतुलन समझाएं।",
            ]
        }
    },
    "te": {
        "customer": {
            "assistant_name": "ఫార్మాపల్స్ కస్టమర్ AI అసిస్టెంట్",
            "welcome_message": "నమస్కారం! నేను మీ కస్టమర్ AI సహాయకుడిని. మందులను శోధించడానికి, స్టాక్ లభ్యతను తనిఖీ చేయడానికి, జెనెరిక్ ప్రత్యామ్నాయాలను పోల్చడానికి మరియు QR పాస్‌లను ట్రాక్ చేయడానికి నేను మీకు సహాయం చేయగలను.",
            "suggested_questions": [
                "సమీపంలో పారాసిటమాల్ లేదా డోలో 650 స్టాక్ ఉందా?",
                "QR కోడ్‌తో మందులను ఎలా రిజర్వ్ చేయాలి?",
                "డబ్బు ఆదా చేసే జెనెరిక్ ప్రత్యామ్నాయాలు ఏమిటి?",
                "సమీపంలో తెరిచి ఉన్న మెడికల్ షాపులు ఎక్కడ ఉన్నాయి?",
            ]
        },
        "pharmacy": {
            "assistant_name": "ఫార్మాపల్స్ ఫార్మసీ AI అసిస్టెంట్",
            "welcome_message": "నమస్కారం! నేను మీ ఫార్మసీ ఆపరేషన్స్ అసిస్టెంట్‌ని. కొత్త మందులు జోడించడం, OCR బిల్లు స్కానింగ్, గడువు ముగింపు నిర్వహణ మరియు డెడ్ స్టాక్ క్లియరెన్స్‌లో నేను మీకు సహాయం చేయగలను.",
            "suggested_questions": [
                "కొత్త మందును ఎలా జోడించాలి లేదా బిల్లును ఎలా స్కాన్ చేయాలి?",
                "ప్రస్తుతం ఏ మందుల స్టాక్ తక్కువగా ఉంది?",
                "డెడ్ స్టాక్‌ను ఎలా గుర్తించి తొలగించాలి?",
                "కస్టమర్ QR పాస్‌ను ధృవీకరించి మందులను ఎలా పంపిణీ చేయాలి?",
            ]
        },
        "prediction": {
            "assistant_name": "ఫార్మాపల్స్ ప్రిడిక్షన్ AI అసిస్టెంట్",
            "welcome_message": "నమస్కారం! నేను మీ AI ప్రిడిక్షన్ అసిస్టెంట్‌ని. 30 రోజుల డిమాండ్ అంచనాలు, కాలానుగుణ వ్యాధుల ప్రభావాలు మరియు కొరత ప్రమాదాల గురించి నన్ను అడగండి.",
            "suggested_questions": [
                "అధిక కొరత ప్రమాద అంచనాకు కారణమయ్యే అంశాలు ఏమిటి?",
                "యాంటీబయాటిక్ డిమాండ్‌పై వర్షాకాల ప్రభావం ఎలా ఉంటుంది?",
                "సప్లై సిమ్యులేషన్‌ను ఎలా అమలు చేయాలి?",
                "30-రోజుల అంచనా పద్ధతిని సరళమైన పదాలలో వివరించండి.",
            ]
        },
        "admin": {
            "assistant_name": "ఫార్మాపల్స్ అడ్మిన్ AI అసిస్టెంట్",
            "welcome_message": "నమస్కారం అడ్మినిస్ట్రేటర్! ఫారమ్ 20/21 లైసెన్స్ ధృవీకరణ, మందుల రీకాల్ మరియు కొరత హీట్‌మ్యాప్ పర్యవేక్షణలో నేను మీకు సహాయం చేస్తాను.",
            "suggested_questions": [
                "లైసెన్స్ ధృవీకరణ కోసం ఏ ఫార్మసీలు పెండింగ్‌లో ఉన్నాయి?",
                "అప్‌లోడ్ చేసిన ఫార్మసీ పత్రాలను ఎలా సమీక్షించాలి?",
                "రాష్ట్రవ్యాప్త ఔషధ రీకాల్ (Recall) ఉత్తర్వులను ఎలా జారీ చేయాలి?",
                "కొరత ప్రమాద హీట్‌మ్యాప్‌ను వివరించండి.",
            ]
        }
    },
    "ta": {
        "customer": {
            "assistant_name": "பார்மாபல்ஸ் வாடிக்கையாளர் AI உதவியாளர்",
            "welcome_message": "வணக்கம்! நான் உங்கள் வாடிக்கையாளர் AI உதவியாளர். மருந்துகளைத் தேடவும், மருந்தக இருப்பைச் சரிபார்க்கவும், ஜெனரிக் மாற்று மருந்துகளை அறியவும், QR பாஸ்களைக் கண்காணிக்கவும் நான் உதவுகிறேன்.",
            "suggested_questions": [
                "அருகில் பாராசிட்டமால் அல்லது டோலோ 650 இருப்பு உள்ளதா?",
                "QR குறியீடு மூலம் மருந்துகளை எவ்வாறு முன்பதிவு செய்வது?",
                "பணத்தை மிச்சப்படுத்தும் ஜெனரிக் மாற்று மருந்துகள் யாவை?",
                "அருகிலுள்ள திறந்த மருந்தகங்கள் எங்கு உள்ளன?",
            ]
        },
        "pharmacy": {
            "assistant_name": "பார்மாபல்ஸ் மருந்தக AI உதவியாளர்",
            "welcome_message": "வணக்கம்! மருந்துகளைச் சேர்த்தல், OCR பில் ஸ்கேனிங், காலாவதி கண்காணிப்பு மற்றும் விற்பனையாகாத இருப்பைக் கண்டறிவதில் நான் உங்களுக்கு உதவுகிறேன்.",
            "suggested_questions": [
                "புதிய மருந்தை எவ்வாறு சேர்ப்பது அல்லது பில் ஸ்கேன் செய்வது?",
                "தற்போது எந்த மருந்துகளின் இருப்பு குறைவாக உள்ளது?",
                "விற்பனையாகாத இருப்பை எவ்வாறு கண்டறிந்து அகற்றுவது?",
                "வாடிக்கையாளர் QR குறியீட்டைச் சரிபார்த்து மருந்து வழங்குவது எப்படி?",
            ]
        },
        "prediction": {
            "assistant_name": "பார்மாபல்ஸ் முன்கணிப்பு AI உதவியாளர்",
            "welcome_message": "வணக்கம்! 30 நாள் தேவை முன்கணிப்பு, பருவகால நோய்களின் தாக்கம் மற்றும் மருந்து பற்றாக்குறை ஆபத்து காரணிகள் குறித்து என்னிடம் கேளுங்கள்.",
            "suggested_questions": [
                "அதிக பற்றாக்குறை ஆபத்து முன்கணிப்பிற்கான காரணிகள் யாவை?",
                "மழைக்கால நோய் அதிகரிப்பு ஆன்டிபயாடிக் தேவையை எவ்வாறு பாதிக்கிறது?",
                "விநியோக உருவகப்படுத்துதலை (Simulation) எவ்வாறு இயக்குவது?",
                "30 நாள் முன்கணிப்பு முறையை எளிய முறையில் விளக்குங்கள்.",
            ]
        },
        "admin": {
            "assistant_name": "பார்மாபல்ஸ் நிர்வாக AI உதவியாளர்",
            "welcome_message": "வணக்கம் நிர்வாகி! படிவம் 20/21 உரிம சரிபார்ப்பு, மாநில அளவிலான மருந்து திரும்பப் பெறுதல் (Recall) மற்றும் பற்றாக்குறை வரைபட ஆய்வில் நான் உதவுகிறேன்.",
            "suggested_questions": [
                "உரிம சரிபார்ப்பிற்காக எந்த மருந்தகங்கள் காத்திருக்கின்றன?",
                "பதிவேற்றப்பட்ட மருந்தக ஆவணங்களை எவ்வாறு ஆய்வு செய்வது?",
                "மாநில அளவிலான மருந்து திரும்பப் பெறுதல் உத்தரவை எவ்வாறு பிறப்பிப்பது?",
                "பற்றாக்குறை ஆபத்து வரைபடத்தை விளக்குங்கள்.",
            ]
        }
    },
    "ml": {
        "customer": {
            "assistant_name": "ഫാർമാപൾസ് ഉപഭോക്തൃ AI അസിസ്റ്റന്റ്",
            "welcome_message": "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ ഉപഭോക്തൃ AI അസിസ്റ്റന്റാണ്. മരുന്നുകൾ തിരയാനും ഫാർമസികളിലെ തത്സമയ ലഭ്യത അറിയാനും ജനറിക് ബദലുകൾ കണ്ടെത്താനും QR പാസുകൾ ട്രാക്ക് ചെയ്യാനും ഞാൻ സഹായിക്കാം.",
            "suggested_questions": [
                "സമീപത്ത് പാരസെറ്റമോൾ അല്ലെങ്കിൽ ഡോളോ 650 ലഭ്യമാണോ?",
                "QR കോഡ് ഉപയോഗിച്ച് മരുന്നുകൾ എങ്ങനെ റിസർവ് ചെയ്യാം?",
                "പണം ലാഭിക്കാൻ കഴിയുന്ന ജനറിക് ബദലുകൾ ഏതാണ്?",
                "അടുത്തുള്ള തുറന്ന ഫാർമസികൾ എവിടെയാണ്?",
            ]
        },
        "pharmacy": {
            "assistant_name": "ഫാർമാപൾസ് ഫാർമസി AI അസിസ്റ്റന്റ്",
            "welcome_message": "നമസ്കാരം! മരുന്നുകൾ ചേർക്കൽ, OCR ബിൽ സ്കാനിംഗ്, കാലഹരണ തീയതി നിരീക്ഷണം, വിൽക്കാത്ത സ്റ്റോക്ക് ഒഴിവാക്കൽ എന്നിവയിൽ ഞാൻ സഹായിക്കാം.",
            "suggested_questions": [
                "പുതിയ മരുന്ന് എങ്ങനെ ചേർക്കാം അല്ലെങ്കിൽ ബിൽ സ്കാൻ ചെയ്യാം?",
                "നിലവിൽ ഏതൊക്കെ മരുന്നുകളുടെ സ്റ്റോക്കാണ് കുറവുള്ളത്?",
                "വിൽക്കാത്ത സ്റ്റോക്ക് എങ്ങനെ കണ്ടെത്തി ഒഴിവാക്കാം?",
                "ഉപഭോക്താവിന്റെ QR കോഡ് പരിശോധിച്ച് മരുന്ന് നൽകുന്നത് എങ്ങനെ?",
            ]
        },
        "prediction": {
            "assistant_name": "ഫാർമാപൾസ് പ്രവചന AI അസിസ്റ്റന്റ്",
            "welcome_message": "നമസ്കാരം! 30 ദിവസത്തെ ഡിമാൻഡ് പ്രവചനം, സീസണൽ രോഗങ്ങളുടെ സ്വാധീനം, മരുന്ന് ക്ഷാമ സാധ്യതകൾ എന്നിവയെക്കുറിച്ച് എന്നോട് ചോദിക്കാം.",
            "suggested_questions": [
                "ഗുരുതരമായ ക്ഷാമ സാധ്യതയ്ക്ക് കാരണമാകുന്ന ഘടകങ്ങൾ ഏതാണ്?",
                "മൺസൂൺ രോഗങ്ങൾ ആന്റിബയോട്ടിക് ആവശ്യകതയെ എങ്ങനെ ബാധിക്കുന്നു?",
                "സപ്ലൈ സിമുലേഷൻ എങ്ങനെ പ്രവർത്തിപ്പിക്കാം?",
                "30 ദിവസത്തെ പ്രവചന രീതി ലളിതമായി വിശദീകരിക്കുക.",
            ]
        },
        "admin": {
            "assistant_name": "ഫാർമാപൾസ് അഡ്മിൻ AI അസിസ്റ്റന്റ്",
            "welcome_message": "നമസ്കാരം അഡ്മിനിസ്ട്രേറ്റർ! ഫോം 20/21 ലൈസൻസ് പരിശോധന, സംസ്ഥാനതല മരുന്ന് തിരിച്ചുവിളിക്കൽ (Recall), ക്ഷാമ ഹീറ്റ്മാപ്പ് വിശകലനം എന്നിവയിൽ ഞാൻ സഹായിക്കാം.",
            "suggested_questions": [
                "ഏതൊക്കെ ഫാർമസികളാണ് ലൈസൻസ് പരിശോധനയ്ക്കായി കാത്തിരിക്കുന്നത്?",
                "അപ്‌ലോഡ് ചെയ്ത ഫാർമസി രേഖകൾ എങ്ങനെ പരിശോധിക്കാം?",
                "സംസ്ഥാനവ്യാപകമായി മരുന്ന് തിരിച്ചുവിളിക്കൽ ഉത്തരവ് എങ്ങനെ പുറപ്പെടുവിക്കാം?",
                "ക്ഷാമ സാധ്യത ഹീറ്റ്മാപ്പ് വിശദീകരിക്കുക.",
            ]
        }
    }
}


# =====================================================================
# API ENDPOINTS
# =====================================================================

@router.get("/config/{panel}")
def get_chat_config(panel: str, lang: str = "en"):
    """Returns panel-specific assistant name, welcome message, and suggested starter questions in requested language."""
    clean_panel = panel.lower().strip()
    clean_lang = (lang or "en").lower().strip()[:2]

    # Check localized configs first
    if clean_lang in LOCALIZED_PANEL_CONFIGS and clean_panel in LOCALIZED_PANEL_CONFIGS[clean_lang]:
        loc_cfg = LOCALIZED_PANEL_CONFIGS[clean_lang][clean_panel]
        return {
            "panel": clean_panel,
            "assistant_name": loc_cfg["assistant_name"],
            "welcome_message": loc_cfg["welcome_message"],
            "suggested_questions": loc_cfg["suggested_questions"],
        }

    cfg = PANEL_CONFIGS.get(clean_panel, PANEL_CONFIGS["customer"])
    return {
        "panel": clean_panel,
        "assistant_name": cfg["assistant_name"],
        "welcome_message": cfg["welcome_message"],
        "suggested_questions": cfg["suggested_questions"],
    }


@router.post("/message")
async def send_chat_message(
    request: Request,
    payload: ChatMessagePayload,
    db = Depends(get_mongo_db),
    user = Depends(get_optional_user),
):
    """
    Handles panel-specific chatbot messaging with rate limiting, emergency red-flag triage,
    medical safety guardrails, live MongoDB inventory grounding, and optional external LLM.
    """
    rate_key = f"user:{user.id}" if user else f"ip:{request.client.host if request.client else 'unknown'}"
    _check_rate_limit(rate_key)

    panel = payload.panel.lower().strip()
    cfg = PANEL_CONFIGS.get(panel, PANEL_CONFIGS["customer"])

    # 1. Load or initialize conversation in MongoDB
    conv = None
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    if payload.conversation_id:
        conv = await db["chat_conversations"].find_one({"id": payload.conversation_id})

    if not conv:
        conv_id = await MongoDBManager.get_next_id("chat_conversations")
        conv = {
            "id": conv_id,
            "user_id": user.id if user else None,
            "panel": panel,
            "messages": [],
            "created_at": now_iso,
            "updated_at": now_iso,
        }
        await db["chat_conversations"].insert_one(conv)

    history = list(conv.get("messages") or [])
    msg_clean = payload.message.strip().lower()

    # 2. Immediate emergency triage for customer health red flags (never delayed by questions or LLM)
    if panel == "customer" and _detect_emergency_red_flags(msg_clean):
        emergency_reply = (
            "🚨 **Seek Emergency Medical Care Immediately**\n\n"
            "The symptoms you described (such as severe chest pain, difficulty breathing, sudden severe headache, "
            "confusion, fainting, neurological changes, or severe allergic swelling) can be **medical emergencies**.\n\n"
            "• **Call emergency services immediately** (e.g., **112 / 108** in India or local emergency number) or go to the nearest hospital emergency department.\n"
            "• **Do not wait** or attempt to self-treat with over-the-counter medicines."
        )
        history.append({"role": "user", "content": payload.message, "timestamp": datetime.now(timezone.utc).isoformat()})
        history.append({"role": "assistant", "content": emergency_reply, "timestamp": datetime.now(timezone.utc).isoformat()})
        await db["chat_conversations"].update_one({"id": conv["id"]}, {"$set": {"messages": history[-20:], "updated_at": now_iso}})
        return {
            "status": "success",
            "conversation_id": conv["id"],
            "panel": panel,
            "assistant_name": cfg["assistant_name"],
            "triage_level": "emergency",
            "ai_provider_configured": bool(
                settings.GEMINI_API_KEY or settings.GOOGLE_API_KEY or settings.OPENAI_API_KEY
                or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("OPENAI_API_KEY")
            ),
            "reply": emergency_reply,
            "suggestions": ["Find nearby verified pharmacies"],
            "timestamp": datetime.now(timezone.utc),
        }

    live_context = await _gather_live_context(panel, user, db)

    # 3. Generate natural language domain response
    domain_reply = None
    suggested_followups = []

    if panel == "customer":
        domain_reply, suggested_followups = await _handle_customer_query(msg_clean, user, db, history)
    elif panel == "pharmacy":
        domain_reply, suggested_followups = await _handle_pharmacy_query(msg_clean, user, db, history)
    elif panel == "admin":
        domain_reply, suggested_followups = await _handle_admin_query(msg_clean, user, db, history)
    elif panel == "prediction":
        domain_reply, suggested_followups = _handle_prediction_query(msg_clean, user, db, history)

    lang_code = (payload.lang or "en").strip().lower()[:2]
    lang_names = {
        "en": "English", "kn": "Kannada", "hi": "Hindi", "te": "Telugu",
        "ta": "Tamil", "ml": "Malayalam", "mr": "Marathi", "bn": "Bengali",
        "gu": "Gujarati", "pa": "Punjabi", "ur": "Urdu",
    }
    lang_name = lang_names.get(lang_code, "English")

    # 4. Attempt external AI model if key is present
    system_instructions = (
        f"You are {cfg['assistant_name']}, the dedicated AI assistant for the {panel.upper()} panel of PharmaPulse. "
        "PharmaPulse is an AI-based medicine shortage prediction and expiry waste reduction platform. "
        f"Scope rule: You only answer questions relevant to the {panel.upper()} panel. "
        f"Language rule: Respond in {lang_name} ({lang_code}) while keeping medicine/brand names accurate. "
        "Medical Safety Rules: Never diagnose diseases, never prescribe prescription medicines, never recommend antibiotics without a valid prescription, "
        "never fabricate medicine names, dosages, prices, or stock availability. Always check allergies/contraindications and warn for children, pregnancy, breastfeeding, and elderly patients. "
        "For emergency red-flag symptoms, immediately advise emergency care. Ground inventory answers strictly in the live database context provided."
    )

    ai_reply = _query_ai_model(system_instructions, payload.message, live_context, history[-8:])
    final_reply = ai_reply or domain_reply

    # 5. Append messages to conversation history (bounded to last 20 turns)
    history.append({
        "role": "user",
        "content": payload.message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })
    history.append({
        "role": "assistant",
        "content": final_reply,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })

    await db["chat_conversations"].update_one(
        {"id": conv["id"]},
        {"$set": {"messages": history[-20:], "updated_at": now_iso}}
    )

    return {
        "status": "success",
        "conversation_id": conv["id"],
        "panel": panel,
        "assistant_name": cfg["assistant_name"],
        "triage_level": "standard",
        "ai_provider_configured": bool(
            settings.GEMINI_API_KEY or settings.GOOGLE_API_KEY or settings.OPENAI_API_KEY
            or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("OPENAI_API_KEY")
        ),
        "reply": final_reply,
        "suggestions": suggested_followups,
        "timestamp": datetime.now(timezone.utc),
    }
