const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

const MAX_BROWSER_LIFETIME = 30 * 60 * 1000;
const BROWSER_CHECK_INTERVAL = 5 * 60 * 1000;
const MAX_RETRIES = 2;

class ScraperService {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isScraping = false;
        this.browserCreatedAt = null;
        this.lastHealthCheck = Date.now();
        this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
        this.healthCheckInterval = null;
    }

    async init() {
        if (!this.browser) {
            console.log("[ScraperService] Launching new browser instance...");
            this.browser = await puppeteer.launch({
                headless: "new",
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu',
                    '--window-size=1920,1080',
                    '--disable-web-security',
                    '--disable-features=IsolateOrigins,site-per-process'
                ]
            });
            this.browserCreatedAt = Date.now();
            this.lastHealthCheck = Date.now();

            this.browser.on('disconnected', () => {
                console.log("[ScraperService] Browser disconnected");
                this.browser = null;
                this.page = null;
                this.browserCreatedAt = null;
            });

            this.startHealthCheck();
            await this.createNewPage();
        }
    }

    async createNewPage() {
        if (this.page) {
            try {
                await this.page.close();
            } catch (e) {
                console.warn("[ScraperService] Error closing old page:", e.message);
            }
        }

        this.page = await this.browser.newPage();
        await this.page.setUserAgent(this.userAgent);
        await this.page.setDefaultNavigationTimeout(60000);
        await this.page.setViewport({ width: 1920, height: 1080 });

        return this.page;
    }

    startHealthCheck() {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
        }

        this.healthCheckInterval = setInterval(async () => {
            if (!this.browser || !this.browserCreatedAt) return;

            const uptime = Date.now() - this.browserCreatedAt;
            console.log(`[ScraperService] Browser uptime: ${Math.round(uptime / 1000 / 60)} minutes`);

            if (uptime > MAX_BROWSER_LIFETIME) {
                console.log("[ScraperService] Browser exceeded max lifetime. Restarting...");
                await this.cleanup();
                await this.init();
            }
        }, BROWSER_CHECK_INTERVAL);
    }

    async cleanup() {
        console.log("[ScraperService] Cleaning up browser resources...");

        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
        }

        if (this.page) {
            try {
                await this.page.close();
            } catch (e) {
                console.warn("[ScraperService] Error closing page:", e.message);
            }
            this.page = null;
        }

        if (this.browser) {
            try {
                await this.browser.close();
            } catch (e) {
                console.warn("[ScraperService] Error closing browser:", e.message);
            }
            this.browser = null;
        }

        this.browserCreatedAt = null;
        this.isScraping = false;
    }

    async close() {
        await this.cleanup();
    }

    async getMatchData(url) {
        if (this.isScraping) {
            console.warn("[ScraperService] Already scraping, skipping...");
            return null;
        }

        this.isScraping = true;
        let retries = 0;

        try {
            await this.init();

            for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
                try {
                    await this.randomDelay();

                    const page = await this.createNewPage();
                    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });

                    const isCrex = url.includes('crex.live');
                    const mainSelector = isCrex ? '.score_val, .total-score' : '.cb-font-20, .score';

                    try {
                        await page.waitForSelector(mainSelector, { timeout: 8000 });
                    } catch (e) {
                        console.warn("[ScraperService] Data selector not found. Match may be over or delayed.");
                        return this.getFallbackData();
                    }

                    const data = await page.evaluate((isCrex) => {
                        const getText = (sel) => document.querySelector(sel)?.innerText?.trim() || "";

                        if (isCrex) {
                            const crrVal = getText('.crr_val') || getText('.crr') || "0.00";
                            const rrrVal = getText('.rrr_val') || getText('.rrr') || "0.00";
                            return {
                                score: getText('.score_val') || getText('.total-score') || "0/0",
                                overs: getText('.overs_val') || getText('.total-overs') || "0.0",
                                latestComm: getText('.commentary-text') || getText('.comm-item') || "Match in progress...",
                                bat1Name: getText('.batsman-1 .name') || "Batter 1",
                                bat1Score: getText('.batsman-1 .score') || "0 (0)",
                                bat2Name: getText('.batsman-2 .name') || "Batter 2",
                                bat2Score: getText('.batsman-2 .score') || "0 (0)",
                                bowlName: getText('.bowler .name') || "Bowler",
                                bowlFig: getText('.bowler .stats') || "0-0 (0.0)",
                                batTeamName: getText('.team-name') || "TEAM",
                                crr: crrVal, rrr: rrrVal,
                                recentBalls: Array.from(document.querySelectorAll('.recent-balls .ball')).map(b => b.innerText)
                            };
                        } else {
                            const stats = Array.from(document.querySelectorAll('.cb-font-12'));
                            let crrVal = "0.00", rrrVal = "0.00";
                            stats.forEach(s => {
                                if (s.innerText.includes('CRR:')) crrVal = s.innerText.replace('CRR:', '').trim();
                                if (s.innerText.includes('RRR:')) rrrVal = s.innerText.replace('RRR:', '').trim();
                            });
                            return {
                                score: getText('.cb-font-20') || getText('.score') || "0/0",
                                overs: getText('.cb-font-12') || getText('.overs') || "0.0",
                                latestComm: getText('.cb-com-rel') || getText('.commentary-item') || "Match in progress...",
                                bat1Name: getText('.batsman1-name') || getText('.cb-batsman-1 .cb-col-50') || "Batter 1",
                                bat1Score: getText('.batsman1-score') || getText('.cb-batsman-1 .cb-col-10') || "0 (0)",
                                bat2Name: getText('.batsman2-name') || getText('.cb-batsman-2 .cb-col-50') || "Batter 2",
                                bat2Score: getText('.batsman2-score') || getText('.cb-batsman-2 .cb-col-10') || "0 (0)",
                                bowlName: getText('.bowler-name') || getText('.cb-bowler-1 .cb-col-50') || "Bowler",
                                bowlFig: getText('.bowler-fig') || getText('.cb-bowler-1 .cb-col-10') || "0-0 (0.0)",
                                batTeamName: getText('.bat-team-name') || getText('.cb-hm-scg-bat-tm') || "TEAM",
                                crr: crrVal, rrr: rrrVal,
                                recentBalls: Array.from(document.querySelectorAll('.last-balls .ball')).map(b => b.innerText)
                            };
                        }
                    }, isCrex);

                    return data;

                } catch (err) {
                    console.warn(`[ScraperService] Attempt ${attempt + 1} failed:`, err.message);
                    if (attempt < MAX_RETRIES) {
                        await this.randomDelay(1000, 2000);
                    } else {
                        throw err;
                    }
                }
            }
        } catch (err) {
            console.error("[ScraperService] Scrape Error after retries:", err.message);
            return this.getFallbackData();
        } finally {
            this.isScraping = false;
        }
    }

    async getMatchSetup(url) {
        if (this.isScraping) return null;

        try {
            await this.init();
            const page = await this.createNewPage();
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });

            const isCrex = url.includes('crex.live');

            return await page.evaluate((isCrex) => {
                const getText = (sel) => document.querySelector(sel)?.innerText?.trim() || "";

                if (isCrex) {
                    return {
                        t1: getText('.team1-name') || "Team 1",
                        t2: getText('.team2-name') || "Team 2",
                        t1Logo: document.querySelector('.team1-logo img')?.src || "",
                        t2Logo: document.querySelector('.team2-logo img')?.src || "",
                        venue: getText('.venue-info') || "Stadium",
                        series: getText('.series-name') || "Tournament",
                        toss: getText('.toss-info') || "Toss Result",
                        playing11: Array.from(document.querySelectorAll('.player-card .name')).map(n => n.innerText)
                    };
                } else {
                    return {
                        t1: getText('.cb-hm-scg-bat-tm') || "Team 1",
                        t2: getText('.cb-hm-scg-bwl-tm') || "Team 2",
                        t1Logo: "",
                        t2Logo: "",
                        venue: getText('.cb-nav-subhdr .cb-font-12') || "Stadium",
                        series: getText('.cb-nav-hdr') || "Tournament",
                        toss: getText('.cb-font-16') || "Toss Result",
                        playing11: []
                    };
                }
            }, isCrex);
        } catch (err) {
            console.error("[ScraperService] Setup Error:", err.message);
            return null;
        }
    }

    randomDelay(min = 500, max = 1500) {
        const delay = Math.floor(Math.random() * (max - min + 1)) + min;
        return new Promise(resolve => setTimeout(resolve, delay));
    }

    getFallbackData() {
        return {
            score: "0/0",
            overs: "0.0",
            latestComm: "Scraper temporarily unavailable. Using fallback data.",
            bat1Name: "Batter 1",
            bat1Score: "0 (0)",
            bat2Name: "Batter 2",
            bat2Score: "0 (0)",
            bowlName: "Bowler",
            bowlFig: "0-0 (0.0)",
            batTeamName: "TEAM",
            crr: "0.00",
            rrr: "0.00",
            recentBalls: []
        };
    }
}

module.exports = new ScraperService();
