const express = require('express')
const userController = require('../controllers/userController')
const bookController = require('../controllers/bookController')
const purchaseController = require('../controllers/purchaseController')
const adminController = require('../controllers/adminController')
const contactController = require('../controllers/contactController')
const {
    authMiddleware,
    optionalAuthMiddleware,
    adminMiddleware
} = require('../middlewares/authMiddleware')
const multerConfig = require('../middlewares/multerMiddleware')

const router = new express.Router()

// ==================== AUTHENTICATION ====================
router.post('/register', userController.registerController)
router.post('/login', userController.loginController)
router.post('/google-login', userController.googleLoginController)

// ==================== USER PROFILE ====================
router.get('/user/profile', authMiddleware, userController.getUserProfileController)
router.put(
    '/user/profile',
    authMiddleware,
    multerConfig.single('picture'),
    userController.updateUserProfileController
)

// ==================== BOOKS (PUBLIC & USER) ====================
router.get('/home-books', bookController.getHomeBooksController)
router.get('/all-books', bookController.getAllBooksController)
router.get('/books/:id', optionalAuthMiddleware, bookController.getBookByIdController)
router.post(
    '/add-book',
    authMiddleware,
    multerConfig.array('uploadImg', 3),
    bookController.addBookController
)
router.get('/user-books', authMiddleware, bookController.getUserBooksController)
router.delete('/user-books/:id', authMiddleware, bookController.deleteUserBookController)

// ==================== PURCHASES ====================
router.post('/books/:id/purchase', authMiddleware, purchaseController.purchaseBookController)
router.get('/user-purchases', authMiddleware, purchaseController.getUserPurchasesController)

// ==================== CONTACT ====================
router.post('/contact', contactController.submitContactController)

// ==================== ADMIN ====================
router.get('/admin/dashboard', authMiddleware, adminMiddleware, adminController.getAdminDashboardController)
router.get('/admin/books', authMiddleware, adminMiddleware, adminController.getAdminBooksController)
router.patch(
    '/admin/books/:id/status',
    authMiddleware,
    adminMiddleware,
    adminController.updateBookStatusController
)
router.delete('/admin/books/:id', authMiddleware, adminMiddleware, adminController.deleteAdminBookController)
router.get('/admin/users', authMiddleware, adminMiddleware, adminController.getAdminUsersController)
router.put(
    '/admin/profile',
    authMiddleware,
    adminMiddleware,
    multerConfig.single('picture'),
    adminController.updateAdminProfileController
)

module.exports = router
