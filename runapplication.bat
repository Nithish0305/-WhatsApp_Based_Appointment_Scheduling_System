@echo off
echo ========================================
echo   Starting WhatsApp Appointment Scheduler
echo ========================================

echo.
echo [1/2] Starting FastAPI backend on port 8000...
cd backend
call env\Scripts\activate
start "Backend - Appointment Scheduler" cmd /k "uvicorn main:app --reload --port 8000"

echo Waiting for backend to initialize...
timeout /t 4 /nobreak >nul

echo.
echo [2/2] Starting React frontend on port 3000...
cd ..\frontend
start "Frontend - Appointment Scheduler" cmd /k "npm run dev"

echo.
echo ========================================
echo   App is running!
echo.
echo   Frontend  : http://localhost:3000
echo   Backend   : http://localhost:8000
echo   API Docs  : http://localhost:8000/docs
echo   Health    : http://localhost:8000/health
echo ========================================
pause
