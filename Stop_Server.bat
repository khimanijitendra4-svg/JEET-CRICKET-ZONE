@echo off
chcp 65001 >nul
title Jeet Cricket Zone - Stop Server
color 0C
echo.
echo  ╔═══════════════════════════════════════════════╗
echo  ║   JEET CRICKET ZONE - STOPPING SERVER        ║
echo  ╚═══════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

echo Stopping Jeet Cricket Zone with PM2...
:: Hide the error if the process is not found
call pm2 stop jeet-cricket-zone >nul 2>&1
if errorlevel 1 (
    echo [INFO] Server was already stopped.
) else (
    echo [Ô£à] Server stopped successfully.
)

echo.
echo ╔═══════════════════════════════════════════════╗
echo ║  Ô£à SERVER STOPPED!                           ║
echo ╚═══════════════════════════════════════════════╝
echo.
pause
