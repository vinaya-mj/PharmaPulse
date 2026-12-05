@echo off
title PharmaPulse - Backend API
echo Starting PharmaPulse FastAPI Backend on http://127.0.0.1:8000 ...
cd backend
if not exist "medicine.db" (
    echo Database not found. Running seed script...
    venv312\Scripts\python -m app.seed_data
)
venv312\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
