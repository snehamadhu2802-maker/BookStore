const books = require('../models/bookModel')
const purchases = require('../models/purchaseModel')
const { isValidObjectId } = require('../utils/helpers')

const getStripeClient = () => {
    const secretKey = process.env.STRIPE_SECRET_KEY
    if (!secretKey) return null
    const Stripe = require('stripe')
    return new Stripe(secretKey)
}

/**
 * Initiates a real Stripe Checkout session for purchasing a book.
 * Never fakes a successful purchase when no payment gateway is configured.
 */
exports.purchaseBookController = async (req, res, next) => {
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
            return res.status(409).json({ message: 'This book has already been sold.' })
        }

        if (book.status !== 'approved') {
            return res.status(400).json({ message: 'This book is not approved for purchase.' })
        }

        const isSelfPurchase =
            (book.userId && book.userId.toString() === req.user._id.toString()) ||
            book.userMail === req.user.email
        if (isSelfPurchase) {
            return res.status(400).json({ message: 'You cannot purchase your own book.' })
        }

        const stripe = getStripeClient()
        if (!stripe) {
            return res.status(503).json({
                message:
                    'Payment gateway is not configured on the server. Configure STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and CLIENT_URL in .env to process real payments.',
                code: 'PAYMENT_GATEWAY_NOT_CONFIGURED'
            })
        }

        const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '')
        const payableAmount = Number(book.dprice ?? book.price)
        if (!Number.isFinite(payableAmount) || payableAmount <= 0) {
            return res.status(400).json({ message: 'Invalid book price for checkout.' })
        }

        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            payment_method_types: ['card'],
            customer_email: req.user.email,
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: book.title,
                            description: `By ${book.author}`
                        },
                        unit_amount: Math.round(payableAmount * 100)
                    },
                    quantity: 1
                }
            ],
            metadata: {
                bookId: book._id.toString(),
                buyerId: req.user._id.toString(),
                buyerEmail: req.user.email,
                sellerEmail: book.userMail
            },
            success_url: `${clientUrl}/profile/${req.user._id}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${clientUrl}/book/${book._id}?payment=cancelled`
        })

        return res.status(200).json({
            url: session.url,
            sessionId: session.id
        })
    } catch (error) {
        return next(error)
    }
}

/**
 * Stripe Webhook handler: records purchase and marks book sold ONLY after verified payment confirmation.
 */
exports.stripeWebhookController = async (req, res, next) => {
    try {
        const stripe = getStripeClient()
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
        if (!stripe || !webhookSecret) {
            return res.status(503).json({
                message: 'Stripe webhook is not configured on the server.'
            })
        }

        const signature = req.headers['stripe-signature']
        let event
        try {
            event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret)
        } catch (err) {
            return res.status(400).json({ message: `Webhook signature verification failed: ${err.message}` })
        }

        if (event.type === 'checkout.session.completed') {
            const session = event.data.object
            if (session.payment_status !== 'paid') {
                return res.status(200).json({ received: true })
            }

            const { bookId, buyerId, buyerEmail, sellerEmail } = session.metadata || {}
            const transactionId = session.payment_intent || session.id
            if (!bookId || !buyerId || !transactionId) {
                return res.status(400).json({ message: 'Missing purchase metadata in Stripe session.' })
            }

            const existingPurchase = await purchases.findOne({ transactionId })
            if (existingPurchase) {
                return res.status(200).json({ received: true })
            }

            const updatedBook = await books.findOneAndUpdate(
                {
                    _id: bookId,
                    status: 'approved',
                    $or: [{ boughtBy: '' }, { boughtBy: { $exists: false } }, { boughtBy: null }]
                },
                {
                    $set: {
                        status: 'sold',
                        boughtBy: buyerEmail,
                        boughtById: buyerId
                    }
                },
                { returnDocument: 'after' }
            )

            if (updatedBook) {
                await purchases.create({
                    book: updatedBook._id,
                    buyer: buyerId,
                    buyerEmail,
                    sellerEmail: sellerEmail || updatedBook.userMail,
                    amount: (session.amount_total || 0) / 100,
                    currency: session.currency || 'usd',
                    paymentProvider: 'stripe',
                    transactionId,
                    paymentStatus: 'paid',
                    purchasedAt: new Date()
                })
            }
        }

        return res.status(200).json({ received: true })
    } catch (error) {
        return next(error)
    }
}

// Get authenticated user's purchase history
exports.getUserPurchasesController = async (req, res, next) => {
    try {
        const userPurchases = await purchases
            .find({
                $or: [{ buyer: req.user._id }, { buyerEmail: req.user.email }]
            })
            .populate('book')
            .sort({ createdAt: -1 })

        return res.status(200).json({ purchases: userPurchases })
    } catch (error) {
        return next(error)
    }
}
