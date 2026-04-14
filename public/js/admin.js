const socket = io();

// --- AUTHENTICATION LOGIC ---
let authToken = localStorage.getItem('jeet_obs_token');

function attemptLogin() {
    const username = document.getElementById('admin-user-input').value;
    const password = document.getElementById('admin-pass-input').value;
    const errorEl = document.getElementById('login-error');
    
    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    }).then(res => res.json())
      .then(data => {
          if (data.status === 'success') {
              authToken = data.token;
              localStorage.setItem('jeet_obs_token', data.token);
              document.getElementById('login-overlay').style.display = 'none';
              console.log("[AUTH] Login successful");
          } else {
              errorEl.style.display = 'block';
          }
      });
}

// Check auth on load
document.addEventListener("DOMContentLoaded", () => {
    if (authToken) {
        document.getElementById('login-overlay').style.display = 'none';
    }
});

// Wrapper for authenticated fetch
async function authFetch(url, options = {}) {
    options.headers = {
        ...options.headers,
        'Authorization': `Bearer ${authToken}`
    };

    try {
        const res = await fetch(url, options);

        if (res.status === 401) {
            localStorage.removeItem('jeet_obs_token');
            window.location.reload();
            return;
        }

        // Check if response is JSON
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const text = await res.text();
            console.error(`[API] Expected JSON but got ${contentType}:`, text.substring(0, 100));
            throw new Error(`Server returned ${res.status} ${res.statusText}`);
        }

        return res;
    } catch (err) {
        console.error("[API] Fetch error:", err);
        throw err;
    }
}

// --- PASSWORD CHANGE FUNCTIONS ---
async function changeAdminPassword() {
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-new-password').value;
    const resultEl = document.getElementById('password-change-result');

    if (!currentPassword || !newPassword || !confirmPassword) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'Please fill in all fields';
        return;
    }

    if (newPassword.length < 8) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'New password must be at least 8 characters';
        return;
    }

    if (newPassword !== confirmPassword) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'New passwords do not match';
        return;
    }

    try {
        const res = await authFetch('/api/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword, newPassword })
        });

        const data = await res.json();

        if (data.status === 'success') {
            resultEl.style.color = 'var(--success)';
            resultEl.textContent = 'Password changed! Restart server to apply.';
            document.getElementById('current-password').value = '';
            document.getElementById('new-password').value = '';
            document.getElementById('confirm-new-password').value = '';
        } else {
            resultEl.style.color = 'var(--danger)';
            resultEl.textContent = data.error || 'Failed to change password';
        }
    } catch (err) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'Error: ' + err.message;
    }
}

async function changeOverlayKey() {
    const currentPassword = document.getElementById('overlay-current-password').value;
    const newOverlayKey = document.getElementById('new-overlay-key').value;
    const resultEl = document.getElementById('overlay-key-change-result');

    if (!currentPassword || !newOverlayKey) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'Please fill in all fields';
        return;
    }

    if (newOverlayKey.length < 8) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'Key must be at least 8 characters';
        return;
    }

    try {
        const res = await authFetch('/api/change-overlay-key', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword, newOverlayKey })
        });

        const data = await res.json();

        if (data.status === 'success') {
            resultEl.style.color = 'var(--success)';
            resultEl.textContent = 'Overlay key changed successfully!';
            document.getElementById('overlay-current-password').value = '';
            document.getElementById('new-overlay-key').value = '';
        } else {
            resultEl.style.color = 'var(--danger)';
            resultEl.textContent = data.error || 'Failed to change overlay key';
        }
    } catch (err) {
        resultEl.style.color = 'var(--danger)';
        resultEl.textContent = 'Error: ' + err.message;
    }
}

// --- PWA INSTALLATION LOGIC ---
let deferredPrompt;
const installBtn = document.getElementById('pwa-install-btn');

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) {
        installBtn.style.display = 'block';
        gsap.from(installBtn, { scale: 0, duration: 0.5, ease: "back.out(1.7)" });
    }
});

if (installBtn) {
    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`[PWA] User response: ${outcome}`);
        deferredPrompt = null;
        installBtn.style.display = 'none';
    });
}

// Register Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('[SW] Registered:', reg.scope))
            .catch(err => console.log('[SW] Registration failed:', err));
    });
}

const btnStart = document.getElementById("btnStart");
const btnStop = document.getElementById("btnStop");
const inputUrl = document.getElementById("input-id"); 
const ttsVoice = document.getElementById("ttsVoice");
const commStyle = document.getElementById("commStyle");
const voicePitch = document.getElementById("voicePitch");
const voiceSpeed = document.getElementById("voiceSpeed");
const ytVoiceUrl = document.getElementById("ytVoiceUrl");
const statusMsg = document.getElementById("auto-status-msg");
const customVoiceSection = document.getElementById("customVoiceSection");
const customVoiceIdInput = document.getElementById("customVoiceId");

if (ttsVoice) {
    ttsVoice.addEventListener("change", () => {
        if (customVoiceSection) {
            customVoiceSection.style.display = ttsVoice.value === "custom" ? "block" : "none";
        }
    });
}

socket.on('status_update', (msg) => {
    if (msg.is_running) {
        if(btnStart) btnStart.disabled = true;
        if(btnStop) btnStop.disabled = false;
        if(statusMsg) statusMsg.textContent = "Status: RUNNING";
    } else {
        if(btnStart) btnStart.disabled = false;
        if(btnStop) btnStop.disabled = true;
        if(statusMsg) statusMsg.textContent = "Status: IDLE";
    }
});

