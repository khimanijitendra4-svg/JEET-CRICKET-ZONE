require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const authMiddleware = require('./src/middleware/auth');
const matchRoutes = require('./src/routes/matchRoutes');
const { startTracking, stopTracking, isRunning } = require('./engine');
const { validateConfig } = require('./src/config/validator');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { 
    cors: { origin: '*' },
    pingTimeout: 30000,
    pingInterval: 10000 
});

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const configResult = validateConfig();
if (!configResult.isValid) {
    console.error('❌ Server cannot start due to configuration errors.');
    console.error('   Please fix the errors in your .env file.\n');
    process.exit(1);
}

if (configResult.warnings.length > 0 && process.env.NODE_ENV === 'production') {
    console.warn('⚠️ Production mode warnings - consider addressing the issues above.\n');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/audio', express.static(path.join(__dirname, 'audio')));

// Routes
app.use('/api/match', authMiddleware, matchRoutes(io));

// Legacy Login API (Keep for now or move to routes)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username && password && username === password) {
        res.json({ status: 'success', token: password });
    } else {
        res.status(401).json({ error: 'Invalid credentials.' });
    }
});

// Overlay Token API (public, no auth needed for overlay client)
app.get('/api/overlay/token', (req, res) => {
    const overlayKey = process.env.OVERLAY_API_KEY;
    if (overlayKey) {
        res.json({ token: overlayKey });
    } else {
        res.status(503).json({ error: 'Overlay key not configured' });
    }
});

// Control Routes
app.post('/api/start', authMiddleware, async (req, res) => {
    const { url, voiceConfig } = req.body;
    if (isRunning()) return res.json({ status: 'already_running' });
    if (!url) return res.status(400).json({ error: 'URL required' });
    
    startTracking(url, io, voiceConfig);
    res.json({ status: 'started', url });
});

app.post('/api/stop', authMiddleware, async (req, res) => {
    await stopTracking();
    io.emit('status_update', { is_running: false });
    res.json({ status: 'stopped' });
});

// Password Change Routes
app.post('/api/change-password', authMiddleware, (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const configManager = require('./src/config/configManager');

    if (currentPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: 'Current password is incorrect' });
    }

    if (!newPassword || newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }

    const result = configManager.changePassword(newPassword);
    if (result.success) {
        console.log('[Auth] Admin password changed successfully');
        res.json({ status: 'success', message: 'Password changed successfully. Restart server to apply.' });
    } else {
        res.status(500).json({ error: result.error });
    }
});

app.post('/api/change-overlay-key', authMiddleware, (req, res) => {
    const { currentPassword, newOverlayKey } = req.body;
    const configManager = require('./src/config/configManager');

    if (currentPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: 'Current password is incorrect' });
    }

    if (!newOverlayKey || newOverlayKey.length < 8) {
        return res.status(400).json({ error: 'New key must be at least 8 characters' });
    }

    const result = configManager.changeOverlayKey(newOverlayKey);
    if (result.success) {
        console.log('[Auth] Overlay API key changed successfully');
        res.json({ status: 'success', message: 'Overlay key changed successfully' });
    } else {
        res.status(500).json({ error: result.error });
    }
});

// Serve UI
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/overlay', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Health Check Endpoint (for Render deployment)
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// WebSocket Logic
io.on('connection', (socket) => {
    console.log('[WebSocket] Client connected:', socket.id);
    socket.emit('status_update', { is_running: isRunning() });
    
    socket.on('disconnect', () => {
        console.log('[WebSocket] Client disconnected:', socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(` JEET CRICKET ZONE UNIFIED SERVER `);
    console.log(`=========================================`);
    console.log(` Admin Dashboard : http://localhost:${PORT}/admin`);
    console.log(` OBS Overlay     : http://localhost:${PORT}/overlay`);
    console.log(` Listening on Port ${PORT}...`);
});
