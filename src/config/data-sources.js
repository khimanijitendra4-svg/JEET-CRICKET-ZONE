/**
 * Data Source Configuration
 * Switch between 'mock', 'rapidapi', or others here.
 */
module.exports = {
    activeSource: process.env.DATA_SOURCE || 'scraper', // 'mock', 'rapidapi', or 'scraper'
    
    // Configuration for different providers
    providers: {
        rapidapi: {
            baseUrl: 'https://cricket-live-score6.p.rapidapi.com',
            apiKey: process.env.RAPIDAPI_KEY || '',
            apiHost: 'cricket-live-score6.p.rapidapi.com'
        },
        sportsdata: {
            baseUrl: 'https://api.sportsdata.io/v3/cricket',
            apiKey: process.env.SPORTSDATA_KEY || ''
        }
    },

    // Global settings
    fetchInterval: 2000, // 2 seconds
    cacheTTL: 5000 // 5 seconds memory cache
};
