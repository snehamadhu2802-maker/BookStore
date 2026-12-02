const books = require('../models/bookModel')
const users = require('../models/userModel')
const { deleteLocalUpload, escapeRegex, isValidObjectId } = require('../utils/helpers')
const { updateAccountProfile } = require('./userController')

const ALLOWED_ADMIN_BOOK_STATUSES = new Set(['approved', 'rejected'])

// Get real dashboard statistics from MongoDB
exports.getAdminDashboardController = async (req, res, next) => {
    try {
        const [totalUsers, totalBooks, pendingBooks, approvedBooks, soldBooks] = await Promise.all([
            users.countDocuments(),
            books.countDocuments(),
            books.countDocuments({ status: 'pending' }),
            books.countDocuments({ status: 'approved' }),
            books.countDocuments({
                $or: [{ status: 'sold' }, { boughtBy: { $nin: [null, ''] } }]
            })
        ])

        return res.status(200).json({
            stats: {
                totalUsers,
                totalBooks,
                pendingBooks,
                approvedBooks,
                soldBooks
            }
        })
    } catch (error) {
        return next(error)
    }
}

// Get all books for admin management
exports.getAdminBooksController = async (req, res, next) => {
    try {
        const search = typeof req.query?.search === 'string' ? req.query.search.trim() : ''
        const filter = {}

        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i')
            filter.$or = [
                { title: pattern },
                { author: pattern },
                { category: pattern },
                { userMail: pattern }
            ]
        }

        const allBooks = await books.find(filter).sort({ createdAt: -1 })
        return res.status(200).json({ books: allBooks })
    } catch (error) {
        return next(error)
    }
}

// Get all users for admin management (without passwords)
exports.getAdminUsersController = async (req, res, next) => {
    try {
        const search = typeof req.query?.search === 'string' ? req.query.search.trim() : ''
        const filter = {}

        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i')
            filter.$or = [{ username: pattern }, { email: pattern }]
        }

        const allUsers = await users.find(filter).select('-password').sort({ createdAt: -1 })
        return res.status(200).json({ users: allUsers })
    } catch (error) {
        return next(error)
    }
}

// Approve or reject a book
exports.updateBookStatusController = async (req, res, next) => {
    try {
        const { id } = req.params
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid book ID.' })
        }

        const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : ''
        if (!ALLOWED_ADMIN_BOOK_STATUSES.has(nextStatus)) {
            return res.status(400).json({
                message: 'Invalid status. Allowed values are "approved" or "rejected".'
            })
        }

        const book = await books.findById(id)
        if (!book) {
            return res.status(404).json({ message: 'Book not found.' })
        }

        if (book.status === 'sold' || book.boughtBy) {
            return res.status(400).json({ message: 'Sold book status cannot be changed.' })
        }

        book.status = nextStatus
        const updatedBook = await book.save()

        return res.status(200).json({
            message: `Book marked as ${nextStatus}.`,
            book: updatedBook
        })
    } catch (error) {
        return next(error)
    }
}

// Delete a book (admin)
exports.deleteAdminBookController = async (req, res, next) => {
    try {
        const { id } = req.params
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid book ID.' })
        }

        const book = await books.findById(id)
        if (!book) {
            return res.status(404).json({ message: 'Book not found.' })
        }

        if (book.status === 'sold' || book.boughtBy) {
            return res.status(400).json({ message: 'Sold books cannot be deleted.' })
        }

        await books.findByIdAndDelete(id)
        if (Array.isArray(book.uploadImg)) {
            book.uploadImg.forEach(deleteLocalUpload)
        }

        return res.status(200).json({ message: 'Book deleted successfully.' })
    } catch (error) {
        return next(error)
    }
}

// Update admin profile
exports.updateAdminProfileController = (req, res, next) => {
    return updateAccountProfile(req, res, next, { allowBio: false })
}
