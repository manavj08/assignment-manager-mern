@echo off
setlocal
echo ==== Assignment Manager - first-time setup ====
where node >nul 2>nul || (echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again. & pause & exit /b 1)

cd /d "%~dp0server"
if not exist .env (
  copy .env.example .env >nul
  powershell -NoProfile -Command "$s=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'); (Get-Content .env) -replace 'CHANGE_ME_JWT_SECRET',$s | Set-Content .env"
  echo Created server\.env with a random JWT secret.
)
echo Installing server packages...
call npm install || (echo Server install failed & pause & exit /b 1)

cd /d "%~dp0client"
echo Installing client packages...
call npm install || (echo Client install failed & pause & exit /b 1)

cd /d "%~dp0server"
echo Loading demo data (needs MongoDB running)...
call npm run seed
echo.
echo Setup finished. Start the app with run.bat
pause
