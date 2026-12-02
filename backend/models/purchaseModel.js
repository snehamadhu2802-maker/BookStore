const mongoose = require('mongoose')

const purchaseSchema = new mongoose.Schema(
    {
        book: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "books",
            required: true
        },
        buyer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true
        },
        buyerEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        sellerEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0
        },
        currency: {
            type: String,
            default: "usd"
        },
        paymentProvider: {
            type: String,
            default: "stripe"
        },
        transactionId: {
            type: String,
            required: true,
            unique: true
        },
        paymentStatus: {
            type: String,
            enum: ["paid", "refunded"],
            default: "paid"
        },
        purchasedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
)

const purchases = mongoose.model('purchases', purchaseSchema)

module.exports = purchases
