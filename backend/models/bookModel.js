const mongoose = require('mongoose')

const bookSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        author: {
            type: String,
            required: true,
            trim: true
        },
        noofpages: {
            type: Number,
            required: true,
            min: 1
        },
        imageUrl: {
            type: String,
            default: "",
            trim: true
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        dprice: {
            type: Number,
            required: true,
            min: 0
        },
        abstract: {
            type: String,
            required: true,
            trim: true
        },
        publisher: {
            type: String,
            required: true,
            trim: true
        },
        language: {
            type: String,
            required: true,
            trim: true
        },
        isbn: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        uploadImg: {
            type: [String],
            default: []
        },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected", "sold"],
            default: "pending"
        },
        userMail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users"
        },
        boughtBy: {
            type: String,
            default: ""
        },
        boughtById: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            default: null
        }
    },
    { timestamps: true }
)

const books = mongoose.model('books', bookSchema)

module.exports = books
