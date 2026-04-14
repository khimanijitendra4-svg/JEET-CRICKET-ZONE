const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

/**
 * Authentication Middleware: Protects routes with a Bearer token.
 */
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader === `Bearer ${ADMIN_PASSWORD}`) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please login.' });
    }
};

module.exports = authMiddleware;
