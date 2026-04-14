const { MsEdgeTTS } = require('msedge-tts');
const fs = require('fs');
const path = require('path');

const AUDIO_DIR = path.join(__dirname, 'audio');
if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR);

async function test() {
    try {
        const dirId = `comm_test_${Date.now()}`;
        const dirPath = path.join(AUDIO_DIR, dirId);
        fs.mkdirSync(dirPath, { recursive: true });
        
        const tts = new MsEdgeTTS();
        await tts.setMetadata('hi-IN-MadhurNeural', 'audio-24khz-48kbitrate-mono-mp3');
        await tts.toFile(dirPath, "ये एक शानदार छक्का है!");
        const finalAudioPath = path.join(dirPath, 'audio.mp3');
        console.log("Checking for final audio path:", finalAudioPath);
        
        if (fs.existsSync(finalAudioPath)) {
            const buf = fs.readFileSync(finalAudioPath);
            console.log("SUCCESS! File Size:", buf.length);
            console.log("Base64 string starts with:", buf.toString('base64').substring(0, 50));
            fs.rmSync(dirPath, { recursive: true, force: true });
        } else {
            console.log("FAILED to find audio.mp3 inside directory!");
        }
    } catch (e) {
        console.error("Crash:", e);
    }
}
test();
