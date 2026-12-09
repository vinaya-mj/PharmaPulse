from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import settings
from app.db.mongodb import MongoDBManager
from app.routers import (
    admin, analytics, auth, coordination, inventory,
    medicines, ml_router, notifications, ocr_router,
    requests, search, customer_features, pharmacy_features,
    prediction_features, admin_features, chatbot, support
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Connect to MongoDB Atlas on startup
    await MongoDBManager.connect()
    yield
    # Close MongoDB Atlas connection on shutdown
    await MongoDBManager.close()

app = FastAPI(
    title="PharmaPulse – AI-Based Medicine Shortage Prediction and Expiry Waste Reduction System",
    description="PharmaPulse: Intelligent pharmacy inventory, multi-horizon demand forecasting, stockout risk prediction, FEFO expiry waste reduction, and inter-pharmacy stock coordination platform.",
    version="2.0.0",
    lifespan=lifespan
)

# Configure CORS
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)
app.add_middleware(GZipMiddleware, minimum_size=500)

# Register all modular routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(medicines.router)
app.include_router(inventory.router)
app.include_router(search.router)
app.include_router(requests.router)
app.include_router(ml_router.router)
app.include_router(coordination.router)
app.include_router(ocr_router.router)
app.include_router(notifications.router)
app.include_router(analytics.router)
app.include_router(customer_features.router)
app.include_router(pharmacy_features.router)
app.include_router(prediction_features.router)
app.include_router(admin_features.router)
app.include_router(chatbot.router)
app.include_router(support.router)


@app.get("/api/health")
async def health():
    mongo_status = "connected" if MongoDBManager.is_connected else (
        "fallback_sqlite" if MongoDBManager.is_fallback else "disconnected"
    )
    return {
        "status": "ok",
        "database": "MongoDB Atlas" if MongoDBManager.is_connected else "SQLite Fallback",
        "mongodb_status": mongo_status,
        "system": "PharmaPulse – AI-Based Medicine Shortage Prediction & Expiry Reduction System",
        "version": "2.0.0"
    }
