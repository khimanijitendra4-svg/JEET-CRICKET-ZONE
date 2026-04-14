# 🚀 DEPLOYMENT GUIDE - Render Cloud

## 📋 COMPLETE STEP-BY-STEP GUIDE

---

## STEP 1: Install Git & Push to GitHub

### 1.1 Install Git
1. Download Git from: https://git-scm.com/download/win
2. Run the installer with these settings:
   - Click "Next" until you reach "Select Components"
   - ✅ Check "On the Desktop"
   - Click "Next"
   - Use default editor: Select "Visual Studio Code"
   - Click "Next" until you reach "Installing"
   - Click "Install"
   - Click "Finish"
3. **RESTART YOUR COMPUTER**

### 1.2 Push Code to GitHub
1. Open **Git Bash** (search in Start menu)
2. Run these commands:

```bash
cd "C:\Users\khima\OneDrive\Desktop\jeet obs"

git init

git add .

git commit -m "Initial deployment"

git branch -M main
```

3. Go to: https://github.com/new
4. Create repo named: `jeet-cricket-zone`
5. Copy the URL (like `https://github.com/USERNAME/jeet-cricket-zone.git`)
6. Back in Git Bash, run:
```bash
git remote add origin YOUR_COPIED_URL

git push -u origin main
```

7. You may need to login to GitHub in the browser

---

## STEP 2: Deploy to Render

1. Go to: https://dashboard.render.com/
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Settings will auto-fill from `render.yaml`:
   - Name: `jeet-cricket-zone`
   - Region: Singapore
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Scroll down to **"Environment Variables"**
6. Add these:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `ADMIN_PASSWORD` | `Jee7@Cric2024!Zone#Sec` |
| `OVERLAY_API_KEY` | `JeetOverLay2024@Auth!Key#Sec` |
| `GEMINI_API_KEY` | `AIzaSyCUDNTPJC0fxQ-WDkpfqOENZuLG-n2iCcU` |
| `RAPIDAPI_KEY` | `api_844e6a9d-7855-4ddb-bf77-cf6e7edd4030` |
| `DATA_SOURCE` | `scraper` |

7. Click **"Create Web Service"**
8. Wait 2-3 minutes for deployment

---

## STEP 3: Access Your Server

Your server will be live at:
```
https://jeet-cricket-zone.onrender.com
```

- **Admin Panel**: https://jeet-cricket-zone.onrender.com/admin
- **OBS Overlay**: https://jeet-cricket-zone.onrender.com/overlay

---

## STEP 4: Keep Server Awake (FREE)

Render sleeps after 15 minutes. To keep it awake:

1. Go to: https://uptimerobot.com/
2. Sign up (free)
3. Click "Add New Monitor"
4. Settings:
   - Monitor Type: HTTPS
   - Friendly Name: Jeet Cricket Zone
   - URL: `https://jeet-cricket-zone.onrender.com/api/health`
   - Monitoring Interval: 5 minutes
5. Click "Create Monitor"

Now your server will stay awake 24/7!

---

## 🔄 Making Changes Later

After making code changes:

1. Open Git Bash
2. Run:
```bash
cd "C:\Users\khima\OneDrive\Desktop\jeet obs"
git add .
git commit -m "describe your changes"
git push
```
3. Render will auto-redeploy in ~2 minutes!

---

## 📁 Project Files

| File | Purpose |
|------|---------|
| `render.yaml` | Render configuration |
| `Install_Git_And_Push.bat` | Git installation & push script |
| `Start_Server.bat` | Start local server |
| `Stop_Server.bat` | Stop local server |

---

## ❓ Troubleshooting

### Git not recognized after install
→ Restart your computer

### Push permission denied
→ Login to GitHub in your browser first

### Render deployment failed
→ Check Render dashboard logs for errors

### Server not responding
→ Check if Render free tier slept (wait 30 sec to wake up)
