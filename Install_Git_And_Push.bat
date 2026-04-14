@echo off
chcp 65001 >nul
title Jeet Cricket Zone - Git Installation Wizard
color 0A
echo.
echo  ╔═══════════════════════════════════════════════╗
echo  ║   GIT INSTALLATION WIZARD                    ║
echo  ╚═══════════════════════════════════════════════╝
echo.

:: Check if Git is already installed
where git >nul 2>&1
if not errorlevel 1 (
    echo.
    echo [✓] Git is already installed!
    git --version
    echo.
    echo Press any key to continue to the next step...
    pause >nul
    goto :github_setup
)

echo.
echo This wizard will help you install Git for Windows.
echo.

:: Download Git
echo [Step 1/4] Downloading Git...
echo.
echo This may take a few minutes depending on your internet speed...
echo.

powershell -Command "Start-BitsTransfer -Source 'https://github.com/git-for-windows/git/releases/download/v2.45.1.windows.1/Git-2.45.1-64-bit.exe' -Destination 'C:\Users\Public\git-installer.exe'"

if not exist "C:\Users\Public\git-installer.exe" (
    echo.
    echo [ERROR] Download failed. Please try again or download manually from:
    echo https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)

echo.
echo [Step 2/4] Git downloaded successfully!
echo.

:: Install Git silently
echo [Step 3/4] Installing Git (this will open the installer)...
echo.
echo Please follow these steps in the installer:
echo   1. Click "Next"
echo   2. Click "Next" (use default location)
echo   3. Click "Next" (select additional icons)
echo   4. CLICK THE CHECKBOX: "Additional icons" - ALSO CHECK "On the Desktop"
echo   5. Click "Next"
echo   6. SELECT: "Use Visual Studio Code as Git's default editor"
echo   7. Click "Next"
echo   8. SELECT: "Let Git decide" (recommended)
echo   9. Click "Next"
echo   10. SELECT: "Use Git from Git Bash only"
echo   11. Click "Next"
echo   12. SELECT: "Use bundled OpenSSH"
echo   13. Click "Next"
echo   14. SELECT: "Use the OpenSSL library"
echo   15. Click "Next"
echo   16. SELECT: "Checkout Windows-style, commit Unix-style"
echo   17. Click "Next"
echo   18. SELECT: "Use MinTTY"
echo   19. Click "Next"
echo   19. SELECT: "Default (fast-forward or merge)"
echo   20. Click "Next"
echo   20. SELECT: "Enable file system caching" AND "Enable Git Credential Manager"
echo   21. Click "Install"
echo   22. Click "Finish"
echo.
echo.
echo AFTER YOU FINISH THE INSTALLER, press any key here to continue...
echo.

start "" "C:\Users\Public\git-installer.exe"
pause

:: Refresh environment variables
echo.
echo [Step 4/4] Setting up Git...
echo.

:: Try to use git from common installation paths
set PATH=%PATH%;C:\Program Files\Git\bin;C:\Program Files (x86)\Git\bin

:: Verify installation
git --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo [WARNING] Git may not be in PATH yet.
    echo Please RESTART your computer, then run this script again.
    echo.
    echo Or manually run these commands to push your code:
    echo   cd "C:\Users\khima\OneDrive\Desktop\jeet obs"
    echo   git add .
    echo   git commit -m "My changes"
    echo   git push
    echo.
    pause
    exit /b 1
)

echo.
echo [✓] Git installed successfully!
echo.

:github_setup
:: Check for existing git repo
cd /d "%~dp0"
if exist ".git" (
    echo [INFO] Git repository already initialized in this folder.
    echo.
    git remote get-url origin >nul 2>&1
    if errorlevel 1 (
        echo [INFO] No GitHub remote set up yet.
        goto :setup_remote
    ) else (
        echo [INFO] GitHub remote already configured.
        goto :push_code
    )
) else (
    goto :init_git
)

:init_git
echo.
echo [Step 1/2] Initializing Git repository...
git init
echo.

:setup_remote
echo.
echo [Step 2/2] Setting up GitHub connection...
echo.
echo Please create a GitHub repository first:
echo   1. Go to: https://github.com/new
echo   2. Name it: jeet-cricket-zone
echo   3. Select Public or Private
echo   4. DO NOT check "Add a README"
echo   5. Click "Create repository"
echo.
echo   COPY the URL shown (like https://github.com/USERNAME/jeet-cricket-zone.git)
echo.
echo PASTE the URL below:
echo.

set /p GITHUB_URL="GitHub URL: "

git remote add origin %GITHUB_URL%
echo.
echo [✓] GitHub remote added!

:push_code
echo.
echo.
echo ═══════════════════════════════════════════════
echo  PUSHING CODE TO GITHUB
echo ═══════════════════════════════════════════════
echo.

:: Configure Git (needed for first push)
echo [Optional] Setting up Git identity...
echo (This identifies your commits)
echo.
set /p GIT_NAME="Your Name (for commits): "
set /p GIT_EMAIL="Your Email: "

git config user.name "%GIT_NAME%"
git config user.email "%GIT_EMAIL%"

:: Create .gitignore
echo.
echo Creating .gitignore file...
echo node_modules/ > .gitignore
echo .env >> .gitignore
echo audio/ >> .gitignore
echo logs/ >> .gitignore
echo *.log >> .gitignore
echo .DS_Store >> .gitignore
echo *.tmp >> .gitignore
echo.

:: Stage and commit
echo [Step 1] Staging files...
git add .
echo.

echo [Step 2] Creating commit...
git commit -m "Jeet Cricket Zone - Initial deployment"
echo.

:: Push
echo [Step 3] Pushing to GitHub...
echo.
echo If this is your first time, you may need to login to GitHub.
echo.

git branch -M main
git push -u origin main

if errorlevel 1 (
    echo.
    echo [ERROR] Push failed!
    echo.
    echo Possible causes:
    echo   - Wrong GitHub URL
    echo   - Not logged into GitHub
    echo   - Repository doesn't exist
    echo.
    echo You can:
    echo   1. Try again by running this script
    echo   2. Push manually from Git Bash
    echo.
    pause
    exit /b 1
)

echo.
echo.
echo ╔═══════════════════════════════════════════════╗
echo ║  ✓✓✓ SETUP COMPLETE! ✓✓✓                   ║
echo ╚═══════════════════════════════════════════════╝
echo.
echo Your code is now on GitHub!
echo.
echo NEXT STEP: Deploy to Render
echo   1. Go to: https://dashboard.render.com/
echo   2. Click "New +" -^> "Web Service"
echo   3. Connect your GitHub repo
echo   4. Add environment variables
echo   5. Click "Create Web Service"
echo.
echo Your server will be live at:
echo   https://jeet-cricket-zone.onrender.com
echo.
pause
