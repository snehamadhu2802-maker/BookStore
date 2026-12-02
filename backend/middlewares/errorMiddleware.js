const multer = require('multer')

exports.notFoundHandler = (req, res) => {
    return res.status(404).json({ message: `Endpoint not found: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err)
    }

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'Uploaded file exceeds the 5MB size limit.' })
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({ message: 'Too many files or invalid upload field name.' })
        }
        return res.status(400).json({ message: `File upload error: ${err.message}` })
    }

    if (err.name === 'ValidationError') {
        const details = Object.values(err.errors).map((e) => e.message)
        return res.status(400).json({ message: details[0] || 'Validation failed.', errors: details })
    }

    if (err.name === 'CastError') {
        return res.status(400).json({ message: 'Invalid ID format.' })
    }

    if (err.code === 11000) {
        return res.status(409).json({ message: 'Duplicate record already exists.' })
    }

    const statusCode = err.statusCode || 500
    const message =
        statusCode >= 500 && process.env.NODE_ENV === 'production'
            ? 'Internal server error.'
            : err.message || 'Internal server error.'

    if (statusCode >= 500) {
        console.error('Unhandled Server Error:', err)
    }

    return res.status(statusCode).json({ message })
}
