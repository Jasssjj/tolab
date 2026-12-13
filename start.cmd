@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%ADMIN_TOKEN%"=="" (
  echo.
  set /p ADMIN_TOKEN=First time only - choose an admin password in English letters/numbers, then press Enter: 
  setx ADMIN_TOKEN "%ADMIN_TOKEN%" >nul
)
call npm.cmd run import-all
start "" http://localhost:3000/admin.html
echo.
echo Keep this window open while you work. Close it to stop.
node --no-warnings server.js
pause
