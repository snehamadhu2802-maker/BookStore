const { describe, it, before, after } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
require('dotenv').config()

const { server, connectDB } = require('../index')
const users = require('../models/userModel')
const books = require('../models/bookModel')
const contacts = require('../models/contactModel')
const { deleteLocalUpload } = require('../utils/helpers')

let httpServer
let baseUrl

// Unique suffix per test run to isolate test documents
const runId = Date.now()
const testUserCreds = {
    username: `testuser_${runId}`,
    email: `testuser_${runId}@example.com`,
    password: 'Password123!'
}
const secondUserCreds = {
    username: `buyer_${runId}`,
    email: `buyer_${runId}@example.com`,
    password: 'Password123!'
}
const adminCreds = {
    username: `testadmin_${runId}`,
    email: `testadmin_${runId}@example.com`,
    password: 'AdminPassword123!'
}

let userToken = ''
let secondUserToken = ''
let adminToken = ''
let uploadedBookId = ''
let secondBookId = ''
const createdUserIds = []
const createdBookIds = []
const createdContactIds = []
const createdUploadFiles = []

// Minimal 1x1 PNG buffer for image upload tests
const TINY_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
)

const apiRequest = async (path, { method = 'GET', token = '', body = undefined, headers = {} } = {}) => {
    const finalHeaders = { ...headers }
    if (token) {
        finalHeaders.Authorization = `Bearer ${token}`
    }
    let finalBody = body
    if (body && !(body instanceof FormData) && typeof body === 'object') {
        finalHeaders['Content-Type'] = 'application/json'
        finalBody = JSON.stringify(body)
    }

    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: finalHeaders,
        body: finalBody
    })

    const text = await res.text()
    let data = text
    try {
        data = JSON.parse(text)
    } catch {
        // leave as plain text
    }
    return { status: res.status, data }
}

