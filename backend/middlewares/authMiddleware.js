const jwt = require('jsonwebtoken')
const users = require('../models/userModel')

const extractBearerToken = (req) => {
    const authHeader = req.headers.authorization || req.headers.Authorization
    if (!authHeader || typeof authHeader !== 'string') return null
    const parts = authHeader.split(' ')
    if (parts.length !== 2 || parts[0] !== 'Bearer') return null
    return parts[1].trim() || null
}

const findAuthenticatedUser = async (decoded) => {
    if (decoded.userId) {
        const userById = await users.findById(decoded.userId).select('-password')
        if (userById) return userById
    }
    if (decoded.userMail) {
        return await users.findOne({ email: decoded.userMail.toLowerCase() }).select('-password')
    }
    return null
}

/**
 * Verifies the JWT Bearer token and attaches req.user and req.payload.
 */
exports.authMiddleware = async (req, res, next) => {
    try {
        const token = extractBearerToken(req)
        if (!token) {
            return res.status(401).json({ message: 'Authorization token is required.' })
        }

        if (!process.env.JWTSECRET) {
            return res.status(500).json({ message: 'Server JWT configuration is missing.' })
        }

        const decoded = jwt.verify(token, process.env.JWTSECRET)
        const user = await findAuthenticatedUser(decoded)
        if (!user) {
            return res.status(401).json({ message: 'Invalid token: user account not found.' })
        }

        req.user = user
        req.payload = {
            userId: user._id.toString(),
            userMail: user.email,
            role: user.role
        }
        return next()
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Session expired. Please login again.' })
        }
        return res.status(401).json({ message: 'Invalid or expired authorization token.' })
    }
}

/**
 * Populates req.user if a valid Bearer token is present, without blocking unauthenticated requests.
 */
exports.optionalAuthMiddleware = async (req, res, next) => {
    try {
        const token = extractBearerToken(req)
        if (!token || !process.env.JWTSECRET) {
            return next()
        }
        const decoded = jwt.verify(token, process.env.JWTSECRET)
        const user = await findAuthenticatedUser(decoded)
        if (user) {
            req.user = user
            req.payload = {
                userId: user._id.toString(),
                userMail: user.email,
                role: user.role
            }
        }
    } catch {
        // Ignore invalid optional tokens on public endpoints
    }
    return next()
}

/**
 * Restricts route access to users with the 'admin' role.
 */
exports.adminMiddleware = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required.' })
    }
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin privileges required.' })
    }
    return next()
}
