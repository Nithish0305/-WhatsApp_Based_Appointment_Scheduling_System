@echo off
echo ========================================
echo   WhatsApp Appointment Scheduler Setup
echo ========================================

echo.
echo [1/3] Setting up Python backend...
cd backend
python -m venv env
call env\Scripts\activate
pip install -r requirements.txt
echo Running Alembic migrations...
alembic upgrade head
echo Backend setup complete.
cd ..

echo.
echo [2/3] Checking OpenAPI Generator CLI...
call npm list -g @openapitools/openapi-generator-cli >nul 2>&1
if errorlevel 1 (
    echo Installing OpenAPI Generator CLI...
    npm install -g @openapitools/openapi-generator-cli
) else (
    echo OpenAPI Generator CLI already installed.
)

echo.
echo [3/3] Setting up React frontend...
cd frontend
npm install
cd ..

echo.
echo ========================================
echo   Setup Complete!
echo   1. Copy backend\.env.example to backend\.env
echo   2. Add your GROQ_API_KEY to backend\.env
echo   3. Run runapplication.bat to start
echo ========================================
pause
