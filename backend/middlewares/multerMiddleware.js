const multer = require('multer')
const path = require('path')
const fs = require('fs')

const uploadDir = path.join(__dirname, '..', 'uploads')
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}

const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif'
])

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif'])

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDir)
    },
    filename: (req, file, callback) => {
        const ext = path.extname(file.originalname || '').toLowerCase()
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg'
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
        callback(null, `image-${uniqueSuffix}${safeExt}`)
    }
})

const fileFilter = (req, file, callback) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
        return callback(null, true)
    }
    const err = new Error('Only image files (JPG, JPEG, PNG, WEBP, GIF) are allowed.')
    err.statusCode = 400
    return callback(err, false)
}

const multerConfig = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB per file
    }
})

module.exports = multerConfig
