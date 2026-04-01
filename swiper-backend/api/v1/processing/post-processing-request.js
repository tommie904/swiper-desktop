// Libraries
const express = require('express');
const bodyParser = require('body-parser');
const fs = require('node:fs');
const fs_promise = require('node:fs').promises;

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

// Environment variables
require('dotenv').config()
const BUCKET_NAME = process.env.BUCKET_NAME
const SIGNED_URL_EXPIRATION_SECONDS = process.env.SIGNED_URL_EXPIRATION_SECONDS

// AWS S3 Object
const s3Client = new S3Client({

});

// Define express
var app = express();
const router = express.Router();
router.post('/processing/process', async (req, res) => {
    // Begin processing and return a 200 if processing has started
    // Generate a token ID for later use
    // Update the MongoDB entry as the video is processed, so the status endpoint can fetch from it
    // After processing is done populate the downloadURL field
    // Delete all data after a set amount of time (probably like an hour)
    // Don't delete the MongoDB entry though, just mark it as completed

    try {
        var inputURL = req?.body?.inputURL
        var downloadOptions = req?.body?.downloadOptions
        // inputURL = 'https://www.youtube.com/watch?v=_ciOZ_9iu1k'
        const tokenId = generateUUID()

        // Receipt object
        const receipt = {
            tokenId: tokenId
        }

        // Return the receipt (with tokenID in it)
        formatResponse(res, StatusCodes.OK, receipt)

        // Options object
        var options = {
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
            disablePostProcessing: false
        }

        // Fetch and replace if avaliable
        if (downloadOptions != null || !isEmpty(downloadOptions))
            // Set to found settings
            options = downloadOptions

        // Check if options is avaliable
        if(!options)
            return formatResponse(res, StatusCodes.BAD_REQUEST, "There's no options provided.")

        // Fix settings before starting operation
        options.titleFormat = TitleFormatMapping[options.titleFormat];

        // Create a mongoDB entry and start processing job if successful
        const processingEntry = new StatusModel({ tokenId: tokenId, originalURL: inputURL, expired: false, downloadURL: null, status: ProcessingPhrases.QUEUED });
        processingEntry.save().then(async () => {
            await processingEntry.updateOne({ status: ProcessingPhrases.PROCESSING })
            try {
                await dlpDownload(tokenId, inputURL, null, options)
                    .then(async (downloadResponse) => {
                        if (downloadResponse.localPath) {
                            // Send the file to our S3 bucket
                            var s3Key = `${tokenId.toString()}/${downloadResponse.videoName}`
                            var putCommand = null
                            var getCommand = null
                            var presignedUrl = null
                            var fileContent = fs.createReadStream(downloadResponse.localPath)
                            var fileStats = fs.statSync(downloadResponse.localPath)
                            await s3Client.send(
                                putCommand = new PutObjectCommand({
                                    ContentLength: fileStats.size,
                                    Bucket: BUCKET_NAME,
                                    Key: s3Key,
                                    Body: fileContent,
                                }))
                                .catch(async (ex) => {
                                    // Expire the entry and put a failed status
                                    console.log(ex)
                                    await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true })
                                });

                            // Get object command
                            getCommand = new GetObjectCommand({
                                Bucket: BUCKET_NAME,
                                Key: s3Key
                            });

                            console.log('File uploaded successfully!')
                            await fs_promise.unlink(downloadResponse.localPath)

                            // [ PROCESSING COMPLETED ] Update with signed url and status 
                            let expDate = new Date();
                            expDate.setSeconds(expDate.getSeconds() + process.env.SIGNED_URL_EXPIRATION_SECONDS)
                            presignedUrl = await getSignedUrl(s3Client, getCommand, { expiresIn: SIGNED_URL_EXPIRATION_SECONDS });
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
                        } else {
                            // Expire the entry and put a failed status
                            await processingEntry.deleteOne()
                            // await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true })
                        }
                    })
                    .catch(async (ex) => {
                        /*console.error(ex)
                        await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true })
                        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, "There was an error with the processing request.")*/
                        throw new Error(ex)
                    })
            } catch (ex) {
                // console.error(ex)
                await processingEntry.updateOne({ status: ProcessingPhrases.FAILED, expired: true })
                formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, "There was an error with the processing request.")
            }
        });
    } catch (ex) {
        // Create a mongoDB entry and return the tokenID
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, "Couldn't process your video, please try again later.")
        // console.error(ex)
    }
});

// Define version
app.use('/v1', router);

module.exports = router;