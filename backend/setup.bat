@echo off
echo === Step 1: creating virtual environment ===
python -m venv venv
call venv\Scripts\activate
echo === Step 2: installing packages ===
pip install -r requirements.txt
if not exist .env copy .env.example .env
echo === Step 3: creating admin account ===
python -m app.seed_admin
echo.
echo DONE. Now double-click run.bat
pause
