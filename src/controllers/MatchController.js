const matchService = require('../services/MatchService');

/**
 * MatchController: Handles incoming HTTP requests for match data.
 */
class MatchController {
    constructor() {
        this.io = null;
    }

    setIo(io) {
        this.io = io;
    }

    async getLiveData(req, res) {
        const { matchId } = req.params;
        try {
            const data = await matchService.getLiveData(matchId);
            if (data) {
                return res.json(data);
            }
            res.status(404).json({ error: 'Match data not found' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    }

    async getSetup(req, res) {
        const { url } = req.body;
        if (!url) return res.status(400).json({ error: 'URL is required' });
        
        try {
            const data = await matchService.getSetupData(url);
            res.json(data);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    }

    async switchSource(req, res) {
        const { source } = req.body;
        const success = matchService.setSource(source);
        if (success) {
            return res.json({ status: 'success', activeSource: source });
        }
        res.status(400).json({ error: 'Invalid data source' });
    }

    async syncManual(req, res) {
        const manualData = req.body;
        // Transform to internal format
        const formattedData = {
            batTeamName: manualData.batTeamName || 'BAT',
            batTeamLogo: manualData.batTeamLogo || '',
            score: manualData.score,
            overs: manualData.overs,
            bat1Name: manualData.batsman?.name,
            bat1Score: `${manualData.batsman?.runs || 0} (${manualData.batsman?.balls || 0})`,
            bat2Name: manualData.bat2?.name,
            bat2Score: `${manualData.bat2?.runs || 0} (${manualData.bat2?.balls || 0})`,
            bowlName: manualData.bowler?.name,
            bowlFig: `${manualData.bowler?.wickets || 0}-${manualData.bowler?.runs || 0} (${manualData.bowler?.overs || '0.0'})`,
            recentBalls: manualData.lastBalls || [],
            crr: manualData.crr,
            rrr: manualData.rrr,
            ptnr: manualData.ptnr,
            proj: manualData.proj,
            target: manualData.target,
            matchStatus: manualData.matchStatus,
            powerplay: manualData.powerplay,
            strike1: manualData.strike1,
            strike2: manualData.strike2,
            latestComm: manualData.commentary
        };

        if (this.io) {
            this.io.emit('live_update', { data: formattedData, forceComm: true });
        }
        res.json({ status: 'synced_manual' });
    }

    async syncTopbar(req, res) {
        if (this.io) {
            this.io.emit('topbar_update', req.body);
        }
        res.json({ status: 'topbar_synced' });
    }

    async syncAudioSettings(req, res) {
        if (this.io) {
            this.io.emit('audio_settings_update', req.body);
        }
        res.json({ status: 'audio_settings_synced' });
    }

    async syncField(req, res) {
        if (this.io) {
            this.io.emit('field_update', req.body);
        }
        res.json({ status: 'field_synced' });
    }

    async updateSettings(req, res) {
        const { activeSource, rapidApiKey, geminiApiKey, googleTtsKey } = req.body;
        
        try {
            if (activeSource) matchService.setSource(activeSource);
            if (rapidApiKey) process.env.RAPIDAPI_KEY = rapidApiKey;
            if (geminiApiKey) process.env.GEMINI_API_KEY = geminiApiKey;
            if (googleTtsKey) process.env.GOOGLE_API_KEY = googleTtsKey;

            res.json({ 
                status: 'success', 
                message: 'Settings updated in memory. For permanent changes, update your .env file.',
                activeSource: matchService.activeSource
            });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    }

    async processXtts(req, res) {
        // Stub for XTTS voice cloning
        console.log("[XTTS] Received cloning request:", req.body);
        res.json({ status: 'success', message: 'Voice cloning simulation started.' });
    }

    async triggerEvent(req, res) {
        if (this.io) {
            this.io.emit('match_event', req.body.event);
        }
        res.json({ status: 'event_triggered' });
    }

    async testAudio(req, res) {
        const { text, voiceConfig } = req.body;
        // Logic moved from engine or server
        const { generateAudioBase64 } = require('../../engine');
        try {
            const audioBase64 = await generateAudioBase64(text, voiceConfig?.name, voiceConfig);
            if (this.io) {
                this.io.emit('live_update', { data: { latestComm: text }, audio: audioBase64, forceComm: true });
            }
            res.json({ status: 'tested', audioSent: !!audioBase64 });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    }

    async testAiCommentary(req, res) {
        const { voiceConfig } = req.body;
        const { processUpdate } = require('../../engine');
        // We need some mock data or current state to test AI
        const mockData = await matchService.getLiveData('live_match');
        try {
            if (this.io) {
                await processUpdate(mockData, this.io, voiceConfig);
            }
            res.json({ status: 'ai_triggered' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    }
}

module.exports = new MatchController();
