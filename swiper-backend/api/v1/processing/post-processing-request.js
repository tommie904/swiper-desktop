// Libraries
const express = require('express');
const bodyParser = require('body-parser');
const fs = require('node:fs');
const fs_promise = require('node:fs').promises;
const { z } = require('zod');
const rateLimit = require('express-rate-limit');
const Bull = require('bull');

require('dotenv').config()
const BUCKET_NAME = process.env.BUCKET_NAME
const SIGNED_URL_EXPIRATION_SECONDS = process.env.SIGNED_URL_EXPIRATION_SECONDS

const mediaProcessingQueue = new Bull('mediaProcessingQueue', {
    redis: process.env.REDIS_URL || 'redis://localhost:6379'
})

// S3
const {
    S3Client,
    PutObjectCommand,
    CreateBucketCommand,
    DeleteObjectCommand,
    DeleteBucketCommand,
    paginateListObjectsV2,
    GetObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Define objects
const { StatusModel, StatsModel } = require('../../../objects/schemas');
const { formatResponse } = require('../../../utils/response');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { generateUUID } = require('../../../utils/random');
const { dlpDownload } = require('../../../utils/yt-dlp');
const { ProcessingPhrases } = require('../../../objects/status_definitions');
const { YTDLPTitleFormats, TitleFormatMapping } = require('../../../objects/dlp_definitions');
const { invalidateCachedStatus } = require('../../../utils/redis');

// Zod schema for request body
const processSchema = z.object({
    inputURL: z.string().url().refine(u => /^https?:\/\//i.test(u), { message: 'Only http/https URLs are allowed' }),
    downloadOptions: z.object({
        height: z.number().int().positive().optional(),
        preferredCodec: z.enum(['libx264', 'libx265', 'libvpx-vp8', 'libvpx-vp9']).optional(),
        videoExtension: z.enum(['mp4', 'webm', 'mpeg']).optional(),
        audioCodec: z.enum(['opus', 'flac', 'aac', 'vorbis']).optional(),
        audioExtension: z.enum(['mp3', 'm4a', 'webm', 'wav', 'ogg', 'flac']).optional(),
        titleFormat: z.enum(['normal', 'nerdy', 'pretty', 'shortened']).optional(),
        videoUnmuted: z.boolean().optional(),
        embedMetadata: z.boolean().optional(),
        audioOnly: z.boolean().optional(),
        disablePostProcessing: z.boolean().optional(),
        audioQuality: z.number().int().min(0).max(10).optional(),
    }).optional(),
});

// Rate limiter per ip
const processRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => formatResponse(res, 429, 'Too many requests, please slow down.'),
});

// Sqids 
const Sqids = require('sqids').default
const sqids = new Sqids({
    alphabet: 'FxnXM1kBN6cuhsAvjW3Co7l2RePyY8DwaU04Tzt9fHQrqSVKdpimLGIJOgb5ZE',
})

// AWS S3 Object
const s3Client = new S3Client({});

