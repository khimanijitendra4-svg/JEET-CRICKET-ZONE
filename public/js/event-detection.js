/**
 * Event Detection Engine
 * Parses commentary strings and recent balls data to auto-trigger broadcast animations.
 */

class EventDetectionEngine {
    constructor() {
        this.lastParsedComm = "";
        this.lastBallHash = ""; // To prevent duplicate recent ball triggers
    }

    /**
     * Parse the latest commentary text to find events
     * @param {string} commText - The latest commentary line
     */
    parseCommentary(commText) {
        if (!commText || commText === this.lastParsedComm) return null;
        this.lastParsedComm = commText;

        const text = commText.toLowerCase();

        // 1. Check for Wicket
        if (text.match(/\b(out|bowled|caught|lbw|stumped|run out)\b/i) && !text.includes('not out')) {
            // Golden Duck Check: If "0(1)" or "0 (1)" or "duck" is mentioned with "out"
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

        return null; // No event detected
    }

    /**
     * Parse the recent balls array to find events
     * @param {Array<string>} recentBalls 
     */
    parseRecentBalls(recentBalls) {
        if (!recentBalls || recentBalls.length === 0) return null;
        
        const latest = recentBalls[recentBalls.length - 1];
        
        const currentHash = recentBalls.join('');
        if (currentHash === this.lastBallHash) return false;
        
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
     * Process live data update
     */
    processUpdate(data, triggerCallback) {
        // First try to get high-fidelity event from commentary text
        let event = this.parseCommentary(data.latestComm);
        
        // If nothing definitive in commentary, fallback to recent balls
        if (!event) {
            const ballEvent = this.parseRecentBalls(data.recentBalls);
            if (ballEvent && ballEvent !== false) {
                event = ballEvent;
            }
        }

        // Auto trigger the event if found
        if (event) {
            triggerCallback(event);
        }
    }
}

// Make accessible to window
if (typeof window !== 'undefined') {
    window.EventDetectionEngine = EventDetectionEngine;
}
