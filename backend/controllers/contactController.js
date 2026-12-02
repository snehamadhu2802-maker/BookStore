const contacts = require('../models/contactModel')
const { isValidEmail } = require('../utils/helpers')

// Submit contact inquiry
exports.submitContactController = async (req, res, next) => {
    try {
        const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
        const message = typeof req.body?.message === 'string' ? req.body.message.trim() : ''

        if (!name || name.length < 2 || name.length > 100) {
            return res.status(400).json({ message: 'Name must be between 2 and 100 characters.' })
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' })
        }
        if (!message || message.length < 10 || message.length > 2000) {
            return res.status(400).json({ message: 'Message must be between 10 and 2000 characters.' })
        }

        const savedContact = await contacts.create({ name, email, message })
        return res.status(201).json({
            message: 'Message sent successfully!',
            contact: savedContact
        })
    } catch (error) {
        return next(error)
    }
}
