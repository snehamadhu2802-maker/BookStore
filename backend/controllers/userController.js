const crypto = require('crypto')
const bcrypt = require('bcrypt')
const { OAuth2Client } = require('google-auth-library')
const users = require('../models/userModel')
const {
    cleanupUploadedFiles,
    deleteLocalUpload,
    isValidEmail,
    sanitizeUser,
    signUserToken
} = require('../utils/helpers')

const getGoogleClient = () => {
    const clientId = process.env.GOOGLE_CLIENT_ID
    if (!clientId) return null
    return new OAuth2Client(clientId)
}

// Register new user
exports.registerController = async (req, res, next) => {
    try {
        const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : ''
        const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
        const password = typeof req.body?.password === 'string' ? req.body.password : ''

        if (!rawUsername || rawUsername.length < 3 || rawUsername.length > 30) {
            return res.status(400).json({ message: 'Username must be between 3 and 30 characters.' })
        }
        if (!isValidEmail(rawEmail)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' })
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' })
        }

        const existingUser = await users.findOne({ email: rawEmail })
        if (existingUser) {
            return res.status(409).json({ message: 'User already exists. Please login.' })
        }

        const encryptedPassword = await bcrypt.hash(password, 10)
        const newUser = await users.create({
            username: rawUsername,
            email: rawEmail,
            password: encryptedPassword,
            role: 'user',
            authProvider: 'local'
        })

        return res.status(201).json({
            message: 'Successfully registered! Please login.',
            user: sanitizeUser(newUser)
        })
    } catch (error) {
        return next(error)
    }
}

// Login user or admin
exports.loginController = async (req, res, next) => {
    try {
        const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
        const password = typeof req.body?.password === 'string' ? req.body.password : ''

        if (!isValidEmail(rawEmail) || !password) {
            return res.status(400).json({ message: 'Valid email and password are required.' })
        }

        const existingUser = await users.findOne({ email: rawEmail })
        if (!existingUser || !existingUser.password) {
            return res.status(401).json({ message: 'Invalid email or password.' })
        }

        const isPasswordMatch = await bcrypt.compare(password, existingUser.password)
        if (!isPasswordMatch) {
            return res.status(401).json({ message: 'Invalid email or password.' })
        }

        const token = signUserToken(existingUser)
        return res.status(200).json({
            user: sanitizeUser(existingUser),
            token
        })
    } catch (error) {
        return next(error)
    }
}

// Google OAuth login with server-side ID token verification
exports.googleLoginController = async (req, res, next) => {
    try {
        const client = getGoogleClient()
        if (!client) {
            return res.status(503).json({
                message: 'Google OAuth is not configured on the server (missing GOOGLE_CLIENT_ID).'
            })
        }

        const credential = typeof req.body?.credential === 'string' ? req.body.credential.trim() : ''
        if (!credential) {
            return res.status(400).json({ message: 'Google ID token credential is required.' })
        }

        let ticket
        try {
            ticket = await client.verifyIdToken({
                idToken: credential,
                audience: process.env.GOOGLE_CLIENT_ID
            })
        } catch {
            return res.status(401).json({ message: 'Invalid or expired Google token.' })
        }

        const payload = ticket.getPayload()
        if (!payload?.email || !payload.email_verified) {
            return res.status(401).json({ message: 'Google account email is missing or unverified.' })
        }

        const normalizedEmail = payload.email.trim().toLowerCase()
        let user = await users.findOne({ email: normalizedEmail })

        if (!user) {
            const generatedSecret = crypto.randomBytes(32).toString('hex')
            const encryptedPassword = await bcrypt.hash(generatedSecret, 10)
            const username =
                (payload.name && payload.name.trim()) ||
                (typeof req.body?.username === 'string' && req.body.username.trim()) ||
                normalizedEmail.split('@')[0]

            user = await users.create({
                username,
                email: normalizedEmail,
                password: encryptedPassword,
                picture: payload.picture || '',
                role: 'user',
                authProvider: 'google'
            })
        } else if (!user.picture && payload.picture) {
            user.picture = payload.picture
            await user.save()
        }

        const token = signUserToken(user)
        return res.status(200).json({
            user: sanitizeUser(user),
            token
        })
    } catch (error) {
        return next(error)
    }
}

// Get authenticated user's profile
exports.getUserProfileController = async (req, res, next) => {
    try {
        const user = await users.findById(req.user._id).select('-password')
        if (!user) {
            return res.status(404).json({ message: 'User profile not found.' })
        }
        return res.status(200).json({ user: sanitizeUser(user) })
    } catch (error) {
        return next(error)
    }
}

// Shared helper for updating user or admin profile
exports.updateAccountProfile = async (req, res, next, { allowBio = true } = {}) => {
    try {
        const existingUser = await users.findById(req.user._id)
        if (!existingUser) {
            cleanupUploadedFiles(req)
            return res.status(404).json({ message: 'User account not found.' })
        }

        const username =
            typeof req.body?.username === 'string'
                ? req.body.username.trim()
                : existingUser.username

        if (!username || username.length < 3 || username.length > 30) {
            cleanupUploadedFiles(req)
            return res.status(400).json({ message: 'Username must be between 3 and 30 characters.' })
        }

        const updates = { username }

        if (allowBio && req.body?.bio !== undefined) {
            const bio = typeof req.body.bio === 'string' ? req.body.bio.trim() : ''
            if (bio.length > 300) {
                cleanupUploadedFiles(req)
                return res.status(400).json({ message: 'Bio must be 300 characters or fewer.' })
            }
            updates.bio = bio
        }

        if (typeof req.body?.password === 'string' && req.body.password.length > 0) {
            if (req.body.password.length < 6) {
                cleanupUploadedFiles(req)
                return res.status(400).json({ message: 'New password must be at least 6 characters.' })
            }
            updates.password = await bcrypt.hash(req.body.password, 10)
        }

        if (req.file?.filename) {
            const oldPicture = existingUser.picture
            updates.picture = req.file.filename
            if (oldPicture && oldPicture !== req.file.filename) {
                deleteLocalUpload(oldPicture)
            }
        }

        const updatedUser = await users
            .findByIdAndUpdate(
                req.user._id,
                { $set: updates },
                { returnDocument: 'after', runValidators: true }
            )
            .select('-password')

        return res.status(200).json({
            message: 'Profile updated successfully.',
            user: sanitizeUser(updatedUser)
        })
    } catch (error) {
        cleanupUploadedFiles(req)
        return next(error)
    }
}

exports.updateUserProfileController = (req, res, next) => {
    return exports.updateAccountProfile(req, res, next, { allowBio: true })
}