describe('BookStore Backend API Integration Tests', () => {
    before(async () => {
        await connectDB()
        httpServer = http.createServer(server)
        await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve))
        const { port } = httpServer.address()
        baseUrl = `http://127.0.0.1:${port}`

        // Create a dedicated test admin directly in MongoDB for admin route tests
        const hashedPassword = await bcrypt.hash(adminCreds.password, 10)
        const adminDoc = await users.create({
            username: adminCreds.username,
            email: adminCreds.email,
            password: hashedPassword,
            role: 'admin',
            authProvider: 'local'
        })
        createdUserIds.push(adminDoc._id)
    })

    after(async () => {
        // Clean up all test records and uploaded files
        if (createdBookIds.length > 0) {
            await books.deleteMany({ _id: { $in: createdBookIds } })
        }
        if (createdUserIds.length > 0) {
            await users.deleteMany({ _id: { $in: createdUserIds } })
        }
        if (createdContactIds.length > 0) {
            await contacts.deleteMany({ _id: { $in: createdContactIds } })
        }
        createdUploadFiles.forEach(deleteLocalUpload)

        if (httpServer) {
            await new Promise((resolve) => httpServer.close(resolve))
        }
        await mongoose.disconnect()
    })

    it('1. Registers a new user and prevents duplicate registration', async () => {
        const res1 = await apiRequest('/register', {
            method: 'POST',
            body: testUserCreds
        })
        assert.equal(res1.status, 201)
        assert.ok(res1.data.user?._id)
        assert.equal(res1.data.user.email, testUserCreds.email)
        assert.equal(res1.data.user.role, 'user')
        assert.equal(res1.data.user.password, undefined)
        createdUserIds.push(res1.data.user._id)

        // Register second user for cross-user authorization & purchase tests
        const resSecond = await apiRequest('/register', {
            method: 'POST',
            body: secondUserCreds
        })
        assert.equal(resSecond.status, 201)
        createdUserIds.push(resSecond.data.user._id)

        // Duplicate email should return 409
        const dup = await apiRequest('/register', {
            method: 'POST',
            body: testUserCreds
        })
        assert.equal(dup.status, 409)
    })

    it('2. Logs in with valid credentials (user & admin)', async () => {
        const res = await apiRequest('/login', {
            method: 'POST',
            body: { email: testUserCreds.email, password: testUserCreds.password }
        })
        assert.equal(res.status, 200)
        assert.ok(res.data.token)
        assert.equal(res.data.user.email, testUserCreds.email)
        assert.equal(res.data.user.password, undefined)
        userToken = res.data.token

        const res2 = await apiRequest('/login', {
            method: 'POST',
            body: { email: secondUserCreds.email, password: secondUserCreds.password }
        })
        assert.equal(res2.status, 200)
        secondUserToken = res2.data.token

        const adminLogin = await apiRequest('/login', {
            method: 'POST',
            body: { email: adminCreds.email, password: adminCreds.password }
        })
        assert.equal(adminLogin.status, 200)
        assert.equal(adminLogin.data.user.role, 'admin')
        adminToken = adminLogin.data.token
    })

    it('3. Rejects login with invalid credentials', async () => {
        const wrongPass = await apiRequest('/login', {
            method: 'POST',
            body: { email: testUserCreds.email, password: 'WrongPassword!' }
        })
        assert.equal(wrongPass.status, 401)

        const wrongEmail = await apiRequest('/login', {
            method: 'POST',
            body: { email: `missing_${runId}@example.com`, password: 'Password123!' }
        })
        assert.equal(wrongEmail.status, 401)
    })

    it('4. Retrieves authenticated user profile and blocks unauthenticated requests', async () => {
        const unauth = await apiRequest('/user/profile')
        assert.equal(unauth.status, 401)

        const res = await apiRequest('/user/profile', { token: userToken })
        assert.equal(res.status, 200)
        assert.equal(res.data.user.email, testUserCreds.email)
        assert.equal(res.data.user.password, undefined)
    })

    it('5. Updates user profile (username, bio, picture upload, optional password)', async () => {
        const formData = new FormData()
        formData.append('username', `updated_${runId}`)
        formData.append('bio', 'Avid science fiction reader')
        formData.append('password', 'NewPassword123!')
        formData.append('picture', new Blob([TINY_PNG], { type: 'image/png' }), 'avatar.png')

        const res = await apiRequest('/user/profile', {
            method: 'PUT',
            token: userToken,
            body: formData
        })
        assert.equal(res.status, 200)
        assert.equal(res.data.user.username, `updated_${runId}`)
        assert.equal(res.data.user.bio, 'Avid science fiction reader')
        assert.ok(res.data.user.picture)
        assert.equal(res.data.user.password, undefined)
        createdUploadFiles.push(res.data.user.picture)

        // Verify new password works on login
        const loginWithNew = await apiRequest('/login', {
            method: 'POST',
            body: { email: testUserCreds.email, password: 'NewPassword123!' }
        })
        assert.equal(loginWithNew.status, 200)
        userToken = loginWithNew.data.token
    })

    it('6. Rejects invalid non-image Multer upload cleanly', async () => {
        const formData = new FormData()
        formData.append('username', `updated_${runId}`)
        formData.append('picture', new Blob(['not an image'], { type: 'text/plain' }), 'bad.txt')

        const res = await apiRequest('/user/profile', {
            method: 'PUT',
            token: userToken,
            body: formData
        })
        assert.equal(res.status, 400)
    })

    it('7. Uploads books with pending status by default', async () => {
        const fd1 = new FormData()
        fd1.append('title', `Quantum Horizons ${runId}`)
        fd1.append('author', 'Dr. Ada Lovelace')
        fd1.append('noofpages', '320')
        fd1.append('price', '29.99')
        fd1.append('dprice', '19.99')
        fd1.append('abstract', 'A comprehensive introduction to quantum computing concepts.')
        fd1.append('publisher', 'Tech Press')
        fd1.append('isbn', `978-1-${runId}-1`)
        fd1.append('language', 'English')
        fd1.append('category', 'Science')
        fd1.append('uploadImg', new Blob([TINY_PNG], { type: 'image/png' }), 'cover1.png')

        const res1 = await apiRequest('/add-book', {
            method: 'POST',
            token: userToken,
            body: fd1
        })
        assert.equal(res1.status, 201)
        assert.equal(res1.data.book.status, 'pending')
        assert.equal(res1.data.book.userMail, testUserCreds.email)
        assert.equal(res1.data.book.uploadImg.length, 1)
        uploadedBookId = res1.data.book._id
        createdBookIds.push(uploadedBookId)
        createdUploadFiles.push(...res1.data.book.uploadImg)

        // Upload a second book to test deletion separately from approval
        const fd2 = new FormData()
        fd2.append('title', `Temp Draft Book ${runId}`)
        fd2.append('author', 'Test Author')
        fd2.append('imageUrl', 'https://example.com/cover.jpg')
        fd2.append('noofpages', '120')
        fd2.append('price', '15')
        fd2.append('dprice', '10')
        fd2.append('abstract', 'Temporary book to verify delete flow.')
        fd2.append('publisher', 'Draft House')
        fd2.append('isbn', `978-1-${runId}-2`)
        fd2.append('language', 'English')
        fd2.append('category', 'Fiction')

        const res2 = await apiRequest('/add-book', {
            method: 'POST',
            token: userToken,
            body: fd2
        })
        assert.equal(res2.status, 201)
        secondBookId = res2.data.book._id
        createdBookIds.push(secondBookId)
    })

    it('8. Pending books are hidden from public /all-books and visible in /user-books', async () => {
        const publicBefore = await apiRequest(`/all-books?search=${encodeURIComponent(String(runId))}`)
        assert.equal(publicBefore.status, 200)
        assert.equal(publicBefore.data.books.length, 0)

        const userBooks = await apiRequest('/user-books', { token: userToken })
        assert.equal(userBooks.status, 200)
        assert.equal(userBooks.data.books.length, 2)
    })

    it('9. Unauthorized user cannot access admin routes', async () => {
        const noToken = await apiRequest('/admin/dashboard')
        assert.equal(noToken.status, 401)

        const normalUserDash = await apiRequest('/admin/dashboard', { token: userToken })
        assert.equal(normalUserDash.status, 403)

        const normalUserBooks = await apiRequest('/admin/books', { token: userToken })
        assert.equal(normalUserBooks.status, 403)

        const normalUserUsers = await apiRequest('/admin/users', { token: userToken })
        assert.equal(normalUserUsers.status, 403)

        const normalUserStatus = await apiRequest(`/admin/books/${uploadedBookId}/status`, {
            method: 'PATCH',
            token: userToken,
            body: { status: 'approved' }
        })
        assert.equal(normalUserStatus.status, 403)
    })

    it('10. Admin approves/rejects books and retrieves dashboard stats and users', async () => {
        // Invalid status rejected
        const badStatus = await apiRequest(`/admin/books/${uploadedBookId}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'invalid-status' }
        })
        assert.equal(badStatus.status, 400)

        // Approve first book
        const approveRes = await apiRequest(`/admin/books/${uploadedBookId}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'approved' }
        })
        assert.equal(approveRes.status, 200)
        assert.equal(approveRes.data.book.status, 'approved')

        // Reject second book then verify it stays hidden from /all-books
        const rejectRes = await apiRequest(`/admin/books/${secondBookId}/status`, {
            method: 'PATCH',
            token: adminToken,
            body: { status: 'rejected' }
        })
        assert.equal(rejectRes.status, 200)
        assert.equal(rejectRes.data.book.status, 'rejected')

        // Admin books listing
        const adminBooksRes = await apiRequest(`/admin/books?search=${encodeURIComponent(String(runId))}`, {
            token: adminToken
        })
        assert.equal(adminBooksRes.status, 200)
        assert.equal(adminBooksRes.data.books.length, 2)

        // Admin dashboard statistics
        const dashRes = await apiRequest('/admin/dashboard', { token: adminToken })
        assert.equal(dashRes.status, 200)
        assert.equal(typeof dashRes.data.stats.totalUsers, 'number')
        assert.equal(typeof dashRes.data.stats.totalBooks, 'number')
        assert.ok(dashRes.data.stats.totalUsers >= 3)
        assert.ok(dashRes.data.stats.approvedBooks >= 1)

        // Admin users listing (must never include passwords)
        const usersRes = await apiRequest(`/admin/users?search=${encodeURIComponent(String(runId))}`, {
            token: adminToken
        })
        assert.equal(usersRes.status, 200)
        assert.ok(usersRes.data.users.length >= 3)
        usersRes.data.users.forEach((u) => {
            assert.equal(u.password, undefined)
        })
    })

    it('11. Retrieves approved books, home books, and book details (with ObjectId validation)', async () => {
        const homeRes = await apiRequest('/home-books')
        assert.equal(homeRes.status, 200)
        assert.ok(Array.isArray(homeRes.data.books))
        assert.ok(homeRes.data.books.length <= 4)

        const allRes = await apiRequest(
            `/all-books?search=${encodeURIComponent(`Quantum Horizons ${runId}`)}&category=Science`
        )
        assert.equal(allRes.status, 200)
        assert.equal(allRes.data.books.length, 1)
        assert.equal(allRes.data.books[0]._id, uploadedBookId)

        const detailRes = await apiRequest(`/books/${uploadedBookId}`)
        assert.equal(detailRes.status, 200)
        assert.equal(detailRes.data.book.title, `Quantum Horizons ${runId}`)

        const invalidIdRes = await apiRequest('/books/not-a-valid-id')
        assert.equal(invalidIdRes.status, 400)

        const missingIdRes = await apiRequest(`/books/${new mongoose.Types.ObjectId().toString()}`)
        assert.equal(missingIdRes.status, 404)
    })

    it('12. Enforces purchase rules and does not fake payment when gateway is unconfigured', async () => {
        // Owner cannot purchase own book
        const selfBuy = await apiRequest(`/books/${uploadedBookId}/purchase`, {
            method: 'POST',
            token: userToken
        })
        assert.equal(selfBuy.status, 400)

        // Second user attempting purchase without Stripe configured receives honest 503 (never faked)
        const buyRes = await apiRequest(`/books/${uploadedBookId}/purchase`, {
            method: 'POST',
            token: secondUserToken
        })
        if (!process.env.STRIPE_SECRET_KEY) {
            assert.equal(buyRes.status, 503)
            assert.equal(buyRes.data.code, 'PAYMENT_GATEWAY_NOT_CONFIGURED')
        }

        // Verify book was NOT falsely marked as sold
        const bookCheck = await apiRequest(`/books/${uploadedBookId}`)
        assert.equal(bookCheck.data.book.status, 'approved')

        // Purchase history returns empty list cleanly
        const historyRes = await apiRequest('/user-purchases', { token: secondUserToken })
        assert.equal(historyRes.status, 200)
        assert.deepEqual(historyRes.data.purchases, [])
    })

    it('13. Allows owner to delete own book and blocks unauthorized user deletion', async () => {
        // Second user cannot delete first user's book
        const unauthDel = await apiRequest(`/user-books/${secondBookId}`, {
            method: 'DELETE',
            token: secondUserToken
        })
        assert.equal(unauthDel.status, 403)

        // Owner deletes book
        const ownerDel = await apiRequest(`/user-books/${secondBookId}`, {
            method: 'DELETE',
            token: userToken
        })
        assert.equal(ownerDel.status, 200)
    })

    it('14. Submits contact form and validates inputs', async () => {
        const badContact = await apiRequest('/contact', {
            method: 'POST',
            body: { name: 'A', email: 'not-an-email', message: 'hi' }
        })
        assert.equal(badContact.status, 400)

        const goodContact = await apiRequest('/contact', {
            method: 'POST',
            body: {
                name: `Reader ${runId}`,
                email: `contact_${runId}@example.com`,
                message: 'Hello, I have a question about book listings.'
            }
        })
        assert.equal(goodContact.status, 201)
        assert.ok(goodContact.data.contact?._id)
        createdContactIds.push(goodContact.data.contact._id)
    })

    it('15. Admin can update admin profile and delete a book', async () => {
        const fd = new FormData()
        fd.append('username', `admin_updated_${runId}`)
        const adminProfileRes = await apiRequest('/admin/profile', {
            method: 'PUT',
            token: adminToken,
            body: fd
        })
        assert.equal(adminProfileRes.status, 200)
        assert.equal(adminProfileRes.data.user.username, `admin_updated_${runId}`)

        const adminDelBook = await apiRequest(`/admin/books/${uploadedBookId}`, {
            method: 'DELETE',
            token: adminToken
        })
        assert.equal(adminDelBook.status, 200)
    })

    it('16. Enforces Google OAuth token verification and blocks sold book repurchase', async () => {
        // Google login without valid config or token must not bypass verification
        const googleRes = await apiRequest('/google-login', {
            method: 'POST',
            body: { email: `fake_${runId}@example.com`, username: 'FakeGoogleUser' }
        })
        assert.ok(googleRes.status === 503 || googleRes.status === 400)

        // Create a temporary sold book directly to verify 409 conflict protection on already-sold books
        const soldBook = await books.create({
            title: `Sold Book ${runId}`,
            author: 'Author X',
            noofpages: 100,
            imageUrl: 'https://example.com/sold.jpg',
            price: 20,
            dprice: 15,
            abstract: 'Already sold book test record.',
            publisher: 'Test Pub',
            isbn: `978-9-${runId}`,
            language: 'English',
            category: 'Fiction',
            status: 'sold',
            userMail: testUserCreds.email,
            boughtBy: secondUserCreds.email
        })
        createdBookIds.push(soldBook._id)

        const repurchaseRes = await apiRequest(`/books/${soldBook._id}/purchase`, {
            method: 'POST',
            token: secondUserToken
        })
        assert.equal(repurchaseRes.status, 409)
    })
})
