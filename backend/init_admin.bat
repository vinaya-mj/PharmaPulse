@echo off
title PharmaPulse - Initialize State Admin Account
cd /d "%~dp0"
echo ================================================================
echo    PharmaPulse - State Admin Initial Provisioning Tool
echo ================================================================
venv312\Scripts\python.exe app\init_admin.py %*
pause
