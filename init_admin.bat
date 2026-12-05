@echo off
title PharmaPulse - Initialize State Admin Account
cd /d "%~dp0"
echo ================================================================
echo    PharmaPulse - State Admin Initial Provisioning Tool
echo ================================================================
backend\venv312\Scripts\python.exe backend\app\init_admin.py %*
pause
