const express = require('express');
const router = express.Router();
const matchController = require('../controllers/MatchController');

// Inject IO into controller if needed
module.exports = (io) => {
    matchController.setIo(io);

    // Define routes for match data
    router.get('/:matchId/live', (req, res) => matchController.getLiveData(req, res));
    router.post('/setup', (req, res) => matchController.getSetup(req, res));
    router.post('/switch-source', (req, res) => matchController.switchSource(req, res));
    router.post('/settings', (req, res) => matchController.updateSettings(req, res));
    
    // Real-time Sync Routes
    router.post('/sync', (req, res) => matchController.syncManual(req, res));
    router.post('/topbar', (req, res) => matchController.syncTopbar(req, res));
    router.post('/audio-settings', (req, res) => matchController.syncAudioSettings(req, res));
    router.post('/field-sync', (req, res) => matchController.syncField(req, res));
    router.post('/event', (req, res) => matchController.triggerEvent(req, res));
    
    // Extra Features
    router.post('/process-xtts', (req, res) => matchController.processXtts(req, res));
    router.post('/test-audio', (req, res) => matchController.testAudio(req, res));
    router.post('/test-ai-commentary', (req, res) => matchController.testAiCommentary(req, res));

    return router;
};