// Queue events
mediaProcessingQueue.process(async (job) => {
    const { tokenId, inputURL, options } = job.data
    const processingEntry = await StatusModel.findOne({ tokenId })
    if (!processingEntry) throw new Error(`No entry found for tokenId ${tokenId}`)

    await processingEntry.updateOne({ status: ProcessingPhrases.PROCESSING })

    const downloadResponse = await dlpDownload(tokenId, inputURL, null, options)

    if (!downloadResponse?.localPath) {
        await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true, expirationDate: new Date() })
        await invalidateCachedStatus(tokenId)
        return
    }

    const s3Key = `${tokenId}/${downloadResponse.videoName}`
    const fileContent = fs.createReadStream(downloadResponse.localPath)
    const fileStats = fs.statSync(downloadResponse.localPath)
    await s3Client.send(new PutObjectCommand({
        ContentLength: fileStats.size,
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: fileContent,
    }))

    await fs_promise.unlink(downloadResponse.localPath)

    const getCommand = new GetObjectCommand({ Bucket: BUCKET_NAME, Key: s3Key })
    const expDate = new Date()
    expDate.setSeconds(expDate.getSeconds() + Number(SIGNED_URL_EXPIRATION_SECONDS))
    const presignedUrl = await getSignedUrl(s3Client, getCommand, { expiresIn: Number(SIGNED_URL_EXPIRATION_SECONDS) })

    await processingEntry.updateOne({
        status: ProcessingPhrases.COMPLETED,
        downloadURL: presignedUrl,
        thumbnailUrl: '',
        mediaTitle: downloadResponse?.fileInfo?.mediaTitle,
        uploadDate: null,
        expirationDate: expDate,
        mediaLength: Number(downloadResponse?.fileInfo?.mediaLength || 0),
        fileSize: Number(downloadResponse?.fileInfo?.fileSize || 0),
        fileCodec: downloadResponse?.fileInfo?.fileCodec,
        fileType: downloadResponse?.fileInfo?.fileType,
        fileName: downloadResponse?.videoName,
        fileFormat: downloadResponse?.fileInfo?.fileFormat,
    })
    await invalidateCachedStatus(tokenId)

    try {
        const today = new Date().toISOString().slice(0, 10)
        const hour = String(new Date().getHours())
        const fileSize = Number(downloadResponse?.fileInfo?.fileSize || 0)
        let statsDoc = await StatsModel.findOne()
        if (!statsDoc) statsDoc = await StatsModel.create({})
        const newTotal = statsDoc.totalDownloads + 1
        const newBytes = statsDoc.totalBytesDownloaded + fileSize
        statsDoc.totalDownloads = newTotal
        statsDoc.totalBytesDownloaded = newBytes
        statsDoc.averageBytesPerDownload = newBytes / newTotal
        statsDoc.downloadsByDay = statsDoc.downloadsByDay || new Map()
        statsDoc.downloadsByDay.set(today, (statsDoc.downloadsByDay.get(today) || 0) + 1)
        statsDoc.downloadsByHour = statsDoc.downloadsByHour || new Map()
        statsDoc.downloadsByHour.set(hour, (statsDoc.downloadsByHour.get(hour) || 0) + 1)
        statsDoc.updatedAt = new Date()
        await statsDoc.save()
    } catch (statsErr) {
        console.error('Failed to update stats:', statsErr)
    }
})

mediaProcessingQueue.on('failed', async (job, err) => {
    console.error(`Job ${job.id} failed:`, err)
    const { tokenId } = job.data
    const processingEntry = await StatusModel.findOne({ tokenId })
    if (processingEntry) {
        await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true, expirationDate: new Date() })
        await invalidateCachedStatus(tokenId)
    }
})

// Define express
var app = express();
const router = express.Router();
router.post('/processing/process', processRateLimiter, async (req, res) => {
    // Begin processing and return a 200 if processing has started
    // Generate a token ID for later use
    // Update the MongoDB entry as the video is processed, so the status endpoint can fetch from it
    // After processing is done populate the downloadURL field
    // Delete all data after a set amount of time (probably like an hour)
    // Don't delete the MongoDB entry though, just mark it as completed

    let processingEntry = null;

    try {
        const parsed = processSchema.safeParse(req.body)
        if (!parsed.success) {
            return formatResponse(res, StatusCodes.BAD_REQUEST, parsed.error.flatten().fieldErrors)
        }

        const inputURL = parsed.data.inputURL
        const downloadOptions = parsed.data.downloadOptions
        const tokenId = sqids.encode([Date.now(), Math.floor(Math.random() * 1000000)])

        const options = {
            height: 1080,
            preferredCodec: 'libx264',
            videoUnmuted: true,
            embedMetadata: true,
            titleFormat: TitleFormatMapping['normal'],
            videoExtension: 'mp4',
            audioCodec: 'aac',
            audioExtension: 'm4a',
            audioOnly: false,
            audioQuality: 0,
            disablePostProcessing: false,
            ...(downloadOptions ?? {}),
        }
        options.titleFormat = TitleFormatMapping[options.titleFormat] ?? options.titleFormat

        processingEntry = new StatusModel({ tokenId, originalURL: inputURL, expired: false, downloadURL: null, status: ProcessingPhrases.QUEUED })
        await processingEntry.save()

        const queueTimeout = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Queue unavailable — Redis may be down')), 5000)
        )
        await Promise.race([mediaProcessingQueue.add({ tokenId, inputURL, options }), queueTimeout])

        formatResponse(res, StatusCodes.OK, { tokenId })
    } catch (ex) {
        console.error(ex)
        if (processingEntry) {
            await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true, expirationDate: new Date() })
            await invalidateCachedStatus(processingEntry.tokenId)
        }
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, 'Could not queue your request, please try again.')
    }
});

// Define version
app.use('/v1', router);

module.exports = router;