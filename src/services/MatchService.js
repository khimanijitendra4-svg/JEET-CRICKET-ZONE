const config = require('../config/data-sources');
const mockService = require('./MockDataService');
const rapidApiService = require('./RapidApiService');
const scraperService = require('./ScraperService');

/**
 * MatchService: Central hub for all match data operations.
 * Implements a "Legal-Safe" priority system:
 * 1. RapidAPI (Official Data)
 * 2. Scraper (Ethical Scraping via Puppeteer Stealth)
 * 3. Mock (Development/Fallback)
 */
class MatchService {
    constructor() {
        this.activeSource = config.activeSource;
        this.cache = new Map();
        this.lastFetchTime = 0;
        this.minFetchInterval = config.fetchInterval || 2000;
    }

    getProvider() {
        switch (this.activeSource) {
            case 'rapidapi': return rapidApiService;
            case 'scraper': return scraperService;
            case 'mock': 
            default: return mockService;
        }
    }

    /**
     * Extract Match ID from various URL patterns
     */
    extractMatchId(url) {
        if (!url) return null;
        try {
            const parsed = new URL(url);
            // Example: https://www.cricbuzz.com/live-cricket-scores/87654/match-name
            // Example: https://crex.live/scoreboard/MATCH_ID/match-name
            const parts = parsed.pathname.split('/');
            return parts[2] || 'live_match';
        } catch (e) {
            return 'live_match';
        }
    }

    async getLiveData(matchUrl) {
        // Rate Limiting
        const now = Date.now();
        if (now - this.lastFetchTime < this.minFetchInterval) {
            return this.cache.get(matchUrl) || null;
        }

        const provider = this.getProvider();
        let data = await provider.getMatchData(matchUrl);

        // Fallback Strategy
        if (!data) {
            if (this.activeSource === 'rapidapi') {
                console.warn("[MatchService] RapidAPI failed, falling back to Scraper.");
                data = await scraperService.getMatchData(matchUrl);
            }
            
            if (!data && (this.activeSource === 'scraper' || this.activeSource === 'rapidapi')) {
                console.warn("[MatchService] Scraper failed, falling back to Mock.");
                data = await mockService.getMatchData(matchUrl);
            }
        }

        if (data) {
            this.cache.set(matchUrl, data);
            this.lastFetchTime = now;
        }

        return data;
    }

    async getSetupData(url) {
        const provider = this.getProvider();
        let data = await provider.getMatchSetup(url);

        // Fallback Strategy
        if (!data) {
            if (this.activeSource === 'rapidapi') {
                data = await scraperService.getMatchSetup(url);
            }
            if (!data) {
                data = await mockService.getMatchSetup(url);
            }
        }

        const matchId = this.extractMatchId(url);
        return { ...data, matchId };
    }

    setSource(source) {
        if (['mock', 'rapidapi', 'scraper'].includes(source)) {
            this.activeSource = source;
            console.log(`[MatchService] Data source switched to: ${source}`);
            return true;
        }
        return false;
    }
}

module.exports = new MatchService();
