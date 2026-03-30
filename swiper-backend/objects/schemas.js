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
    expirationDate: Date,
    expired: Boolean, // expired flag
    status: String, // status text
    thumbnailUrl: String, // thumbnail URL
    mediaTitle: String, // title of the video
    uploadDate: Date, // the uplaod date
    mediaLength: Number, // the length of the file
    fileSize: Number, // the size of the file
    fileCodec: String,
    fileFormat: String, // the file format (ex. MP3, WAV, MP4) etc
    fileType: String, // file type (audio / video)
    fileName: String, // file name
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