const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

exports.protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header (Format: "Bearer <token>")
            token = req.headers.authorization.split(' ')[1];

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from the token
            req.user = await User.findById(decoded.id).select('-password');

            return next();
        } catch (error) {
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const DEFAULT_ADMIN_EMAILS = [
    'alankritasthana12@gmail.com',
    'techmasterskanpur@gmail.com',
];

exports.adminOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Not authorized' });
    }
    const fromEnv = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
    const allow = [...DEFAULT_ADMIN_EMAILS.map((e) => e.toLowerCase()), ...fromEnv];
    const email = req.user.email?.toLowerCase().trim();
    if (req.user.role === 'admin' || (email && allow.includes(email))) {
        return next();
    }
    return res.status(403).json({ message: 'Admin access required' });
};