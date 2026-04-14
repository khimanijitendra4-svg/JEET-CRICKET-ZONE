const { generateAudioBase64 } = require('./engine.js');

async function test() {
    console.log("Testing Base64 Audio Pipeline...");
    try {
        console.time("Generate Base64");
        const url = await generateAudioBase64("ये एक शानदार छक्का है!", "hi-IN-MadhurNeural");
        console.timeEnd("Generate Base64");
        
        if (url && url.startsWith("data:audio/mpeg;base64,")) {
            console.log(`SUCCESS! Received base64 audio. Length: ${url.length}`);
            console.log(`Starts with: ${url.substring(0, 60)}...`);
        } else {
            console.log("FAILED to get valid base64 output.");
            console.log("Output was:", url);
        }
    } catch (e) {
        console.error("Error:", e);
    }
}

test();
