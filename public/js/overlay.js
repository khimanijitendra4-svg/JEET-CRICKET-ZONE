const socket = io();

let overlayToken = "";

async function getOverlayToken() {
    try {
        const res = await fetch('/api/overlay/token');
        const data = await res.json();
        overlayToken = data.token;
        console.log("[AUTH] Overlay token obtained");
    } catch (e) {
        console.error("[AUTH] Failed to get overlay token:", e);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    getOverlayToken();
});

const overlayWrapper = document.getElementById("overlay-wrapper");
const commentaryPopup = document.getElementById("commentaryPopup");
const obsAudioPlayer = document.getElementById("obsAudioPlayer");
const crowdAudioPlayer = document.getElementById("crowdAudioPlayer");
const commentaryText = document.getElementById("commentaryText");

let currentAudioFile = "";
let currentCommentaryText = "";
let audioEnabled = false;

function initializeAudio() {
    audioEnabled = true;
    console.log("[AUDIO] System enabled by user");
    document.getElementById("audioInitializer").style.opacity = "0";
    setTimeout(() => document.getElementById("audioInitializer").classList.add("hidden"), 500);
    
    // Play a silent sound to unlock audio context
    obsAudioPlayer.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
    obsAudioPlayer.play().then(() => {
        console.log("[AUDIO] Context successfully unlocked");
    }).catch(e => console.error("[AUDIO] Unlock Failed:", e));
    
    if (crowdAudioPlayer.paused) {
        crowdAudioPlayer.volume = 0.5;
        crowdAudioPlayer.play().catch(e => console.log("Crowd Autoplay Blocked:", e));
    }

    // Auto-test audio on initialization to confirm it's working
    setTimeout(() => {
        if (audioEnabled) {
            console.log("[AUDIO] Running startup audio test...");
            const testMsg = "नमस्ते! जीत क्रिकेट ज़ोन में आपका स्वागत है। ऑडियो सिस्टम अब सक्रिय है।";
            fetch('/api/match/test-audio', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${overlayToken}`
                },
                body: JSON.stringify({ 
                    text: testMsg,
                    voiceConfig: { name: 'hi-IN-Neural2-B', style: 'Energetic' }
                })
            });
        }
    }, 2000);
}

function getBallClass(ball) {
    let base = "ball ";
    if (ball === '0') return base + "dot";
    if (ball === '4') return base + "four";
    if (ball === '6') return base + "six";
    if (ball.includes('W')) return base + "wicket";
    if (ball === 'wd' || ball === 'nb') return base + "extra";
    return base;
}

socket.on('status_update', (msg) => {
    if (!msg.is_running) {
        if (commentaryPopup) commentaryPopup.classList.add("hidden");
        if (crowdAudioPlayer) crowdAudioPlayer.pause();
    } else {
        if (crowdAudioPlayer && crowdAudioPlayer.paused) {
            crowdAudioPlayer.volume = 0.5;
            crowdAudioPlayer.play().catch(e => console.log("Crowd Autoplay Blocked:", e));
        }
    }
});

// --- AUTO SCALING LOGIC ---
function handleResize() {
    const wrapper = document.getElementById('overlay-wrapper');
    if (!wrapper) return;
    
    const targetWidth = 1920;
    const targetHeight = 1080;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    
    const scaleX = windowWidth / targetWidth;
    const scaleY = windowHeight / targetHeight;
    const scale = Math.min(scaleX, scaleY);
    
    wrapper.style.transform = `scale(${scale})`;
}

window.addEventListener('resize', handleResize);
handleResize(); // Initial call

socket.on('live_update', (payload) => {
    const data = payload.data;
    console.log("[SOCKET] Live Update Received", { 
        hasAudio: !!payload.audio, 
        audioLen: payload.audio ? payload.audio.length : 0,
        comm: data.latestComm 
    });

    // --- TOP BAR STAGGERED UPDATE ---
    const topBarTL = gsap.timeline();
    
    const team1Name = data.batTeamName || "TEAM 1";
    const team2Name = data.oppTeamName || "TEAM 2";

    if (document.getElementById("team-name-top").textContent !== team1Name) {
        gsap.fromTo(".left-team", { x: -50, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "back.out" });
        document.getElementById("team-name-top").textContent = team1Name;
    }
    if (document.getElementById("opp-team-name").textContent !== team2Name) {
        gsap.fromTo(".right-team", { x: 50, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "back.out" });
        document.getElementById("opp-team-name").textContent = team2Name;
    }

    if (data.batTeamLogo) document.getElementById("team-logo-top").src = data.batTeamLogo;
    if (data.oppTeamLogo) document.getElementById("opp-team-logo").src = data.oppTeamLogo;

    // --- SMOOTH SCORE COUNT-UP & GLOW PULSE ---
    const scoreEl = document.getElementById("score");
    const newScore = data.score || "0/0";
    if (scoreEl.textContent !== newScore) {
        scoreEl.textContent = newScore;
        gsap.fromTo(scoreEl, 
            { scale: 0.8, filter: "drop-shadow(0 0 0px transparent)" }, 
            { scale: 1.1, filter: "drop-shadow(0 0 30px #fbbf24)", duration: 0.4, yoyo: true, repeat: 1, ease: "power2.out" }
        );
        // Pulse the whole center block
        gsap.fromTo(".score-center-block", 
            { boxShadow: "inset 0 0 0px transparent" }, 
            { boxShadow: "inset 0 0 40px rgba(251, 191, 36, 0.4)", duration: 0.5, yoyo: true, repeat: 1 }
        );
    }

    const oversEl = document.getElementById("overs");
    const newOvers = data.overs || "0.0";
    if (oversEl.textContent !== newOvers) {
        oversEl.textContent = newOvers;
        gsap.from(oversEl, { y: 10, opacity: 0, duration: 0.3 });
    }

    // --- SUB INFO ROW ---
    if (document.getElementById("ob-crr")) document.getElementById("ob-crr").textContent = data.crr || "0.00";
    if (document.getElementById("ob-rrr")) document.getElementById("ob-rrr").textContent = data.rrr || "0.00";
    if (document.getElementById("ob-status")) document.getElementById("ob-status").textContent = data.matchStatus || "LIVE MATCH";

    // --- PLAYER CARDS ---
    const getAvatar = (name, teamName = "") => {
        if (!name || name === "Waiting" || name === "-") return "https://ui-avatars.com/api/?name=?&background=0f172a&color=fbbf24&bold=true&size=128";
        
        // Use a more stylized fallback
        const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=fbbf24&bold=true&size=128&font-size=0.5`;
    };
    
    // Helper to validate and set image with fallback
    const setPlayerImg = (imgId, imgSrc, playerName) => {
        const img = document.getElementById(imgId);
        if (!img) return;
        
        const fallback = getAvatar(playerName);
        
        if (!imgSrc || imgSrc === "" || imgSrc.includes("placeholder")) {
            img.src = fallback;
        } else {
            img.src = imgSrc;
            img.onerror = () => { img.src = fallback; img.onerror = null; };
        }
    };
    
    // Batter 1
    const bat1Card = document.getElementById("card-bat1");
    const bat1NameEl = document.getElementById("bat1Name");
    const currentBat1Name = data.bat1Name || "BATTER 1";
    
    if (bat1NameEl.textContent !== currentBat1Name) {
        gsap.from("#card-bat1", { x: -50, opacity: 0, duration: 0.6, ease: "back.out(1.7)" });
    }
    bat1NameEl.textContent = currentBat1Name;
    document.getElementById("bat1Score").textContent = data.bat1Score || "0 (0)";
    setPlayerImg("bat1Img", data.bat1Img, currentBat1Name);
    if (document.getElementById("bat1Four")) document.getElementById("bat1Four").innerHTML = `4s: <b>${data.bat1Four || "0"}</b>`;
    if (document.getElementById("bat1Six")) document.getElementById("bat1Six").innerHTML = `6s: <b>${data.bat1Six || "0"}</b>`;
    if (document.getElementById("bat1SR")) {
        const scoreParts = (data.bat1Score || "0 (0)").match(/(\d+)\s*\((\d+)\)/);
        const runs = scoreParts ? parseInt(scoreParts[1]) : 0;
        const balls = scoreParts ? parseInt(scoreParts[2]) : 1;
        const sr = ((runs / (balls || 1)) * 100).toFixed(2);
        document.getElementById("bat1SR").innerHTML = `SR: <b>${isNaN(sr) ? "0.00" : sr}</b>`;
    }
    if (bat1Card) bat1Card.classList.toggle("active-striker", !!data.strike1);

    // Batter 2
    const bat2Card = document.getElementById("card-bat2");
    const bat2NameEl = document.getElementById("bat2Name");
    const currentBat2Name = data.bat2Name || "BATTER 2";
    
    if (bat2NameEl.textContent !== currentBat2Name) {
        gsap.from("#card-bat2", { x: -50, opacity: 0, duration: 0.6, ease: "back.out(1.7)", delay: 0.1 });
    }
    bat2NameEl.textContent = currentBat2Name;
    document.getElementById("bat2Score").textContent = data.bat2Score || "0 (0)";
    setPlayerImg("bat2Img", data.bat2Img, currentBat2Name);
    if (document.getElementById("bat2Four")) document.getElementById("bat2Four").innerHTML = `4s: <b>${data.bat2Four || "0"}</b>`;
    if (document.getElementById("bat2Six")) document.getElementById("bat2Six").innerHTML = `6s: <b>${data.bat2Six || "0"}</b>`;
    if (document.getElementById("bat2SR")) {
        const scoreParts = (data.bat2Score || "0 (0)").match(/(\d+)\s*\((\d+)\)/);
        const runs = scoreParts ? parseInt(scoreParts[1]) : 0;
        const balls = scoreParts ? parseInt(scoreParts[2]) : 1;
        const sr = ((runs / (balls || 1)) * 100).toFixed(2);
        document.getElementById("bat2SR").innerHTML = `SR: <b>${isNaN(sr) ? "0.00" : sr}</b>`;
    }
    if (bat2Card) bat2Card.classList.toggle("active-striker", !!data.strike2);

    // Bowler
    const currentBowlName = data.bowlName || "BOWLER";
    document.getElementById("bowlName").textContent = currentBowlName;
    document.getElementById("bowlFig").textContent = data.bowlFig || "0-0";
    if (document.getElementById("bowlOvers")) {
        const oversMatch = (data.bowlFig || "").match(/\((.*?)\)/);
        document.getElementById("bowlOvers").textContent = oversMatch ? oversMatch[1] : "0.0";
    }
    if (document.getElementById("bowlEcon")) document.getElementById("bowlEcon").innerHTML = `Econ: <b>${data.bowlEcon || "0.00"}</b>`;
    setPlayerImg("bowlImg", data.bowlImg, currentBowlName);

    // --- RECENT BALLS WITH STAGGER ---
    const recentContainer = document.getElementById("recentBalls");
    if (data.recentBalls && data.recentBalls.length > 0) {
        const oldBallsCount = recentContainer.children.length;
        if (oldBallsCount !== data.recentBalls.length) {
            recentContainer.innerHTML = "";
            data.recentBalls.forEach(ball => {
                const div = document.createElement("div");
                div.className = getBallClass(ball);
                div.textContent = ball;
                recentContainer.appendChild(div);
            });
            gsap.from(".ball", {
                scale: 0,
                opacity: 0,
                stagger: 0.05,
                duration: 0.4,
                ease: "back.out(2)"
            });
        }
    }

    // --- TICKER ---
    if (data.latestComm) {
        document.getElementById("ob-ticker-text").textContent = `LATEST: ${data.latestComm}`;
    }

    if (data.latestComm && (data.latestComm !== currentCommentaryText || payload.forceComm)) {
        currentCommentaryText = data.latestComm;
        commentaryText.innerText = data.latestComm;
        
        if (window.commHideTimeout) clearTimeout(window.commHideTimeout);
        commentaryPopup.classList.remove("hidden");
        
        if (payload.audio) {
            console.log("[SOCKET] Audio data present", payload.audio.substring(0, 50) + "...");
            if (audioEnabled) {
                console.log("[AUDIO] Playing commentary...");
                const excitement = payload.excitement || 0;
                
                const playAudio = () => {
                    const delay = window.commentaryDelay || 0;
                    setTimeout(() => {
                        currentAudioFile = payload.audio;
                        obsAudioPlayer.src = payload.audio;
                        
                        // Dynamic Crowd Volume based on excitement
                        const normalVol = crowdAudioPlayer.volume || 0.5;
                        const commentaryVol = 0.15;
                        const highExcitementVol = 0.8;
                        
                        if (payload.excitement > 50 && window.autoExcitementEnabled !== false) {
                            crowdAudioPlayer.volume = highExcitementVol;
                            gsap.to(crowdAudioPlayer, { volume: commentaryVol, duration: 2, delay: 1 });
                        } else {
                            crowdAudioPlayer.volume = commentaryVol;
                        }
                        
                        obsAudioPlayer.play().then(() => {
                            console.log("[AUDIO] Playback started");
                        }).catch(e => {
                            console.error("[AUDIO] Playback failed:", e);
                        });
                        
                        obsAudioPlayer.onended = () => { 
                            console.log("[AUDIO] Commentary finished");
                            gsap.to(crowdAudioPlayer, { volume: normalVol, duration: 1 });
                            window.commHideTimeout = setTimeout(() => commentaryPopup.classList.add("hidden"), 2000); 
                        };
                    }, delay);
                };

                if (!obsAudioPlayer.paused) {
                    obsAudioPlayer.pause();
                }
                playAudio();
            } else {
                console.warn("[AUDIO] Audio is NOT enabled! Please click START BROADCAST button.");
            }
        } else {
            // No audio, but check for excitement anyway
            const excitement = payload.excitement || 0;
            if (excitement > 50) {
                const normalVol = 0.5;
                const highExcitementVol = 0.9;
                crowdAudioPlayer.volume = highExcitementVol;
                gsap.to(crowdAudioPlayer, { volume: normalVol, duration: 4, delay: 2 });
            }
            window.commHideTimeout = setTimeout(() => commentaryPopup.classList.add("hidden"), 8000);
        }
    }

    // AI-Driven Overlay Events Overriding Legacy
    let triggered = false;
    if (payload.aiCommand) {
        if (payload.aiCommand.scene_switch && payload.aiCommand.scene_switch !== "") {
            // Check if scene_switch matches a known scene ID
            const sceneId = payload.aiCommand.scene_switch;
            if (document.getElementById(sceneId)) {
                triggerOverlayEvent(sceneId);
                triggered = true;
            } else if (payload.aiCommand.event) {
                triggerOverlayEvent(payload.aiCommand.event);
                triggered = true;
            }
        } else if (payload.aiCommand.event && payload.aiCommand.event !== 'none' && payload.aiCommand.event !== '') {
            triggerOverlayEvent(payload.aiCommand.event);
            triggered = true;
        }
    }
    
    // --- NEON PULSE ON BOUNDARY/WICKET ---
    if (data.recentBalls && data.recentBalls.length > 0) {
        const lastBall = data.recentBalls[data.recentBalls.length - 1];
        if (lastBall === '4' || lastBall === '6' || lastBall.includes('W')) {
            const glowColor = lastBall.includes('W') ? "rgba(239, 68, 68, 0.8)" : (lastBall === '6' ? "rgba(139, 92, 246, 0.8)" : "rgba(249, 115, 22, 0.8)");
            gsap.fromTo(overlayWrapper, 
                { boxShadow: "0 0 0px transparent" }, 
                { boxShadow: `inset 0 0 100px ${glowColor}`, duration: 0.5, yoyo: true, repeat: 5 }
            );
        }
    }
    
    if (!triggered) {
        // Fallback
        if (window.EventDetectionEngine && !window.eventEngine) {
            window.eventEngine = new EventDetectionEngine();
        }
        if (window.eventEngine) {
            window.eventEngine.processUpdate(data, triggerOverlayEvent);
        }
    }
});

let fieldHideTimeout = null;
const fieldOverlay = document.getElementById("liveFieldMap");
const obsFieldMap = document.getElementById("obsFieldMap");

socket.on('field_update', (fieldData) => {
    fieldOverlay.classList.remove("hidden");
    
    if (fieldHideTimeout) clearTimeout(fieldHideTimeout);
    
    fieldData.fielders.forEach(f => {
        let el = document.getElementById("obs_f_" + f.id);
        if (!el) {
            el = document.createElement("div");
            el.id = "obs_f_" + f.id;
            el.className = "obs-fielder";
            if (f.type === 'batter') { el.classList.add("obs-batter"); }
            
            el.setAttribute("data-label", f.label);
            obsFieldMap.appendChild(el);
            // Default center start
            el.style.left = "50%";
            el.style.top = "50%";
        }
        
        setTimeout(() => {
            el.style.left = f.x + "%";
            el.style.top = f.y + "%";
        }, 50);
    });

    fieldHideTimeout = setTimeout(() => {
        fieldOverlay.classList.add("hidden");
    }, 30000); // Increased from 12 seconds to 30 seconds
});

function triggerOverlayEvent(eventTypeOrId) {
    if(!eventTypeOrId) return;
    
    const bg = document.getElementById("sceneBackground");
    const container = document.getElementById("fullScreenScene");
    
    // Hide all scenes first
    document.querySelectorAll(".sub-scene").forEach(el => el.classList.add("hidden"));
    
    bg.style.opacity = "1";
    gsap.killTweensOf(bg);
    
    let activeScene = null;
    let eventType = eventTypeOrId;

    // If eventTypeOrId is a scene ID that exists
    if (document.getElementById(eventTypeOrId)) {
        activeScene = document.getElementById(eventTypeOrId);
        // Map ID back to event type if needed for specific logic
        if (eventTypeOrId === 'scene-wicket') eventType = 'wicket';
        else if (eventTypeOrId === 'scene-six') eventType = 'six';
        else if (eventTypeOrId === 'scene-four') eventType = 'four';
        else if (eventTypeOrId === 'scene-golden-duck') eventType = 'golden_duck';
        else if (eventTypeOrId === 'scene-noball') eventType = 'noball';
        else if (eventTypeOrId === 'scene-freehit') eventType = 'freehit';
        else if (eventTypeOrId === 'scene-lbw') eventType = 'lbw';
        else if (eventTypeOrId === 'scene-runout') eventType = 'runout';
    }
    
    if (eventType === 'wicket' || eventType === 'scene-wicket') {
        activeScene = document.getElementById("scene-wicket");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)" });
    } else if (eventType === 'golden_duck' || eventType === 'scene-golden-duck') {
        activeScene = document.getElementById("scene-golden-duck");
        activeScene.classList.remove("hidden");
        
        // Fetch current batsman name
        const pName = document.getElementById("bat1Name") ? document.getElementById("bat1Name").textContent : "BATSMAN";
        document.getElementById("gd-player-name").textContent = pName;
        
        // Deepen background
        gsap.to(bg, { opacity: 0.95, duration: 0.3 });
        
        // Typography entrance
        gsap.fromTo(".gd-title", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: "bounce.out" });
        gsap.fromTo(".gd-subtitle", { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, delay: 0.3 });
        gsap.fromTo(".gd-player", { scale: 2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, delay: 0.5, ease: "back.out(1.5)" });
        
        // Duck Walk animation
        const duck = document.getElementById("gd-duck-walk");
        gsap.fromTo(duck, { x: -300 }, { x: window.innerWidth + 300, duration: 4, ease: "none" });
        gsap.to(duck, { y: -30, rotation: 10, duration: 0.25, yoyo: true, repeat: 16 });
        
        // Glitch
        const glitch = document.getElementById("gd-glitch");
        setTimeout(() => glitch.classList.remove("hidden"), 2500);
        setTimeout(() => glitch.classList.add("hidden"), 3500);
        
        // Play Audio
        const duckAudio = document.getElementById("duckAudio");
        if (duckAudio && duckAudio.src && duckAudio.src !== window.location.href) {
            duckAudio.play().catch(e => console.log("Audio play prevented"));
        }
    } else if (eventType === 'six') {
        activeScene = document.getElementById("scene-six");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { y: 200, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "bounce.out" });
        createFireworkEffect();
    } else if (eventType === 'four') {
        activeScene = document.getElementById("scene-four");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { x: -200, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5 });
    } else if (eventType === 'fifty' || eventType === 'hundred') {
        activeScene = document.getElementById("scene-milestone");
        activeScene.classList.remove("hidden");
        document.getElementById("milestone-title").textContent = eventType === 'fifty' ? 'HALF CENTURY' : 'CENTURY';
        document.getElementById("milestone-player").textContent = document.getElementById("bat1Name").textContent;
        gsap.fromTo(activeScene, { scale: 0.5, rotation: -10, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: "elastic.out(1, 0.5)" });
    } else if (eventType === 'review_out' || eventType === 'review_notout' || eventType === 'review_pending') {
        activeScene = document.getElementById("scene-review");
        activeScene.classList.remove("hidden");
        const decisionEl = document.getElementById("review-decision");
        const statusEl = document.querySelector(".review-status");
        
        if (eventType === 'review_pending') {
            statusEl.classList.remove("hidden");
            decisionEl.classList.add("hidden");
        } else {
            statusEl.classList.add("hidden");
            decisionEl.classList.remove("hidden");
            decisionEl.textContent = eventType === 'review_out' ? 'OUT' : 'NOT OUT';
            decisionEl.className = "review-decision " + (eventType === 'review_out' ? "" : "not-out");
            gsap.fromTo(decisionEl, { scale: 5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "power4.out" });
        }
    } else if (eventType === 'noball') {
        activeScene = document.getElementById("scene-noball");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { scale: 2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: "power4.out" });
    } else if (eventType === 'freehit') {
        activeScene = document.getElementById("scene-freehit");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { y: 100, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.7)" });
    } else if (eventType === 'lbw') {
        activeScene = document.getElementById("scene-lbw");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "elastic.out(1, 0.3)" });
    } else if (eventType === 'runout') {
        activeScene = document.getElementById("scene-runout");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { x: 300, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "power2.out" });
    } else if (eventType === 'quiz' || eventType === 'scene-quiz') {
        activeScene = document.getElementById("scene-quiz");
        activeScene.classList.remove("hidden");
        gsap.fromTo(activeScene, { scale: 0.5, y: -50, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.6, ease: "back.out(1.5)" });
    } else {
        // Generic (No Ball, Free Hit, Dot)
        activeScene = document.getElementById("scene-generic");
        activeScene.classList.remove("hidden");
        document.getElementById("generic-text").textContent = eventType.toUpperCase().replace('_', ' ');
        gsap.fromTo(activeScene, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)" });
    }
    
    // Auto hide after duration
    if (window.sceneHideTimeout) clearTimeout(window.sceneHideTimeout);
    window.sceneHideTimeout = setTimeout(() => {
        gsap.to(bg, { opacity: 0, duration: 0.5 });
        if(activeScene) gsap.to(activeScene, { opacity: 0, duration: 0.5, onComplete: () => activeScene.classList.add("hidden") });
        // Restore review scene status
        if (eventType.startsWith('review')) {
            const statusEl = document.querySelector(".review-status");
            if (statusEl) statusEl.classList.remove("hidden");
        }
    }, eventType.startsWith('review') ? 8000 : (eventType.includes('quiz') ? 12000 : 4000));
}

