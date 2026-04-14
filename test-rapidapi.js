const axios = require('axios');

const API_KEY = 'fc58bbef64mshbcbb29ee34b69eep190090jsncb895f11fccd';
const API_HOST = 'cricket-live-score6.p.rapidapi.com';

async function testRapidApi() {
    console.log('Testing RapidAPI Key: fc58bbef64mshbcbb29ee34b69eep190090jsncb895f11fccd\n');

    const endpoints = [
        { name: 'Live Matches', url: 'https://cricket-live-score6.p.rapidapi.com/api/cricket/match/live' },
        { name: 'Match Info', url: 'https://cricket-live-score6.p.rapidapi.com/api/cricket/match/info/128' },
        { name: 'Series List', url: 'https://cricket-live-score6.p.rapidapi.com/api/cricket/series/recent' }
    ];

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing: ${endpoint.name}`);
            const response = await axios.get(endpoint.url, {
                headers: {
                    'X-RapidAPI-Key': API_KEY,
                    'X-RapidAPI-Host': API_HOST
                },
                timeout: 10000
            });
            console.log(`✅ SUCCESS: ${endpoint.name}`);
            console.log('Response:', JSON.stringify(response.data).substring(0, 500));
        } catch (error) {
            console.log(`❌ FAILED: ${endpoint.name}`);
            if (error.response) {
                console.log(`   Status: ${error.response.status}`);
                console.log(`   Message: ${JSON.stringify(error.response.data).substring(0, 200)}`);
            } else {
                console.log(`   Error: ${error.message}`);
            }
        }
        console.log('---');
    }
}

testRapidApi();
