// Mongoose library
const mongoose = require('mongoose')
const { Schema } = mongoose;

// Environment variables
require('dotenv').config()
const MONGO_CONNECTION = process.env.MONGO_CONNECTION_STRING

// Connect
const connection = mongoose.createConnection(MONGO_CONNECTION);

// Define schemas
const statusSchema = new Schema({
    tokenId: String, // tokenId for reference
    originalURL: String, // input URL
    downloadURL: String, // generated download URL
    expired: Boolean, // expired flag
    status: String, // status text
});

const statsSchema = new Schema({
    totalDownloads: { type: Number, default: 0 },
    totalBytesDownloaded: { type: Number, default: 0 },
    averageBytesPerDownload: { type: Number, default: 0 },
    downloadsByDay: { type: Map },
    downloadsByHour: { type: Map },
    updatedAt: { type: Date, default: Date.now },
});

// Define models
const StatusModel = connection.model('Status', statusSchema);
const StatsModel = connection.model('Stats', statsSchema);

module.exports = {StatusModel,StatsModel}