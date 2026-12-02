const mongoose = require('mongoose')

const userScheme = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        password: {
            type: String,
            required: true
        },
        picture: {
            type: String,
            default: ""
        },
        bio: {
            type: String,
            default: "",
            trim: true
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },
        authProvider: {
            type: String,
            enum: ["local", "google"],
            default: "local"
        }
    },
    { timestamps: true }
)

const users = mongoose.model('users', userScheme)

module.exports = users