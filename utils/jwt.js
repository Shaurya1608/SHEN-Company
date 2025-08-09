// JWT Utilities for LUXE Authentication System
const jwt = require('jsonwebtoken');

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'luxe-super-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

// Generate JWT token
const generateToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
        issuer: 'luxe-admin',
        audience: 'luxe-admin-panel'
    });
};

// Generate refresh token
const generateRefreshToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: JWT_REFRESH_EXPIRES_IN,
        issuer: 'luxe-admin',
        audience: 'luxe-admin-panel'
    });
};

// Verify JWT token
const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET, {
            issuer: 'luxe-admin',
            audience: 'luxe-admin-panel'
        });
    } catch (error) {
        throw new Error('Invalid or expired token');
    }
};

// Decode token without verification (for expired token info)
const decodeToken = (token) => {
    try {
        return jwt.decode(token);
    } catch (error) {
        return null;
    }
};

// Check if token is expired
const isTokenExpired = (token) => {
    try {
        const decoded = jwt.decode(token);
        if (!decoded) return true;
        
        const currentTime = Math.floor(Date.now() / 1000);
        return decoded.exp < currentTime;
    } catch (error) {
        return true;
    }
};

// Generate token pair (access + refresh)
const generateTokenPair = (user) => {
    const payload = {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions || []
    };
    
    const accessToken = generateToken(payload);
    const refreshToken = generateRefreshToken({ id: user._id, email: user.email });
    
    return {
        accessToken,
        refreshToken,
        expiresIn: JWT_EXPIRES_IN,
        tokenType: 'Bearer'
    };
};

// Extract token from Authorization header
const extractTokenFromHeader = (authHeader) => {
    if (!authHeader) return null;
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return null;
    }
    
    return parts[1];
};

// Create secure cookie options
const getCookieOptions = (isProduction = false) => {
    return {
        httpOnly: true,
        secure: isProduction, // Only send over HTTPS in production
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
        path: '/'
    };
};

// Middleware to verify authentication
const authMiddleware = async (req, res, next) => {
    try {
        let token;
        
        // Check for token in Authorization header
        const authHeader = req.headers.authorization;
        if (authHeader) {
            token = extractTokenFromHeader(authHeader);
        }
        
        // Check for token in cookies
        if (!token && req.cookies && req.cookies.accessToken) {
            token = req.cookies.accessToken;
        }
        
        if (!token) {
            return res.status(401).json({
                status: 'error',
                message: 'Access denied. No token provided.'
            });
        }
        
        // Verify token
        const decoded = verifyToken(token);
        req.user = decoded;
        
        next();
    } catch (error) {
        return res.status(401).json({
            status: 'error',
            message: 'Invalid token'
        });
    }
};

// Middleware to check specific permissions
const requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status: 'error',
                message: 'Authentication required'
            });
        }
        
        // Admin role has all permissions
        if (req.user.role === 'admin') {
            return next();
        }
        
        // Check if user has specific permission
        if (!req.user.permissions || !req.user.permissions.includes(permission)) {
            return res.status(403).json({
                status: 'error',
                message: `Access denied. Required permission: ${permission}`
            });
        }
        
        next();
    };
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            status: 'error',
            message: 'Access denied. Admin privileges required.'
        });
    }
    next();
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader ? extractTokenFromHeader(authHeader) : req.cookies?.accessToken;
        
        if (token) {
            const decoded = verifyToken(token);
            req.user = decoded;
        }
        
        next();
    } catch (error) {
        // Continue without authentication
        next();
    }
};

module.exports = {
    generateToken,
    generateRefreshToken,
    verifyToken,
    decodeToken,
    isTokenExpired,
    generateTokenPair,
    extractTokenFromHeader,
    getCookieOptions,
    authMiddleware,
    requirePermission,
    requireAdmin,
    optionalAuth,
    JWT_SECRET,
    JWT_EXPIRES_IN
};

