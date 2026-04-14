@echo off
chcp 65001 >nul
title Jeet Cricket Zone - Start/Restart Server
color 0A
echo.
echo  ╔═══════════════════════════════════════════════╗
echo  ║   JEET CRICKET ZONE - STARTING SERVER        ║
echo  ╚═══════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

echo [Step 1/2] Checking if PM2 is installed...
where pm2.cmd >nul 2>&1
if errorlevel 1 (
    echo.
    echo PM2 not found in PATH. Trying to install globally...
    call npm install -g pm2
    echo.
)

echo [Step 2/2] Starting/Restarting server...
:: Using 'pm2 restart' on the JSON file will start it if it's not running
:: or restart it if it is. No more "Process not found" errors.
call pm2 restart ecosystem.config.json --update-env

echo.
echo ╔═══════════════════════════════════════════════╗
echo ║  Ô£à SERVER IS RUNNING!                        ║
echo ╚═══════════════════════════════════════════════╝
echo.
echo  Admin Dashboard: http://localhost:3000/admin
echo  OBS Overlay     : http://localhost:3000/overlay
echo.
echo  You can close this window now. The server will 
echo  keep running in the background.
echo.
pause
