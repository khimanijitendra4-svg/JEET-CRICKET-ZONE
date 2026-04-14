/**
 * Server-side Event Detection Logic
 * Ported and enhanced from client-side event-detection.js
 */

class EventDetector {
    constructor() {
        this.lastParsedComm = "";
        this.lastBallHash = "";
    }

    /**
     * Parse the latest commentary text to find events
     * @param {string} commText - The latest commentary line
     */
    detectFromCommentary(commText) {
        if (!commText || commText === this.lastParsedComm) return null;
        this.lastParsedComm = commText;

        const text = commText.toLowerCase();

        // 1. Check for Wicket
        if (text.match(/\b(out|bowled|caught|lbw|stumped|run out)\b/i) && !text.includes('not out')) {
            if (text.match(/\b0\s*\(\s*1\s*\)/) || text.includes('golden duck')) return 'golden_duck';
            if (text.includes('lbw')) return 'lbw'; 
            if (text.includes('run out')) return 'runout';
            return 'wicket';
        }

        // 2. Check for Boundaries
        if (text.match(/\b(six|6 runs|maximum|over the ropes|into the stands)\b/i)) return 'six';
        if (text.match(/\b(four|4 runs|boundary|to the fence|classical drive)\b/i)) return 'four';

        // 3. Check for Extras & Specific Deliveries
        if (text.match(/\b(no ball|overstepped)\b/i)) return 'noball';
        if (text.match(/\b(free hit)\b/i)) return 'freehit';
        if (text.match(/\b(wide)\b/i)) return 'wide';

        // 4. Milestones
        if (text.match(/\b(fifty|half-century|50 runs|reaches 50|raises the bat)\b/i)) return 'fifty';
        if (text.match(/\b(century|hundred|100 runs|reaches 100|ton)\b/i)) return 'hundred';
        
        // 5. Review Suspense
        if (text.includes('review') || text.includes('drs') || text.includes('third umpire')) {
            if (text.includes('decision overturned') || text.includes('is out')) return 'review_out';
            if (text.includes('remains not out') || text.includes('original decision stays')) return 'review_notout';
            return 'review_pending';
        }

        return null;
    }

    /**
     * Parse the recent balls array to find events
     * @param {Array<string>} recentBalls 
     */
    detectFromRecentBalls(recentBalls) {
        if (!recentBalls || recentBalls.length === 0) return null;
        
        const latest = recentBalls[recentBalls.length - 1];
        const currentHash = recentBalls.join('');
        
        if (currentHash === this.lastBallHash) return null;
        this.lastBallHash = currentHash;

        if (latest === 'W') return 'wicket';
        if (latest === '6') return 'six';
        if (latest === '4') return 'four';
        if (latest === '0') return 'dot';
        if (latest.toLowerCase().includes('nb')) return 'noball';
        if (latest.toLowerCase().includes('wd')) return 'wide';
        
        return null;
    }

    /**
     * Calculate excitement level based on event
     */
    getExcitementLevel(event) {
        const levels = {
            'six': 100,
            'wicket': 80,
            'golden_duck': 95,
            'four': 60,
            'fifty': 70,
            'hundred': 90,
            'review_pending': 40,
            'review_out': 85,
            'review_notout': 30
        };
        return levels[event] || 0;
    }
}

module.exports = new EventDetector();
