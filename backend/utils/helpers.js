const fs = require('fs')
const path = require('path')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads')

exports.isValidEmail = (email) => {
    return typeof email === 'string' && EMAIL_REGEX.test(email.trim())
}

exports.isValidObjectId = (id) => {
    return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)
}

exports.escapeRegex = (value) => {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

exports.sanitizeUser = (userDoc) => {
    if (!userDoc) return null
    const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc }
    delete obj.password
    delete obj.__v
    return obj
}

exports.signUserToken = (user) => {
    if (!process.env.JWTSECRET) {
        throw new Error('Server JWTSECRET environment variable is not configured.')
    }
    return jwt.sign(
        {
            userId: user._id.toString(),
            userMail: user.email,
            role: user.role
        },
        process.env.JWTSECRET,
        { expiresIn: '7d' }
    )
}

exports.deleteLocalUpload = (filename) => {
    if (!filename || typeof filename !== 'string') return
    if (
        filename.startsWith('http://') ||
        filename.startsWith('https://') ||
        filename.startsWith('data:')
    ) {
        return
    }
    const baseName = path.basename(filename)
    const fullPath = path.join(UPLOADS_DIR, baseName)
    if (fullPath.startsWith(UPLOADS_DIR) && fs.existsSync(fullPath)) {
        fs.unlink(fullPath, () => {})
    }
}

exports.cleanupUploadedFiles = (req) => {
    if (req.file?.filename) {
        exports.deleteLocalUpload(req.file.filename)
    }
    if (Array.isArray(req.files)) {
        req.files.forEach((file) => {
            if (file?.filename) {
                exports.deleteLocalUpload(file.filename)
            }
        })
    }
}
