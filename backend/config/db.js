const mongoose = require('mongoose')
require('node:dns/promises').setServers(['1.1.1.1', '8.8.8.8'])

const connectDB = async () => {
    const connectionString = process.env.DBCONNECTIONSTRING
    if (!connectionString) {
        throw new Error('DBCONNECTIONSTRING is not set in environment variables.')
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection
    }

    await mongoose.connect(connectionString)
    console.log('Database Connection Successful')
    return mongoose.connection
}

module.exports = connectDB
