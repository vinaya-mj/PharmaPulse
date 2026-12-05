@echo off
title Medicine Shortage AI - Backend API
echo Starting FastAPI Backend Server on http://127.0.0.1:8000 ...
if not exist "medicine.db" (
    echo Database not found. Running seed script...
    venv312\Scripts\python -m app.seed_data
)
venv312\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