socket.on('live_update', (payload) => {
    const data = payload.data;
    const dispScore = document.getElementById("dispScore");
    if (dispScore) dispScore.textContent = data.score || "0/0";
    
    const dispComm = document.getElementById("dispCommentary");
    if (dispComm) dispComm.innerText = data.latestComm || "No commentary yet...";

    // --- CONTROL DASHBOARD UPDATES ---
    const dashScore = document.getElementById("dash-score");
    if (dashScore) dashScore.textContent = data.score || "0/0";

    const dashOvers = document.getElementById("dash-overs");
    if (dashOvers) dashOvers.textContent = `OVERS: ${data.overs || "0.0"}`;

    const dashCRR = document.getElementById("dash-crr");
    if (dashCRR) dashCRR.textContent = data.crr || "0.00";

    const dashRRR = document.getElementById("dash-rrr");
    if (dashRRR) dashRRR.textContent = data.rrr || "0.00";

    const dashTeam = document.getElementById("dash-team-name");
    if (dashTeam) dashTeam.textContent = (data.batTeamName || "MATCH IN PROGRESS").toUpperCase();

    // Active Players on Dashboard
    if (data.bat1Name) {
        document.getElementById("dash-bat1-name").textContent = data.bat1Name;
        document.getElementById("dash-bat1-score").textContent = data.bat1Score || "0 (0)";
        if (data.bat1Img) document.getElementById("dash-bat1-img").src = data.bat1Img;
    }
    if (data.bat2Name) {
        document.getElementById("dash-bat2-name").textContent = data.bat2Name;
        document.getElementById("dash-bat2-score").textContent = data.bat2Score || "0 (0)";
        if (data.bat2Img) document.getElementById("dash-bat2-img").src = data.bat2Img;
    }
    if (data.bowlName) {
        document.getElementById("dash-bowl-name").textContent = data.bowlName;
        document.getElementById("dash-bowl-fig").textContent = data.bowlFig || "0-0 (0.0)";
        if (data.bowlImg) document.getElementById("dash-bowl-img").src = data.bowlImg;
    }

    // Ball History Update
    if (data.recentBalls && data.recentBalls.length > 0) {
        updateDashBallHistory(data.recentBalls);
    }

    // Update Engine Log
    if (data.latestComm) {
        logToEngine(`Scraped: "${data.latestComm.substring(0, 40)}..."`, "info");
        logToDashEngine(`Scraped: "${data.latestComm.substring(0, 40)}..."`, "info");
    }
    
    // Update Source Badge
    const sourceBadge = document.getElementById("active-source-badge");
    if (sourceBadge) {
        const url = inputUrl.value.toLowerCase();
        sourceBadge.textContent = url.includes('crex') ? 'CREX.LIVE' : (url.includes('cricbuzz') ? 'CRICBUZZ' : 'UNKNOWN');
    }

    // Pulse Activity
    const pulse = document.getElementById("engine-activity-pulse");
    if (pulse) {
        pulse.style.background = "var(--success)";
        setTimeout(() => pulse.style.background = "var(--text-muted)", 500);
    }
});

socket.on('match_event', (event) => {
    logToEngine(`Event Detected: ${event.toUpperCase()}`, "warning");
    logToDashEngine(`Event Detected: ${event.toUpperCase()}`, "warning");
    const lastEventEl = document.getElementById("last-detected-event");
    if (lastEventEl) lastEventEl.textContent = event.toUpperCase();
    
    // Visual feedback for dashboard
    const dashPanel = document.querySelector('.live-score-panel');
    if (dashPanel) {
        gsap.fromTo(dashPanel, 
            { scale: 1.02, borderColor: "var(--warning)" }, 
            { scale: 1, borderColor: "var(--accent)", duration: 0.5 }
        );
    }
});

function logToEngine(msg, type = "info") {
    const logEl = document.getElementById("engine-log");
    if (!logEl) return;
    
    const time = new Date().toLocaleTimeString([], { hour12: false });
    const div = document.createElement("div");
    div.style.color = type === "warning" ? "var(--warning)" : (type === "error" ? "var(--danger)" : "#0f0");
    div.innerHTML = `<span style="color:var(--text-muted)">[${time}]</span> > ${msg}`;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
}

function logToDashEngine(msg, type = "info") {
    const logEl = document.getElementById("dash-engine-log");
    if (!logEl) return;
    
    const time = new Date().toLocaleTimeString([], { hour12: false });
    const div = document.createElement("div");
    div.style.color = type === "warning" ? "var(--warning)" : (type === "error" ? "var(--danger)" : "#0f0");
    div.innerHTML = `<span style="color:var(--text-muted)">[${time}]</span> > ${msg}`;
    logEl.appendChild(div);
    logEl.scrollTop = logEl.scrollHeight;
}

function updateDashBallHistory(balls) {
    const container = document.getElementById("dash-ball-history");
    if (!container) return;
    
    container.innerHTML = "";
    balls.forEach(ball => {
        const div = document.createElement("div");
        div.className = "history-ball";
        if (ball === '6') div.classList.add("six");
        else if (ball === '4') div.classList.add("four");
        else if (ball.includes('W')) div.classList.add("wicket");
        else if (ball === '0') div.classList.add("dot");
        
        div.textContent = ball;
        container.appendChild(div);
    });
}

function quickEvent(event) {
    // Animation for button
    const btn = document.querySelector(`.btn-${event}`);
    if (btn) {
        gsap.fromTo(btn, { scale: 0.95 }, { scale: 1, duration: 0.3, ease: "back.out(2)" });
    }
    
    triggerEvent(event);
}

function pushDashComm() {
    const text = document.getElementById("dash-comm").value;
    if (!text) return alert("Please enter commentary first.");
    
    globalCommentary = text;
    syncManual();
    
    // Clear input and show feedback
    document.getElementById("dash-comm").value = "";
    logToDashEngine(`Manual Comm Pushed: ${text}`, "info");
}

function startAutoSync() {
    const url = inputUrl.value.trim();
    if (!url) return alert("Please enter a match URL.");

    const voiceConfig = {
        name: ttsVoice.value,
        style: commStyle.value,
        pitch: voicePitch.value,
        speed: voiceSpeed.value,
        ytProfile: ytVoiceUrl.value.trim(),
        customVoiceId: customVoiceIdInput ? customVoiceIdInput.value.trim() : ""
    };

    statusMsg.textContent = "Status: STARTING...";
    authFetch('/api/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url, voiceConfig: voiceConfig })
    }).then(res => res.json())
      .then(data => {
          if (data.status === 'started') {
              statusMsg.textContent = "Status: RUNNING";
          }
      });
}

function stopTracking() {
    authFetch('/api/stop', { method: 'POST' })
      .then(res => res.json())
      .then(data => {
          statusMsg.textContent = "Status: STOPPED";
      });
}

