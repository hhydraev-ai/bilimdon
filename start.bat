@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js topilmadi. Uni https://nodejs.org saytidan o'rnating va qayta urinib ko'ring.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Kerakli paketlar o'rnatilmoqda, biroz kuting...
  call npm install --omit=dev
)
start "" http://localhost:3000/library
node server.js
pause