function createFireworkEffect() {
    // Simple SVG-based firework/particle effect
    const container = document.getElementById("sceneBackground");
    container.innerHTML = "";
    for (let i = 0; i < 20; i++) {
        const particle = document.createElement("div");
        particle.style.position = "absolute";
        particle.style.width = "10px";
        particle.style.height = "10px";
        particle.style.background = i % 2 === 0 ? "var(--brand-orange)" : "var(--brand-purple)";
        particle.style.borderRadius = "50%";
        particle.style.left = "50%";
        particle.style.top = "50%";
        container.appendChild(particle);
        
        gsap.to(particle, {
            x: (Math.random() - 0.5) * 1000,
            y: (Math.random() - 0.5) * 1000,
            opacity: 0,
            duration: 1.5,
            ease: "power2.out",
            onComplete: () => particle.remove()
        });
    }
}

socket.on('match_event', (eventType) => {
    triggerOverlayEvent(eventType);
});

// We should also display the H2H stats occasionally
setInterval(() => {
    const card = document.getElementById("statsComparisonCard");
    const isHidden = card.classList.contains("hidden");
    if(isHidden && document.getElementById("bat1Name") && document.getElementById("bat1Name").textContent !== "Waiting" && document.getElementById("bat1Name").textContent !== "-") {
        // Sync values just before showing
        document.getElementById("vs-bat-name").textContent = document.getElementById("bat1Name").textContent;
        const bScore = document.getElementById("bat1Score").textContent; // "72 (48)"
        if(bScore.includes('(')) {
            let parts = bScore.split(' ');
            document.getElementById("vs-bat-runs").textContent = parts[0];
            document.getElementById("vs-bat-balls").textContent = parts[1].replace(/[()]/g, '');
        }
        
        document.getElementById("vs-bowl-name").textContent = document.getElementById("bowlName").textContent;
        const bFig = document.getElementById("bowlFig").textContent; // "1-28" optionally with overs
        if(bFig.includes('-')) {
            let parts = bFig.split(' ')[0].split('-'); // "1-28"
            document.getElementById("vs-bowl-wkts").textContent = parts[0];
            document.getElementById("vs-bowl-runs").textContent = parts[1];
        }
        if(document.getElementById("bowlEcon")) {
            document.getElementById("vs-bowl-eco").textContent = document.getElementById("bowlEcon").textContent;
        }
        
        card.classList.remove("hidden");
        gsap.fromTo(card, { x: -300, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: "power3.out" });
        setTimeout(() => {
            gsap.to(card, { x: -300, opacity: 0, duration: 0.5, onComplete: () => card.classList.add("hidden") });
        }, 10000);
    }
}, 30000); // Show every 30 seconds for 10 seconds