async function testCommentaryAudio() {
    const text = document.getElementById("m-comm").value;
    if (!text) return alert("Enter commentary text first.");
    
    const voiceConfig = {
        name: ttsVoice.value,
        style: commStyle.value,
        pitch: voicePitch.value,
        speed: voiceSpeed.value,
        customVoiceId: customVoiceIdInput ? customVoiceIdInput.value.trim() : ""
    };

    await authFetch('/api/match/test-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceConfig })
    });
}

async function testAICommentary() {
    const voiceConfig = {
        name: ttsVoice.value,
        style: commStyle.value,
        pitch: voicePitch.value,
        speed: voiceSpeed.value,
        customVoiceId: customVoiceIdInput ? customVoiceIdInput.value.trim() : ""
    };

    await authFetch('/api/match/test-ai-commentary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voiceConfig })
    });
}

// --- UTILS ---
function triggerEvent(event) {
    authFetch('/api/match/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event })
    });
}

function pushCommentary() {
    const text = document.getElementById("m-comm").value;
    authFetch('/api/match/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            commentary: text,
            triggerAudio: false,
            batsman: { name: document.getElementById("p-bat1-name")?.value || "BAT 1", runs: 0, balls: 0 },
            bat2: { name: document.getElementById("p-bat2-name")?.value || "BAT 2", runs: 0, balls: 0 },
            bowler: { name: document.getElementById("p-bowl-name")?.value || "BOWL", wickets: 0, runs: 0, overs: "0.0" }
        })
    });
}

