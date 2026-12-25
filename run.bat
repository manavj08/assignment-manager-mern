@echo off
cd /d "%~dp0"
echo Starting API on http://localhost:5000 and web app on http://localhost:5173
start "Assignment Manager API" cmd /k "cd /d %~dp0server && npm run dev"
start "Assignment Manager Web" cmd /k "cd /d %~dp0client && npm run dev"
timeout /t 5 >nul
start http://localhost:5173