// TOP BAR LOGIC
socket.on('audio_settings_update', (settings) => {
    if (settings.vol !== undefined) {
        const vol = parseFloat(settings.vol) / 100;
        crowdAudioPlayer.volume = vol;
    }
    window.autoExcitementEnabled = !!settings.autoExcitement;
    window.commentaryDelay = parseInt(settings.delay) || 0;
});

socket.on('topbar_update', (data) => {
    if (!data) return;
    
    // Handle branding update specifically
    if (data.type === 'branding_update') {
        const brandingEl = document.querySelector(".channel-name");
        if (brandingEl && data.brandName) brandingEl.textContent = data.brandName;
        
        const watermarkEl = document.querySelector(".brand-title");
        if (watermarkEl && data.brandName) watermarkEl.textContent = data.brandName;
        
        // Handle position logic if needed
        return;
    }
    
    if (document.getElementById("ob-status")) document.getElementById("ob-status").textContent = (data.status || "LIVE").toUpperCase();
    if (document.getElementById("team-name-top")) document.getElementById("team-name-top").textContent = data.t1 || "T1";
    if (document.getElementById("opp-team-name")) document.getElementById("opp-team-name").textContent = data.t2 || "T2";
    
    const t1LogoEl = document.getElementById("team-logo-top");
    if(data.t1Logo && t1LogoEl) { t1LogoEl.src = data.t1Logo; t1LogoEl.style.display = "inline-block"; }
    
    const t2LogoEl = document.getElementById("opp-team-logo");
    if(data.t2Logo && t2LogoEl) { t2LogoEl.src = data.t2Logo; t2LogoEl.style.display = "inline-block"; }
});