async function autoSetupFromUrl() {
    const url = document.getElementById("input-id").value;
    if (!url) return alert("Please enter a match URL first!");

    const statusMsg = document.getElementById("auto-status-msg");
    statusMsg.textContent = "Status: FETCHING SETUP...";
    statusMsg.style.color = "var(--warning)";

    try {
        const response = await authFetch('/api/match/setup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error);

        console.log("[AUTO SETUP] Received:", data);

        // 1. Populate Team Info
        if (data.t1) {
            document.getElementById("t1-name").value = data.t1;
            document.getElementById("t1-short").value = data.t1.substring(0, 3).toUpperCase();
            document.getElementById("t-t1").value = data.t1.substring(0, 3).toUpperCase();
            document.getElementById("m-bat").value = data.t1.substring(0, 3).toUpperCase();
        }
        if (data.t2) {
            document.getElementById("t2-name").value = data.t2;
            document.getElementById("t2-short").value = data.t2.substring(0, 3).toUpperCase();
            document.getElementById("t-t2").value = data.t2.substring(0, 3).toUpperCase();
        }
        if (data.t1Logo) {
            document.getElementById("t1-logo").value = data.t1Logo;
            document.getElementById("t-t1-logo").value = data.t1Logo;
            document.getElementById("m-logo").value = data.t1Logo;
        }
        if (data.t2Logo) {
            document.getElementById("t2-logo").value = data.t2Logo;
            document.getElementById("t-t2-logo").value = data.t2Logo;
        }

        // 1.5. Populate Metadata
        if (data.venue) document.getElementById("t-venue").value = data.venue;
        if (data.series) document.getElementById("t-tour").value = data.series;
        if (data.toss) document.getElementById("t-toss").value = data.toss;

        // 2. Populate Playing 11 & Player Database
        if (data.playing11 && data.playing11.length > 0) {
            const teamShort = data.t1.substring(0, 3).toUpperCase();
            
            // Add all players to database if they don't exist
            data.playing11.forEach(name => {
                const exists = playerDatabase.find(p => p.name.toLowerCase() === name.toLowerCase());
                if (!exists) {
                    playerDatabase.push({
                        name: name,
                        team: teamShort,
                        role: "Player",
                        img: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=fbbf24&bold=true`
                    });
                }
            });

            // Update UI
            filterPlayers(); 
            renderSquadSelector();

            // Populate Playing 11 with the first 11
            playing11 = data.playing11.slice(0, 11).map(name => ({
                name: name,
                team: teamShort,
                role: "Player",
                img: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=fbbf24&bold=true`,
                isCaptain: false,
                isWK: false
            }));
            updatePlaying11UI();
        }

        statusMsg.textContent = "Status: AUTO SETUP COMPLETE!";
        statusMsg.style.color = "var(--success)";
        
        // Trigger a sync to update overlay
        forceSync();

    } catch (e) {
        console.error("[AUTO SETUP] Error:", e);
        statusMsg.textContent = "Status: FETCH FAILED (" + e.message + ")";
        statusMsg.style.color = "var(--danger)";
    }
}

// --- TAB SWITCHING ---
function updateDataSource() {
    const source = document.getElementById('active-source-select').value;
    const rapidConfig = document.getElementById('rapidapi-config');
    if (rapidConfig) {
        rapidConfig.style.display = source === 'rapidapi' ? 'block' : 'none';
    }
}

async function saveSystemSettings() {
    const activeSource = document.getElementById('active-source-select').value;
    const rapidApiKey = document.getElementById('rapidapi-key-input').value;
    const geminiApiKey = document.getElementById('gemini-key-input').value;
    const googleTtsKey = document.getElementById('google-tts-key-input').value;

    try {
        const res = await authFetch('/api/match/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ activeSource, rapidApiKey, geminiApiKey, googleTtsKey })
        });
        const data = await res.json();
        
        if (data.status === 'success') {
            alert("Settings saved successfully!");
            logToDashEngine("System Settings Updated", "info");
        } else {
            alert("Error saving settings: " + data.error);
        }
    } catch (e) {
        alert("Network Error: " + e.message);
    }
}

// Initialize settings UI
document.addEventListener("DOMContentLoaded", () => {
    updateDataSource();
});

function switchTab(btn, tabId) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    btn.classList.add('active');
    document.getElementById(tabId).classList.add('active');
}

// --- TEAM & GRAPHICS SYNC ---
function syncGraphics() {
    const data = {
        t1: document.getElementById("t1-short").value || document.getElementById("t1-name").value,
        t2: document.getElementById("t2-short").value || document.getElementById("t2-name").value,
        t1Logo: document.getElementById("t1-logo").value,
        t2Logo: document.getElementById("t2-logo").value,
        status: "LIVE"
    };

    authFetch('/api/match/topbar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    }).then(res => res.json())
      .then(res => console.log("Graphics Synced:", res));
}

// --- PLAYER SYNC ---
function syncPlayers() {
    // Collect all current player data
    const data = {
        batTeamName: document.getElementById("t1-short").value || "BAT",
        batTeamLogo: document.getElementById("t1-logo").value,
        batsman: {
            name: document.getElementById("p-bat1-name").value,
            runs: 0, balls: 0, fours: 0, sixes: 0
        },
        bat2: {
            name: document.getElementById("p-bat2-name").value,
            runs: 0, balls: 0, fours: 0, sixes: 0
        },
        bowler: {
            name: document.getElementById("p-bowl-name").value,
            wickets: 0, runs: 0, overs: "0.0", econ: "0.00"
        },
        bat1Img: document.getElementById("p-bat1-img").value,
        bat2Img: document.getElementById("p-bat2-img").value,
        bowlImg: document.getElementById("p-bowl-img").value,
        triggerAudio: false
    };

    authFetch('/api/match/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    }).then(res => res.json())
      .then(res => console.log("Players Synced:", res));
}

// --- PRESETS & LEAGUES ---
const leagueData = {
    IPL: [
        { name: "Royal Challengers Bengaluru", short: "RCB", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/2/2b/Royal_Challengers_Bangalore_Logo.svg/1200px-Royal_Challengers_Bangalore_Logo.svg.png" },
        { name: "Chennai Super Kings", short: "CSK", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/2/2b/Chennai_Super_Kings_Logo.svg/1200px-Chennai_Super_Kings_Logo.svg.png" },
        { name: "Mumbai Indians", short: "MI", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/c/cd/Mumbai_Indians_Logo.svg/1200px-Mumbai_Indians_Logo.svg.png" },
        { name: "Rajasthan Royals", short: "RR", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/d/d4/Rajasthan_Royals_Logo.svg/1200px-Rajasthan_Royals_Logo.svg.png" },
        { name: "Kolkata Knight Riders", short: "KKR", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/4/4c/Kolkata_Knight_Riders_Logo.svg/1200px-Kolkata_Knight_Riders_Logo.svg.png" },
        { name: "Gujarat Titans", short: "GT", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/0/09/Gujarat_Titans_Logo.svg/1200px-Gujarat_Titans_Logo.svg.png" },
        { name: "Lucknow Super Giants", short: "LSG", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/a/a9/Lucknow_Super_Giants_Logo.svg/1200px-Lucknow_Super_Giants_Logo.svg.png" },
        { name: "Delhi Capitals", short: "DC", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/2/2f/Delhi_Capitals_Logo.svg/1200px-Delhi_Capitals_Logo.svg.png" },
        { name: "Punjab Kings", short: "PBKS", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/d/d4/Punjab_Kings_Logo.svg/1200px-Punjab_Kings_Logo.svg.png" },
        { name: "Sunrisers Hyderabad", short: "SRH", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/8/81/Sunrisers_Hyderabad.svg/1200px-Sunrisers_Hyderabad.svg.png" }
    ],
    International: [
        { name: "India", short: "IND", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/8/8d/Indian_Cricket_Team_Logo.svg/1200px-Indian_Cricket_Team_Logo.svg.png" },
        { name: "Australia", short: "AUS", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/3/33/Cricket_Australia_logo.svg/1200px-Cricket_Australia_logo.svg.png" },
        { name: "England", short: "ENG", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/c/ce/England_Cricket_logo.svg/1200px-England_Cricket_logo.svg.png" },
        { name: "South Africa", short: "SA", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/4/4c/South_Africa_Cricket_Logo.svg/1200px-South_Africa_Cricket_Logo.svg.png" },
        { name: "New Zealand", short: "NZ", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/d/d4/New_Zealand_Cricket_logo.svg/1200px-New_Zealand_Cricket_logo.svg.png" },
        { name: "Pakistan", short: "PAK", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/b/b3/Pakistan_Cricket_Board_logo.svg/1200px-Pakistan_Cricket_Board_logo.svg.png" }
    ],
    BBL: [
        { name: "Perth Scorchers", short: "PS", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/1/1b/Perth_Scorchers_Logo.svg/1200px-Perth_Scorchers_Logo.svg.png" },
        { name: "Sydney Sixers", short: "SS", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/2/2a/Sydney_Sixers_Logo.svg/1200px-Sydney_Sixers_Logo.svg.png" }
    ],
    PSL: [
        { name: "Lahore Qalandars", short: "LQ", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/c/c5/Lahore_Qalandars_Logo.svg/1200px-Lahore_Qalandars_Logo.svg.png" },
        { name: "Peshawar Zalmi", short: "PZ", logo: "https://upload.wikimedia.org/wikipedia/en/thumb/3/32/Peshawar_Zalmi_Logo.svg/1200px-Peshawar_Zalmi_Logo.svg.png" }
    ]
};

function filterTeams() {
    const league = document.getElementById("league-select").value;
    const container = document.getElementById("team-library-grid");
    if (!container) return;

    container.innerHTML = "";
    const teams = leagueData[league] || [];

    teams.forEach((team) => {
        const div = document.createElement("div");
        div.className = "preset-item";
        div.innerHTML = `
            <img src="${team.logo}" style="width:40px; height:40px; object-fit:contain; border-radius:4px; background:#fff; padding:2px;">
            <span>${team.short}</span>
            <div style="display:flex; gap:5px; width:100%;">
                <button onclick="loadTeamData('${team.short}', '${team.name}', '${team.logo}', 1)" style="flex:1; padding:4px; font-size:10px;">T1</button>
                <button onclick="loadTeamData('${team.short}', '${team.name}', '${team.logo}', 2)" style="flex:1; padding:4px; font-size:10px; background:#f97316;">T2</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function loadTeamData(short, full, logo, slot) {
    if (slot === 1) {
        document.getElementById("t1-name").value = full;
        document.getElementById("t1-short").value = short;
        document.getElementById("t1-logo").value = logo;
    } else {
        document.getElementById("t2-name").value = full;
        document.getElementById("t2-short").value = short;
        document.getElementById("t2-logo").value = logo;
    }
}

// --- PLAYER DATABASE ---
let playerDatabase = [
    // RCB
    { name: "Virat Kohli", team: "RCB", role: "Batter", img: "https://www.royalchallengers.com/PRRCB01/public/2023-04/Virat-Kohli.png" },
    { name: "Faf du Plessis", team: "RCB", role: "Batter", img: "https://www.royalchallengers.com/PRRCB01/public/2023-04/Faf-du-Plessis.png" },
    { name: "Glenn Maxwell", team: "RCB", role: "All-Rounder", img: "https://www.royalchallengers.com/PRRCB01/public/2023-04/Glenn-Maxwell.png" },
    { name: "Mohammed Siraj", team: "RCB", role: "Bowler", img: "https://www.royalchallengers.com/PRRCB01/public/2023-04/Mohammed-Siraj.png" },
    
    // CSK
    { name: "MS Dhoni", team: "CSK", role: "WK-Batter", img: "https://static.iplt20.com/players/210/1.png" },
    { name: "Ruturaj Gaikwad", team: "CSK", role: "Batter", img: "https://static.iplt20.com/players/210/5443.png" },
    { name: "Ravindra Jadeja", team: "CSK", role: "All-Rounder", img: "https://static.iplt20.com/players/210/9.png" },
    
    // MI
    { name: "Rohit Sharma", team: "MI", role: "Batter", img: "https://static.iplt20.com/players/210/107.png" },
    { name: "Hardik Pandya", team: "MI", role: "All-Rounder", img: "https://static.iplt20.com/players/210/2740.png" },
    { name: "Jasprit Bumrah", team: "MI", role: "Bowler", img: "https://static.iplt20.com/players/210/1124.png" },
    
    // RR
    { name: "Sanju Samson", team: "RR", role: "WK-Batter", img: "https://static.iplt20.com/players/210/258.png" },
    { name: "Yashasvi Jaiswal", team: "RR", role: "Batter", img: "https://static.iplt20.com/players/210/13537.png" },
    { name: "Yuzvendra Chahal", team: "RR", role: "Bowler", img: "https://static.iplt20.com/players/210/111.png" },

    // India
    { name: "Shubman Gill", team: "IND", role: "Batter", img: "https://static.iplt20.com/players/210/3779.png" },
    { name: "Rishabh Pant", team: "IND", role: "WK-Batter", img: "https://static.iplt20.com/players/210/2972.png" },
    { name: "Kuldeep Yadav", team: "IND", role: "Bowler", img: "https://static.iplt20.com/players/210/261.png" }
];

function filterPlayers() {
    const team = document.getElementById("player-team-filter").value;
    const role = document.getElementById("player-role-filter")?.value || "ALL";
    const search = document.getElementById("player-search").value.toLowerCase();
    const container = document.getElementById("player-library-grid");
    if (!container) return;

    container.innerHTML = "";
    
    const players = playerDatabase.filter(p => {
        const matchesTeam = team === "ALL" || p.team === team;
        const matchesRole = role === "ALL" || p.role === role;
        const matchesSearch = p.name.toLowerCase().includes(search);
        return matchesTeam && matchesRole && matchesSearch;
    });

    players.forEach((p) => {
        const isBat1 = document.getElementById("p-bat1-name").value === p.name;
        const isBat2 = document.getElementById("p-bat2-name").value === p.name;
        const isBowl = document.getElementById("p-bowl-name").value === p.name;
        const isSelected = isBat1 || isBat2 || isBowl;

        const div = document.createElement("div");
        div.className = `player-item ${isSelected ? 'selected' : ''}`;
        div.innerHTML = `
            <img src="${p.img}" class="player-img-small" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=0f172a&color=fbbf24'">
            <div class="player-info-mini">
                <span class="p-name-mini">${p.name}</span>
                <span class="p-role-mini">${p.role}</span>
                <span class="p-team-mini">${p.team}</span>
            </div>
            <div class="p-actions">
                <button onclick="selectPlayer('${p.name}', '${p.img}', 'bat1')" style="${isBat1 ? 'background:var(--success); color:#fff;' : ''}">B1</button>
                <button onclick="selectPlayer('${p.name}', '${p.img}', 'bat2')" style="${isBat2 ? 'background:var(--success); color:#fff;' : ''}">B2</button>
                <button onclick="selectPlayer('${p.name}', '${p.img}', 'bowl')" style="${isBowl ? 'background:var(--warning); color:#000;' : 'background:#f97316;'}">BW</button>
            </div>
        `;
        container.appendChild(div);
    });
}

// --- PLAYER PHOTO SYSTEM ---
function handlePlayerUpload(input, slot) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            document.getElementById(`p-${slot}-img`).value = base64;
            document.getElementById(`img-${slot}`).src = base64;
            syncPlayers(); // Auto-sync on upload
        };
        reader.readAsDataURL(input.files[0]);
    }
}

async function autoFetchPlayerPhoto(slot) {
    const name = document.getElementById(`p-${slot}-name`).value.trim();
    if (!name) return;

    const imgEl = document.getElementById(`img-${slot}`);
    const inputEl = document.getElementById(`p-${slot}-img`);
    
    // Show loading state or placeholder
    imgEl.src = "https://ui-avatars.com/api/?name=...&background=0f172a&color=fbbf24&bold=true";

    // Try to find in database first
    const dbMatch = playerDatabase.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (dbMatch && dbMatch.img) {
        imgEl.src = dbMatch.img;
        inputEl.value = dbMatch.img;
        return;
    }

    // Heuristic: Try Google/IPL public pattern (Simulation for now as we don't have a real API key)
    // In a real scenario, we could use a search API or a specific sports API
    // For now, we'll use a high-quality avatar generator as the "Auto" fallback
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=fbbf24&bold=true&size=256&font-size=0.45`;
    
    imgEl.src = avatarUrl;
    inputEl.value = avatarUrl;
    
    // Log for debug
    console.log(`[PHOTO] Auto-generated avatar for ${name}`);
}

function selectPlayer(name, img, slot) {
    const nameEl = document.getElementById(`p-${slot}-name`);
    const imgInputEl = document.getElementById(`p-${slot}-img`);
    const imgPreviewEl = document.getElementById(`img-${slot}`);
    const slotCard = document.querySelector(`.selected-player-preview[data-slot="${slot}"]`) || imgPreviewEl.closest('.selected-player-preview');

    nameEl.value = name;
    imgInputEl.value = img;
    imgPreviewEl.src = img || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=fbbf24&bold=true`;
    
    // Smooth selection animation
    if (slotCard) {
        gsap.fromTo(slotCard, 
            { x: -10, borderColor: "var(--accent)", backgroundColor: "rgba(59, 130, 246, 0.2)" }, 
            { x: 0, borderColor: "var(--border)", backgroundColor: "rgba(255, 255, 255, 0.05)", duration: 0.5, ease: "power2.out" }
        );
    }
    
    // Automatically trigger sync for that specific slot
    syncPlayers();
    filterPlayers(); // Refresh roster to show selection highlights
}

function swapBatters() {
    const b1Name = document.getElementById("p-bat1-name").value;
    const b1Img = document.getElementById("p-bat1-img").value;
    const b2Name = document.getElementById("p-bat2-name").value;
    const b2Img = document.getElementById("p-bat2-img").value;

    document.getElementById("p-bat1-name").value = b2Name;
    document.getElementById("p-bat1-img").value = b2Img;
    document.getElementById("img-bat1").src = b2Img || `https://ui-avatars.com/api/?name=${encodeURIComponent(b2Name || '?')}&background=0f172a&color=fbbf24&bold=true`;

    document.getElementById("p-bat2-name").value = b1Name;
    document.getElementById("p-bat2-img").value = b1Img;
    document.getElementById("img-bat2").src = b1Img || `https://ui-avatars.com/api/?name=${encodeURIComponent(b1Name || '?')}&background=0f172a&color=fbbf24&bold=true`;

    syncPlayers();
}

function clearPlayers() {
    ['bat1', 'bat2', 'bowl'].forEach(slot => {
        document.getElementById(`p-${slot}-name`).value = "";
        document.getElementById(`p-${slot}-img`).value = "";
        document.getElementById(`img-${slot}`).src = 'https://ui-avatars.com/api/?name=?&background=0f172a&color=fbbf24&bold=true';
    });
    syncPlayers();
}

// --- BROADCAST SETTINGS & OBS WEBSOCKET ---
let obs = null;

async function connectOBS() {
    const host = document.getElementById("obs-host").value;
    const port = document.getElementById("obs-port").value;
    const password = document.getElementById("obs-pass").value;
    const status = document.getElementById("obs-ws-status");

    status.textContent = "CONNECTING...";
    status.style.background = "var(--warning)";

    try {
        if (!obs) obs = new OBSWebSocket();
        await obs.connect(`ws://${host}:${port}`, password);
        
        status.textContent = "CONNECTED";
        status.style.background = "var(--success)";
        console.log("[OBS] Connected successfully");
    } catch (e) {
        console.error("[OBS] Connection failed:", e);
        status.textContent = "ERROR: " + e.message;
        status.style.background = "var(--danger)";
    }
}

// Automatically switch OBS scenes on events
function triggerOBSScene(sceneName) {
    if (!obs || !sceneName) return;
    try {
        obs.call('SetCurrentProgramScene', { sceneName });
        console.log(`[OBS] Switched to scene: ${sceneName}`);
    } catch (e) {
        console.error("[OBS] Scene switch failed:", e);
    }
}

// Override triggerEvent to include OBS
const originalTriggerEvent = triggerEvent;
triggerEvent = function(event) {
    originalTriggerEvent(event);
    
    // Check for OBS scene switching
    if (event === 'six' || event === 'four') {
        const scene = document.getElementById("scene-boundary")?.value;
        if (scene) triggerOBSScene(scene);
    } else if (event === 'wicket') {
        const scene = document.getElementById("scene-wicket-obs")?.value;
        if (scene) triggerOBSScene(scene);
    }
};

function updateAudioSettings() {
    const vol = document.getElementById("crowd-vol").value;
    const autoExcitement = document.getElementById("auto-excitement").checked;
    const delay = document.getElementById("comm-delay").value;

    authFetch('/api/match/audio-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vol, autoExcitement, delay })
    });
}

function updateBranding() {
    const name = document.getElementById("brand-name").value;
    const pos = document.getElementById("brand-pos").value;

    authFetch('/api/match/topbar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            brandName: name, 
            brandPos: pos,
            type: 'branding_update'
        })
    });
}

// --- PLAYING 11 ENGINE ---
let playing11 = [];

function renderSquadSelector() {
    const team = document.getElementById("p11-team-select").value;
    const container = document.getElementById("squad-list-grid");
    if (!container) return;

    container.innerHTML = "";
    const players = playerDatabase.filter(p => p.team === team);

    players.forEach(p => {
        const isSelected = playing11.some(sel => sel.name === p.name);
        const div = document.createElement("div");
        div.className = `squad-item ${isSelected ? 'selected' : ''}`;
        div.innerHTML = `
            <input type="checkbox" ${isSelected ? 'checked' : ''} style="width:20px; height:20px; margin:0;">
            <img src="${p.img}" class="player-img-small" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=0f172a&color=fbbf24'">
            <div class="player-info-mini">
                <span class="p-name-mini">${p.name}</span>
                <span class="p-role-mini">${p.role}</span>
            </div>
        `;
        div.onclick = (e) => {
            if (e.target.tagName === 'INPUT') return;
            togglePlayerSelection(p);
        };
        const checkbox = div.querySelector('input');
        checkbox.onclick = () => togglePlayerSelection(p);
        
        container.appendChild(div);
    });
}

function togglePlayerSelection(player) {
    const index = playing11.findIndex(p => p.name === player.name);
    const itemEl = Array.from(document.querySelectorAll('.squad-item')).find(el => el.querySelector('.p-name-mini').textContent === player.name);

    if (index > -1) {
        playing11.splice(index, 1);
        if (itemEl) gsap.to(itemEl, { scale: 1, duration: 0.3, ease: "back.out(2)" });
    } else {
        if (playing11.length >= 11) return alert("Playing 11 already full!");
        playing11.push({ ...player, isCaptain: false, isWK: false });
        if (itemEl) {
            gsap.fromTo(itemEl, 
                { scale: 0.9, backgroundColor: "rgba(16, 185, 129, 0.3)" }, 
                { scale: 1, backgroundColor: "rgba(16, 185, 129, 0.1)", duration: 0.4, ease: "back.out(2)" }
            );
        }
    }
    updatePlaying11UI();
    renderSquadSelector();
}

function updatePlaying11UI() {
    const list = document.getElementById("playing11-sortable-list");
    const count = document.getElementById("p11-count");
    if (!list) return;

    list.innerHTML = "";
    count.textContent = `${playing11.length} / 11`;

    playing11.forEach((p, i) => {
        const div = document.createElement("div");
        div.className = "p11-item";
        div.draggable = true;
        div.innerHTML = `
            <div class="p11-number">${i + 1}</div>
            <img src="${p.img}" class="player-img-small" style="width:35px; height:35px;" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=0f172a&color=fbbf24'">
            <div class="p11-info">
                <span class="p11-name">${p.name}</span>
                <span class="p11-role">${p.role}</span>
            </div>
            <div class="p11-badges">
                <div class="p11-badge cap ${p.isCaptain ? 'active' : ''}" onclick="toggleRole(${i}, 'isCaptain')">C</div>
                <div class="p11-badge wk ${p.isWK ? 'active' : ''}" onclick="toggleRole(${i}, 'isWK')">WK</div>
                <div class="p11-badge" style="background:var(--danger); border:none;" onclick="removePlayerFrom11(${i})">✕</div>
            </div>
        `;

        // Drag and Drop Logic
        div.ondragstart = (e) => {
            e.dataTransfer.setData("text/plain", i);
            div.classList.add("dragging");
        };
        div.ondragover = (e) => e.preventDefault();
        div.ondrop = (e) => {
            e.preventDefault();
            const fromIndex = parseInt(e.dataTransfer.getData("text/plain"));
            const toIndex = i;
            reorderPlaying11(fromIndex, toIndex);
        };
        div.ondragend = () => div.classList.remove("dragging");

        list.appendChild(div);
    });
}

function toggleRole(index, role) {
    // If setting captain, unset others
    if (role === 'isCaptain' && !playing11[index].isCaptain) {
        playing11.forEach(p => p.isCaptain = false);
    }
    // If setting WK, unset others
    if (role === 'isWK' && !playing11[index].isWK) {
        playing11.forEach(p => p.isWK = false);
    }
    
    playing11[index][role] = !playing11[index][role];
    updatePlaying11UI();
}

function removePlayerFrom11(index) {
    playing11.splice(index, 1);
    updatePlaying11UI();
    renderSquadSelector();
}

function reorderPlaying11(from, to) {
    const item = playing11.splice(from, 1)[0];
    playing11.splice(to, 0, item);
    updatePlaying11UI();
}

function savePlaying11() {
    if (playing11.length < 11) {
        if (!confirm("Playing 11 is not full. Save anyway?")) return;
    }
    
    const team = document.getElementById("p11-team-select").value;
    console.log(`Saving Playing 11 for ${team}:`, playing11);
    
    // Push to server/overlay
    authFetch('/api/match/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            playing11: playing11,
            team: team,
            type: 'playing11_update'
        })
    }).then(() => alert("Playing 11 Saved & Synced!"));
}

// --- MANUAL OVERRIDE SYNC ---
let globalCommentary = "Waiting for events...";

function syncManual() {
    const data = {
        batTeamName: document.getElementById('m-bat').value.trim(),
        batTeamLogo: document.getElementById('m-logo').value.trim(),
        score: document.getElementById('man-score').value,
        overs: document.getElementById('man-overs').value,
        batsman: { 
            name: document.getElementById('b1-name').value, 
            runs: document.getElementById('b1-r').value, 
            balls: document.getElementById('b1-b').value,
            fours: document.getElementById('b1-4').value,
            sixes: document.getElementById('b1-6').value
        },
        bat2: {
            name: document.getElementById('b2-name').value, 
            runs: document.getElementById('b2-r').value, 
            balls: document.getElementById('b2-b').value,
            fours: document.getElementById('b2-4').value,
            sixes: document.getElementById('b2-6').value
        },
        bowler: { 
            name: document.getElementById('bw-name').value, 
            overs: document.getElementById('bw-o').value, 
            runs: document.getElementById('bw-r').value, 
            wickets: document.getElementById('bw-w').value,
            econ: document.getElementById('bw-econ').value
        },
        crr: document.getElementById('man-crr').value.trim(),
        rrr: document.getElementById('man-rrr').value.trim(),
        ptnr: document.getElementById('man-part').value.trim(),
        proj: document.getElementById('man-proj').value.trim(),
        target: document.getElementById('man-target').value.trim(),
        matchStatus: document.getElementById('man-status').value.trim(),
        powerplay: document.getElementById('man-powerplay').checked ? "P" : "",
        strike1: document.getElementById('b1-strike').checked,
        strike2: document.getElementById('b2-strike').checked,
        commentary: globalCommentary,
        lastBalls: ["0", "W", "1", "4", "0", "6"]
    };

    authFetch('/api/match/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    }).then(() => {
        const status = document.getElementById('sync-status');
        if (status) {
            status.style.opacity = '0.5';
            setTimeout(() => status.style.opacity = '1', 150);
        }
    });
}

// --- FIELDING MATRIX ENGINE ---
const fielders = [
    { id: 'b1', label: 'Batter', x: 50, y: 55, type: 'batter' },
    { id: 'b2', label: 'Batter', x: 48, y: 43, type: 'batter' },
    { id: 'bowl', label: 'Bowler', x: 50, y: 38, type: 'fielder' },
    { id: 'w', label: 'WK', x: 50, y: 65, type: 'fielder' },
    { id: 'p', label: 'Point', x: 25, y: 55, type: 'fielder' },
    { id: 'c', label: 'Cover', x: 30, y: 40, type: 'fielder' },
    { id: 'mo', label: 'Mid Off', x: 42, y: 25, type: 'fielder' },
    { id: 'mn', label: 'Mid On', x: 55, y: 25, type: 'fielder' },
    { id: 'sq', label: 'Sq Leg', x: 75, y: 55, type: 'fielder' },
    { id: 'fl', label: 'F Leg', x: 70, y: 70, type: 'fielder' },
    { id: 'tm', label: '3rd Man', x: 25, y: 75, type: 'fielder' },
    { id: 'dc', label: 'Dp Cov', x: 15, y: 35, type: 'fielder' },
    { id: 'lo', label: 'Long On', x: 65, y: 15, type: 'fielder' }
];

let draggedNode = null;

function initFielders() {
    const dragMap = document.getElementById('drag-map');
    if (!dragMap) return;

    dragMap.innerHTML = '<div class="inner-circle"></div><div class="pitch-rect"></div>';
    
    fielders.forEach(f => {
        let div = document.createElement('div');
        div.className = f.type === 'batter' ? 'drag-node batter-node' : 'drag-node';
        div.id = 'fn_' + f.id;
        div.setAttribute('data-label', f.label);
        div.style.left = f.x + '%';
        div.style.top = f.y + '%';
        
        div.onmousedown = (e) => {
            draggedNode = f;
            document.onmousemove = dragMove;
            document.onmouseup = () => { document.onmousemove = null; document.onmouseup = null; };
        };
        dragMap.appendChild(div);
    });
}

function dragMove(e) {
    if (!draggedNode) return;
    const dragMap = document.getElementById('drag-map');
    const rect = dragMap.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / rect.width) * 100;
    let y = ((e.clientY - rect.top) / rect.height) * 100;
    x = Math.max(0, Math.min(100, x));
    y = Math.max(0, Math.min(100, y));
    draggedNode.x = x; draggedNode.y = y;
    const el = document.getElementById('fn_' + draggedNode.id);
    if (el) {
        el.style.left = x + '%';
        el.style.top = y + '%';
    }
}

const fieldPresets = {
    powerplay: [ {id: 'p', x: 25, y: 55}, {id: 'c', x: 30, y: 35}, {id: 'mo', x: 42, y: 22}, {id: 'mn', x: 53, y: 22}, {id: 'sq', x: 72, y: 50}, {id: 'fl', x: 65, y: 70}, {id: 'tm', x: 30, y: 70}, {id: 'dc', x: 25, y: 35}, {id: 'lo', x: 55, y: 5} ],
    death: [ {id: 'p', x: 15, y: 55}, {id: 'c', x: 15, y: 25}, {id: 'mo', x: 35, y: 15}, {id: 'mn', x: 60, y: 15}, {id: 'sq', x: 80, y: 55}, {id: 'fl', x: 80, y: 80}, {id: 'tm', x: 15, y: 80}, {id: 'dc', x: 10, y: 35}, {id: 'lo', x: 70, y: 5} ],
    spin: [ {id: 'p', x: 35, y: 55}, {id: 'c', x: 40, y: 35}, {id: 'mo', x: 45, y: 30}, {id: 'mn', x: 65, y: 35}, {id: 'sq', x: 65, y: 50}, {id: 'fl', x: 70, y: 75}, {id: 'tm', x: 25, y: 75}, {id: 'dc', x: 10, y: 25}, {id: 'lo', x: 75, y: 10} ]
};

function loadPreset(name) {
    if(!fieldPresets[name]) return;
    fieldPresets[name].forEach(p => {
        let match = fielders.find(f => f.id === p.id);
        if(match) {
            match.x = p.x; match.y = p.y;
            const el = document.getElementById('fn_' + match.id);
            if (el) {
                el.style.left = p.x + '%';
                el.style.top = p.y + '%';
            }
        }
    });
}

function syncField() {
    authFetch('/api/match/field-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fielders })
    }).then(() => {
        const btn = document.querySelector('.btn-success[onclick="syncField()"]');
        if (btn) {
            const orig = btn.innerText;
            btn.innerText = "✓ SYNCED!";
            setTimeout(() => btn.innerText = orig, 2000);
        }
    });
}

function toggleEngineSettings() {
    const engine = document.getElementById('ttsEngine').value;
    document.querySelectorAll('.engine-extra').forEach(el => el.classList.add('hidden'));
    if (engine === 'google') document.getElementById('google-settings').classList.remove('hidden');
    if (engine === 'xtts') document.getElementById('xtts-settings').classList.remove('hidden');
}

async function processVoiceCloning() {
    const ytLink = document.getElementById('xtts-yt-link').value.trim();
    const fileInput = document.getElementById('xtts-file');
    
    if (!ytLink && (!fileInput.files || fileInput.files.length === 0)) {
        return alert("Please provide a YouTube link or upload a file.");
    }

    const formData = new FormData();
    if (ytLink) formData.append('ytLink', ytLink);
    if (fileInput.files[0]) formData.append('voiceSample', fileInput.files[0]);

    const btn = document.querySelector('button[onclick="processVoiceCloning()"]');
    btn.innerText = "CLONING VOICE...";
    btn.disabled = true;

    try {
        const res = await fetch('/api/admin/process-xtts', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        if (data.status === 'success') {
            alert("Voice Cloned Successfully!");
        } else {
            alert("Error: " + data.error);
        }
    } catch (e) {
        alert("Cloning Failed: " + e.message);
    } finally {
        btn.innerText = "PROCESS VOICE CLONE";
        btn.disabled = false;
    }
}

function syncTopBar() {
    const data = {
        tour: document.getElementById('t-tour').value,
        status: document.getElementById('t-status').value,
        t1: document.getElementById('t-t1').value,
        t1Logo: document.getElementById('t-t1-logo').value.trim(),
        t2: document.getElementById('t-t2').value,
        t2Logo: document.getElementById('t-t2-logo').value.trim(),
        venue: document.getElementById('t-venue').value,
        mtype: document.getElementById('t-type').value,
        toss: document.getElementById('t-toss').value,
        umpires: document.getElementById('t-umpires').value,
        inn1: document.getElementById('t-inn1').value,
        inn2: document.getElementById('t-inn2').value,
        high: document.getElementById('t-high').value,
        low: document.getElementById('t-low').value,
        isLive: document.getElementById('t-live').checked
    };
    authFetch('/api/match/topbar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
}

// Initial load
document.addEventListener("DOMContentLoaded", () => {
    filterTeams();
    filterPlayers();
    renderSquadSelector();
    initFielders();
});

function forceSync() {
    syncGraphics();
    syncPlayers();
    syncManual();
}
