/**
 * MockDataService: Legal-safe mock data provider for development and fallback.
 */
class MockDataService {
    constructor() {
        this.baseScore = 142;
        this.baseWickets = 3;
        this.baseOvers = 14.2;
    }

    async getMatchData(matchId) {
        // Simulate minor updates for live effect
        this.baseOvers = parseFloat((this.baseOvers + 0.1).toFixed(1));
        if (this.baseOvers % 1 >= 0.6) this.baseOvers = Math.floor(this.baseOvers) + 1;
        
        return {
            score: `${this.baseScore}/${this.baseWickets}`,
            overs: this.baseOvers.toString(),
            latestComm: "A beautiful boundary through the covers! The crowd is going wild.",
            bat1Name: "V. Kohli",
            bat1Score: "72 (48)",
            bat2Name: "S. Yadav",
            bat2Score: "31 (14)",
            bowlName: "P. Cummins",
            bowlFig: "1-28 (3.2)",
            batTeamName: "INDIA",
            crr: "8.66",
            rrr: "10.50",
            recentBalls: ["0", "W", "1", "4", "0", "6"]
        };
    }

    async getMatchSetup(url) {
        return {
            t1: "India",
            t2: "Australia",
            t1Logo: "https://ui-avatars.com/api/?name=IND&background=0038a8&color=fff",
            t2Logo: "https://ui-avatars.com/api/?name=AUS&background=ffcd00&color=000",
            venue: "Melbourne Cricket Ground",
            series: "T20 World Cup",
            toss: "Australia won, elected to bowl",
            playing11: ["V. Kohli", "R. Sharma", "S. Yadav", "H. Pandya", "K. Rahul", "R. Jadeja", "R. Ashwin", "B. Kumar", "M. Shami", "J. Bumrah", "Y. Chahal"]
        };
    }
}

module.exports = new MockDataService();
