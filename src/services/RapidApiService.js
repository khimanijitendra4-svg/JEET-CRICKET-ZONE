const axios = require('axios');

const RAPIDAPI_BASE_URL = 'https://cricket-live-score6.p.rapidapi.com';
const RAPIDAPI_HOST = 'cricket-live-score6.p.rapidapi.com';

function getRapidApiKey() {
    const key = process.env.RAPIDAPI_KEY;
    if (!key) {
        console.error('[RapidAPI] ERROR: RAPIDAPI_KEY is not configured in .env file');
        return null;
    }
    if (key.startsWith('your_') || key === '') {
        console.error('[RapidAPI] ERROR: RAPIDAPI_KEY appears to be a placeholder. Please update your .env file with a valid key.');
        return null;
    }
    return key;
}

function createClient() {
    const apiKey = getRapidApiKey();
    if (!apiKey) {
        return null;
    }

    console.log('[RapidAPI] Client initialized successfully');
    return axios.create({
        baseURL: RAPIDAPI_BASE_URL,
        headers: {
            'X-RapidAPI-Key': apiKey,
            'X-RapidAPI-Host': RAPIDAPI_HOST
        },
        timeout: 10000
    });
}

let client = null;

function getClient() {
    if (!client) {
        client = createClient();
    }
    return client;
}

const rapidApiService = {
    isConfigured() {
        const key = process.env.RAPIDAPI_KEY;
        return key && !key.startsWith('your_') && key !== '';
    },

    getMatchData(matchId) {
        const apiClient = getClient();
        if (!apiClient) {
            console.error('[RapidAPI] Cannot fetch match data: API key not configured');
            return Promise.resolve(null);
        }

        return apiClient.get(`/match/${matchId}/live`)
            .then(response => {
                const raw = response.data;
                return {
                    score: `${raw.runs || 0}/${raw.wickets || 0}`,
                    overs: raw.overs || "0.0",
                    latestComm: raw.last_commentary || "Live update from API...",
                    bat1Name: raw.striker?.name || "Batter 1",
                    bat1Score: `${raw.striker?.runs || 0} (${raw.striker?.balls || 0})`,
                    bat2Name: raw.non_striker?.name || "Batter 2",
                    bat2Score: `${raw.non_striker?.runs || 0} (${raw.non_striker?.balls || 0})`,
                    bowlName: raw.bowler?.name || "Bowler",
                    bowlFig: `${raw.bowler?.wickets || 0}-${raw.bowler?.runs || 0} (${raw.bowler?.overs || '0.0'})`,
                    batTeamName: raw.batting_team?.name || "TEAM",
                    crr: raw.crr || "0.00",
                    rrr: raw.rrr || "0.00",
                    recentBalls: raw.recent_balls || []
                };
            })
            .catch(e => {
                if (e.response) {
                    console.error(`[RapidAPI] HTTP Error ${e.response.status}:`, e.response.statusText);
                    if (e.response.status === 401) {
                        console.error('[RapidAPI] Authentication failed. Check your RAPIDAPI_KEY in .env');
                    } else if (e.response.status === 403) {
                        console.error('[RapidAPI] Access forbidden. Your subscription may have expired.');
                    }
                } else if (e.request) {
                    console.error('[RapidAPI] Network error: No response received');
                } else {
                    console.error('[RapidAPI] Error:', e.message);
                }
                return null;
            });
    },

    getMatchSetup(matchId) {
        const apiClient = getClient();
        if (!apiClient) {
            console.error('[RapidAPI] Cannot fetch setup data: API key not configured');
            return Promise.resolve(null);
        }

        return apiClient.get(`/match/${matchId}/info`)
            .then(response => {
                const raw = response.data;
                return {
                    t1: raw.team1?.name || "Team 1",
                    t2: raw.team2?.name || "Team 2",
                    t1Logo: raw.team1?.logo || "",
                    t2Logo: raw.team2?.logo || "",
                    venue: raw.venue || "International Stadium",
                    series: raw.series?.name || "Match Series",
                    toss: raw.toss_result || "Toss Pending",
                    playing11: raw.squad || []
                };
            })
            .catch(e => {
                if (e.response) {
                    console.error(`[RapidAPI] Setup HTTP Error ${e.response.status}:`, e.response.statusText);
                } else {
                    console.error('[RapidAPI] Setup Error:', e.message);
                }
                return null;
            });
    }
};

module.exports = rapidApiService;
