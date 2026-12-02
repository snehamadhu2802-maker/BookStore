const path = require('path')
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const connectDB = require('./config/db')
const routes = require('./routes/allRoutes')
const purchaseController = require('./controllers/purchaseController')
const { errorHandler, notFoundHandler } = require('./middlewares/errorMiddleware')

const server = express()

// Configure allowed CORS origins
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

server.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || configuredOrigins.includes(origin)) {
                return callback(null, true)
            }
            const err = new Error('Not allowed by CORS policy.')
            err.statusCode = 403
            return callback(err)
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true
    })
)

// Stripe webhook requires raw body prior to JSON body parsing
server.post(
    '/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    purchaseController.stripeWebhookController
)

// Parse JSON request bodies
server.use(express.json({ limit: '2mb' }))
server.use(express.urlencoded({ extended: true, limit: '2mb' }))

// Serve uploaded images statically
server.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Health / root routes
server.get('/', (req, res) => {
    res.status(200).send('<h1>Server Started and waiting for request!!!</h1>')
})

// Application API routes
server.use(routes)

// Centralized 404 & error handlers
server.use(notFoundHandler)
server.use(errorHandler)

const PORT = process.env.PORT || 3000

const startServer = async () => {
    try {
        await connectDB()
        server.listen(PORT, () => {
            console.log(`Server started on port ${PORT}`)
        })
    } catch (error) {
        console.error('Failed to start server:', error.message)
        process.exit(1)
    }
}

if (require.main === module) {
    startServer()
}

module.exports = { server, connectDB, startServer }
