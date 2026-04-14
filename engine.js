const { MsEdgeTTS } = require('msedge-tts');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const eventDetector = require('./event-detector');
const dataService = require('./src/services/MatchService');

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || "";

const matchTracker = {
    running: false,
    interval: null,
    currentUrl: null,
    consecutiveErrors: 0,
    maxConsecutiveErrors: 5,

    async start(url, io, voiceConfig) {
        if (this.running) {
            console.warn("[MatchTracker] Already running");
            return;
        }

        this.running = true;
        this.currentUrl = url;
        this.consecutiveErrors = 0;

        console.log(`[MatchTracker] Starting track for: ${url}`);

        try {
            const setup = await dataService.getSetupData(url);
            if (setup) {
                io.emit('setup_data', setup);
            } else {
                console.warn("[MatchTracker] No setup data received");
            }
        } catch (err) {
            console.error("[MatchTracker] Setup Error:", err.message);
            io.emit('error', { type: 'setup', message: err.message });
        }

        try {
            const initialData = await dataService.getLiveData(url);
            if (initialData) {
                await processUpdate(initialData, io, voiceConfig);
            }
        } catch (err) {
            console.error("[MatchTracker] Initial Data Error:", err.message);
            io.emit('error', { type: 'initial_data', message: err.message });
        }

        this.interval = setInterval(async () => {
            if (!this.running) return;

            try {
                const data = await dataService.getLiveData(this.currentUrl);
                if (data) {
                    this.consecutiveErrors = 0;
                    await processUpdate(data, io, voiceConfig);
                }
            } catch (err) {
                this.consecutiveErrors++;
                console.error(`[MatchTracker] Fetch Error (${this.consecutiveErrors}/${this.maxConsecutiveErrors}):`, err.message);

                io.emit('error', {
                    type: 'fetch',
                    message: err.message,
                    consecutiveErrors: this.consecutiveErrors
                });

                if (this.consecutiveErrors >= this.maxConsecutiveErrors) {
                    console.error("[MatchTracker] Too many consecutive errors. Stopping tracker.");
                    io.emit('error', {
                        type: 'critical',
                        message: 'Too many errors. Please check the data source.'
                    });
                    this.stop();
                }
            }
        }, 2000);
    },

    stop() {
        this.running = false;
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.currentUrl = null;
        this.consecutiveErrors = 0;
        console.log("[MatchTracker] Stopped.");
    },

    getStatus() {
        return {
            running: this.running,
            url: this.currentUrl,
            consecutiveErrors: this.consecutiveErrors
        };
    }
};

