@echo off
chcp 65001 >nul
title Jeet Cricket Zone - GitHub Push Setup
color 0A
echo.
echo  ╔═══════════════════════════════════════════════╗
echo  ║   JEET CRICKET ZONE - GITHUB PUSH WIZARD     ║
echo  ╚═══════════════════════════════════════════════╝
echo.

cd /d "%~dp0"

:: Check if Git is installed
where git >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ERROR] Git is not installed!
    echo.
    echo Please install Git first:
    echo 1. Download from: https://git-scm.com/download/win
    echo 2. Run the installer
    echo 3. Restart this computer
    echo 4. Run this script again
    echo.
    pause
    exit /b 1
)

:: Check if this is already a git repo
if exist ".git" (
    echo [INFO] Git repository already initialized.
) else (
    echo [Step 1] Initializing Git repository...
    git init
    echo.
)

:: Check if remote already exists
git remote get-url origin >nul 2>&1
if errorlevel 1 (
    echo [Step 2] Adding GitHub remote...
    echo.
    echo Please paste your GitHub repository URL below.
    echo (Format: https://github.com/USERNAME/repo.git)
    echo.
    echo If you don't have a repo yet, go to:
    echo https://github.com/new
    echo Create a repo named: jeet-cricket-zone
    echo Then paste the URL here.
    echo.
    set /p GITHUB_URL="GitHub Repository URL: "
    git remote add origin %GITHUB_URL%
    echo.
) else (
    echo [INFO] GitHub remote already configured.
)

:: Create .gitignore if not exists
if not exist ".gitignore" (
    echo [Step 3] Creating .gitignore...
    echo node_modules/ > .gitignore
    echo .env >> .gitignore
    echo audio/ >> .gitignore
    echo logs/ >> .gitignore
    echo *.log >> .gitignore
    echo .DS_Store >> .gitignore
)

:: Stage all files
echo [Step 4] Staging files...
git add .
echo.

:: Commit
echo [Step 5] Creating commit...
git commit -m "Jeet Cricket Zone - Initial deployment"
echo.

:: Push to GitHub
echo [Step 6] Pushing to GitHub...
echo.
echo If this is your first push, you may need to login.
echo.
git branch -M main
git push -u origin main

echo.
echo ╔═══════════════════════════════════════════════╗
echo ║  PUSH COMPLETE!                              ║
echo ╚═══════════════════════════════════════════════╝
echo.
echo Next Step: Go to Render.com and deploy!
echo.
pause
