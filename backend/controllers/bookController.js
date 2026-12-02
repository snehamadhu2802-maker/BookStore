const books = require('../models/bookModel')
const {
    cleanupUploadedFiles,
    deleteLocalUpload,
    escapeRegex,
    isValidObjectId
} = require('../utils/helpers')

const isValidHttpUrl = (value) => {
    if (!value) return false
    try {
        const parsed = new URL(value)
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    } catch {
        return false
    }
}

// Get latest 4 approved books for Home page
exports.getHomeBooksController = async (req, res, next) => {
    try {
        const homeBooks = await books
            .find({ status: 'approved' })
            .sort({ createdAt: -1 })
            .limit(4)

        return res.status(200).json({ books: homeBooks })
    } catch (error) {
        return next(error)
    }
}

// Get all approved books with optional search and category filtering
exports.getAllBooksController = async (req, res, next) => {
    try {
        const search = typeof req.query?.search === 'string' ? req.query.search.trim() : ''
        const category = typeof req.query?.category === 'string' ? req.query.category.trim() : ''

        const filter = { status: 'approved' }

        if (category && category.toLowerCase() !== 'all') {
            filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i')
        }

        if (search) {
            const pattern = new RegExp(escapeRegex(search), 'i')
            filter.$or = [
                { title: pattern },
                { author: pattern },
                { category: pattern },
                { isbn: pattern }
            ]
        }

        const allBooks = await books.find(filter).sort({ createdAt: -1 })
        return res.status(200).json({ books: allBooks })
    } catch (error) {
        return next(error)
    }
}

// Get single book details by ID
exports.getBookByIdController = async (req, res, next) => {
    try {
        const { id } = req.params
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid book ID.' })
        }

        const book = await books.findById(id)
        if (!book) {
            return res.status(404).json({ message: 'Book not found.' })
        }

        const isPubliclyVisible = book.status === 'approved' || book.status === 'sold'
        if (!isPubliclyVisible) {
            const isOwner =
                req.user &&
                ((book.userId && book.userId.toString() === req.user._id.toString()) ||
                    book.userMail === req.user.email)
            const isAdmin = req.user?.role === 'admin'

            if (!isOwner && !isAdmin) {
                return res.status(404).json({ message: 'Book not found.' })
            }
        }

        return res.status(200).json({ book })
    } catch (error) {
        return next(error)
    }
}

// Upload a new book (defaults to pending status)
exports.addBookController = async (req, res, next) => {
    try {
        const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
        const author = typeof req.body?.author === 'string' ? req.body.author.trim() : ''
        const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : ''
        const abstract = typeof req.body?.abstract === 'string' ? req.body.abstract.trim() : ''
        const publisher = typeof req.body?.publisher === 'string' ? req.body.publisher.trim() : ''
        const isbn = typeof req.body?.isbn === 'string' ? req.body.isbn.trim() : ''
        const language = typeof req.body?.language === 'string' ? req.body.language.trim() : ''
        const category = typeof req.body?.category === 'string' ? req.body.category.trim() : ''

        const noofpages = Number(req.body?.noofpages)
        const price = Number(req.body?.price)
        const dprice = Number(req.body?.dprice)
        const uploadedFilenames = Array.isArray(req.files)
            ? req.files.map((file) => file.filename)
            : []

        if (
            !title ||
            !author ||
            !abstract ||
            !publisher ||
            !isbn ||
            !language ||
            !category
        ) {
            cleanupUploadedFiles(req)
            return res.status(400).json({ message: 'All book text fields are required.' })
        }

        if (!Number.isFinite(noofpages) || noofpages < 1) {
            cleanupUploadedFiles(req)
            return res.status(400).json({ message: 'Enter a valid number of pages.' })
        }

        if (!Number.isFinite(price) || price <= 0) {
            cleanupUploadedFiles(req)
            return res.status(400).json({ message: 'Enter a valid original price.' })
        }

        if (
            req.body?.dprice === undefined ||
            req.body?.dprice === '' ||
            !Number.isFinite(dprice) ||
            dprice < 0 ||
            dprice > price
        ) {
            cleanupUploadedFiles(req)
            return res.status(400).json({
                message: 'Discount price must be a non-negative number not exceeding original price.'
            })
        }

        if (imageUrl && !isValidHttpUrl(imageUrl)) {
            cleanupUploadedFiles(req)
            return res.status(400).json({ message: 'Cover image URL must be a valid http/https URL.' })
        }

        if (!imageUrl && uploadedFilenames.length === 0) {
            cleanupUploadedFiles(req)
            return res.status(400).json({
                message: 'Provide a cover image URL or upload at least one book image.'
            })
        }

        const newBook = await books.create({
            title,
            author,
            imageUrl,
            noofpages,
            price,
            dprice,
            abstract,
            publisher,
            isbn,
            language,
            category,
            uploadImg: uploadedFilenames,
            status: 'pending',
            userMail: req.user.email,
            userId: req.user._id
        })

        return res.status(201).json({
            message: 'Book uploaded successfully and is pending admin approval.',
            book: newBook
        })
    } catch (error) {
        cleanupUploadedFiles(req)
        return next(error)
    }
}

// Get books uploaded by authenticated user
exports.getUserBooksController = async (req, res, next) => {
    try {
        const userBooks = await books
            .find({
                $or: [{ userId: req.user._id }, { userMail: req.user.email }]
            })
            .sort({ createdAt: -1 })

        return res.status(200).json({ books: userBooks })
    } catch (error) {
        return next(error)
    }
}

// Delete an authorized uploaded book (cannot delete sold books)
exports.deleteUserBookController = async (req, res, next) => {
    try {
        const { id } = req.params
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid book ID.' })
        }

        const book = await books.findById(id)
        if (!book) {
            return res.status(404).json({ message: 'Book not found.' })
        }

        const isOwner =
            (book.userId && book.userId.toString() === req.user._id.toString()) ||
            book.userMail === req.user.email
        if (!isOwner) {
            return res.status(403).json({ message: 'You are not authorized to delete this book.' })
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