const AUDIO_DIR = path.join(__dirname, 'audio');
if (!fs.existsSync(AUDIO_DIR)) {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

function isRunning() {
    return matchTracker.running;
}

async function startTracking(url, io, voiceConfig) {
    try {
        await matchTracker.start(url, io, voiceConfig);
    } catch (e) {
        console.error("[ENGINE] Start Error:", e.message);
        io.emit('status_update', { is_running: false, error: e.message });
        io.emit('error', { type: 'start', message: e.message });
    }
}

async function stopTracking() {
    matchTracker.stop();
}

let lastRawComm = "";
let lastGeneratedComm = "";

function getSimilarity(str1, str2) {
    if (!str1 || !str2) return 0;
    const s1 = str1.toLowerCase().split(' ');
    const s2 = str2.toLowerCase().split(' ');
    const intersection = s1.filter(word => s2.includes(word));
    return (intersection.length * 2.0) / (s1.length + s2.length);
}

async function generateHindiCommentary(matchData, sourceComm, voiceStyle = "Energetic") {
    if (!process.env.GEMINI_API_KEY) {
        return sourceComm || "खेल चल रहा है!";
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const stylePrompts = {
            "Energetic": "You are a highly energetic Hindi cricket commentator like Aakash Chopra. Use metaphors, rhymes, and high excitement. 100% Hindi/Hinglish.",
            "Calm": "You are a calm and professional Hindi cricket analyst like Harsha Bhogle. Focus on technique and tactical insights. 100% Hindi.",
            "Excited": "You are an extremely excited fan/commentator. Scream with joy for boundaries and wickets! 100% Hindi."
        };

        const prompt = `${stylePrompts[voiceStyle] || stylePrompts["Energetic"]}
            Current Match Context:
            - Score: ${matchData.score} | Overs: ${matchData.overs} | Event: ${sourceComm}
            - Batsman: ${matchData.bat1Name} (${matchData.bat1Score}) | Bowler: ${matchData.bowlName}
            TASK: Generate a UNIQUE, fresh Hindi commentary sentence. Max 20 words. No English except cricket terms.`;

        const result = await model.generateContent(prompt);
        let generated = result.response.text().trim().replace(/[*_#]/g, '');

        if (getSimilarity(generated, sourceComm) > 0.5) {
            const retryResult = await model.generateContent(prompt + " (MAKE IT COMPLETELY DIFFERENT)");
            generated = retryResult.response.text().trim().replace(/[*_#]/g, '');
        }

        return generated;

    } catch (e) {
        console.error("[Engine] Gemini Error:", e.message);
        return sourceComm || "शानदार शॉट!";
    }
}

async function processUpdate(data, io, voiceConfig) {
    if (!matchTracker.running) return;

    if (!data || typeof data !== 'object') {
        console.warn("[Engine] processUpdate received invalid data");
        return;
    }

    try {
        const voiceName = (typeof voiceConfig === 'object' ? voiceConfig.name : voiceConfig) || 'hi-IN-MadhurNeural';
        const voiceStyle = (typeof voiceConfig === 'object' ? voiceConfig.style : "Energetic");
        let finalCommText = data.latestComm || "";
        let generatedAudioUrl = "";
        const isNewComm = data.latestComm && data.latestComm !== lastRawComm;

        const commEvent = eventDetector.detectFromCommentary(data.latestComm);
        const ballEvent = eventDetector.detectFromRecentBalls(data.recentBalls);
        const activeEvent = commEvent || ballEvent;

        if (activeEvent) {
            io.emit('match_event', activeEvent);
            data.excitement = eventDetector.getExcitementLevel(activeEvent);
        }

        if (isNewComm) {
            lastRawComm = data.latestComm;

            try {
                finalCommText = await generateHindiCommentary(data, data.latestComm, voiceStyle);
                lastGeneratedComm = finalCommText;
            } catch (commErr) {
                console.error("[Engine] Commentary Generation Error:", commErr.message);
                finalCommText = data.latestComm || "खेल चल रहा है!";
            }

            try {
                generatedAudioUrl = await generateAudioBase64(finalCommText, voiceName, voiceConfig);
            } catch (audioErr) {
                console.error("[Engine] Audio Generation Error:", audioErr.message);
                generatedAudioUrl = "";
            }
        }

        io.emit('live_update', {
            data: { ...data, latestComm: finalCommText },
            audio: generatedAudioUrl,
            forceComm: isNewComm,
            excitement: data.excitement || 0
        });

    } catch (err) {
        console.error("[Engine] processUpdate Error:", err.message);
        io.emit('error', { type: 'process', message: err.message });
    }
}

async function generateAudioBase64(text, voiceName, voiceConfig = {}) {
    if (!text) return "";

    const normalizedVoiceName = (typeof voiceName === 'object' ? voiceName.name : voiceName) || 'hi-IN-MadhurNeural';
    const googleKey = process.env.GOOGLE_API_KEY;

    if (googleKey) {
        try {
            let gVoiceName = normalizedVoiceName;
            if (normalizedVoiceName === "hi-IN-MadhurNeural") gVoiceName = "hi-IN-Neural2-B";
            if (normalizedVoiceName === "hi-IN-SwaraNeural") gVoiceName = "hi-IN-Neural2-A";
            if (normalizedVoiceName === "custom" && voiceConfig.customVoiceId) gVoiceName = voiceConfig.customVoiceId;

            const response = await axios.post(
                `https://texttospeech.googleapis.com/v1/text:synthesize?key=${googleKey}`,
                {
                    input: { text },
                    voice: { languageCode: 'hi-IN', name: gVoiceName },
                    audioConfig: {
                        audioEncoding: 'MP3',
                        pitch: parseFloat(voiceConfig.pitch) || 0,
                        speakingRate: 1 + (parseFloat(voiceConfig.speed) / 100) || 1.0
                    }
                },
                { timeout: 10000 }
            );

            if (response.data?.audioContent) {
                return `data:audio/mpeg;base64,${response.data.audioContent}`;
            }
        } catch (e) {
            console.error("[Engine] Google TTS Error:", e.message);
        }
    }

    try {
        const tts = new MsEdgeTTS();
        let edgeVoiceName = normalizedVoiceName;
        if (normalizedVoiceName.includes("Neural2")) {
            edgeVoiceName = normalizedVoiceName.includes("A") ? "hi-IN-SwaraNeural" : "hi-IN-MadhurNeural";
        }

        await tts.setMetadata(edgeVoiceName, 'audio-24khz-48kbitrate-mono-mp3');

        const dirId = `comm_${Date.now()}`;
        const dirPath = path.join(AUDIO_DIR, dirId);
        fs.mkdirSync(dirPath, { recursive: true });

        await tts.toFile(dirPath, text);
        await new Promise(r => setTimeout(r, 500));

        const files = fs.readdirSync(dirPath);
        const mp3File = files.find(f => f.endsWith('.mp3'));

        if (mp3File) {
            const buf = fs.readFileSync(path.join(dirPath, mp3File));
            fs.rmSync(dirPath, { recursive: true, force: true });
            return `data:audio/mpeg;base64,${buf.toString('base64')}`;
        }

        fs.rmSync(dirPath, { recursive: true, force: true });

    } catch (e) {
        console.error("[Engine] Edge TTS Error:", e.message);
    }

    return "";
}

module.exports = {
    startTracking,
    stopTracking,
    isRunning,
    generateAudioBase64,
    processUpdate,
    getTrackerStatus: () => matchTracker.getStatus()
};
