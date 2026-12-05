@echo off
title PharmaPulse - System Launcher
echo ========================================================
echo PharmaPulse - AI Medicine Shortage Prediction & Expiry Reduction System
echo ========================================================
echo.
echo Launching Backend API Server (Port 8000)...
start "PharmaPulse Backend API (FastAPI)" cmd /k "run_backend.bat"

timeout /t 3 /nobreak >nul

echo Launching Frontend Application (Port 5173)...
start "PharmaPulse Frontend UI (Vite + React)" cmd /k "run_frontend.bat"

echo.
echo ========================================================
echo Both servers are launching!
echo Backend Swagger API: http://127.0.0.1:8000/docs
echo Web Application UI:  http://localhost:5173
echo Interactive Demo:    http://localhost:5173/demo
echo ========================================================
pause
