// Libraries
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { z } = require('zod');
const logger = require('../../../utils/logger');

const { formatResponse } = require('../../../utils/response');
const { StatusCodes } = require('http-status-codes');
const { dlpDownload, splitShellArgs, isDeniedFlag, cleanupScratch } = require('../../../utils/yt-dlp');
const { ProcessingPhrases, ProcessingCodes } = require('../../../objects/status_definitions');
const { TitleFormatMapping } = require('../../../objects/dlp_definitions');
const { insertStatus, updateStatus, recordDownloadStats } = require('../../../db/sqlite');
const { persistDownload, deleteStored } = require('../../../storage/local-storage');
const { mediaQueue: mediaProcessingQueue } = require('../../../queue/media-queue');

// these come from settings and are often empty. empty is fine, a set value has to match
const blankOr = (re, message) => z.string().refine((s) => s === '' || re.test(s), { message })

// reject extraArgs containing a denied yt-dlp flag (same list yt-dlp.js enforces)
const safeExtraArgs = (str) => splitShellArgs(str).every((t) => !isDeniedFlag(t))

// download dir has to be an existing absolute folder, like the settings picker returns
const isExistingDir = (dir) => {
    if (dir === '') return true
    if (!path.isAbsolute(dir) || dir.includes('\0')) return false
    try {
        return fs.statSync(dir).isDirectory()
    } catch {
        return false
    }
}

// Zod schema for request body
const processSchema = z.object({
    inputURL: z.string().url().refine(u => /^https?:\/\//i.test(u), { message: 'Only http/https URLs are allowed' }),
    downloadOptions: z.object({
        // 'auto' means "whatever yt-dlp already delivered", skipping ffmpeg for that dimension
        height: z.union([z.literal('auto'), z.number().int().positive().max(4320)]).optional(),
        preferredCodec: z.enum(['auto', 'libx264', 'libx265', 'libvpx', 'libvpx-vp9', 'libaom-av1']).optional(),
        videoExtension: z.enum(['auto', 'mp4', 'webm', 'mkv', 'mov', 'mpeg']).optional(),
        audioCodec: z.enum(['auto', 'opus', 'flac', 'aac', 'vorbis', 'mp3', 'alac', 'pcm_s16le']).optional(),
        audioExtension: z.enum(['auto', 'mp3', 'm4a', 'webm', 'wav', 'ogg', 'flac', 'aac', 'opus']).optional(),
        titleFormat: z.enum(['normal', 'nerdy', 'pretty', 'shortened']).optional(),
        videoUnmuted: z.boolean().optional(),
        embedMetadata: z.boolean().optional(),
        audioOnly: z.boolean().optional(),
        disablePostProcessing: z.boolean().optional(),
        fallbackOnProcessingFailure: z.boolean().optional(),
        creatorMode: z.boolean().optional(),
        privateMode: z.boolean().optional(),
        downloadDirectory: z.string().refine(isExistingDir, 'Download directory must be an existing folder').optional(),
        downloadSubtitles: z.boolean().optional(),
        autoDeleteDays: z.number().int().min(0).max(3650).optional(),
        subtitleLanguage: blankOr(/^[A-Za-z0-9][A-Za-z0-9.*_-]*(,[A-Za-z0-9][A-Za-z0-9.*_-]*)*$/, 'Invalid subtitle language').optional(),
        embedChapters: z.boolean().optional(),
        sponsorblockRemove: z.boolean().optional(),
        rateLimit: blankOr(/^\d+(\.\d+)?[KMG]?$/i, 'Rate limit must look like 2M or 500K').optional(),
        extraArgs: z.string().refine(safeExtraArgs, 'That argument list contains a flag that isn\'t allowed').optional(),
    }).optional(),
});

// Queue processing
mediaProcessingQueue.process(async (job) => {
    const { tokenId, inputURL, options } = job.data
    const signal = job.controller.signal

    updateStatus(tokenId, { status: ProcessingPhrases.PROCESSING, statusCode: ProcessingCodes.PROCESSING })

    // dlpDownload pushes status/progress patches as it runs and throws on failure (see onFailed below)
    const downloadResponse = await dlpDownload(tokenId, inputURL, null, options, (patch) => updateStatus(tokenId, patch), signal)

    // dlpDownload only returns falsy if tokenId/options are missing, which can't happen here. kept as a guard
    if (!downloadResponse?.localPath) {
        updateStatus(tokenId, { status: ProcessingPhrases.FAILED, statusCode: ProcessingCodes.FAILED, expired: true, expirationDate: new Date() })
        return
    }

    const persistedPath = await persistDownload(tokenId, downloadResponse.localPath, downloadResponse.videoName, options.downloadDirectory, downloadResponse.sidecarPaths)
    await cleanupScratch(tokenId)

    // deleted while it was finishing up
    if (signal.aborted) {
        await deleteStored([persistedPath])
        return
    }

    // kept forever unless auto delete is on
    let expDate = null
    if (options.autoDeleteDays > 0) {
        expDate = new Date()
        expDate.setDate(expDate.getDate() + options.autoDeleteDays)
    }

    const status = downloadResponse?.fallback
        ? `Warning: couldn't convert to your requested format, kept the original instead (${downloadResponse.fallbackReason}).`
        : ProcessingPhrases.COMPLETED

    updateStatus(tokenId, {
        status,
        statusCode: ProcessingCodes.COMPLETED,
        fallback: !!downloadResponse?.fallback,
        downloadURL: `/api/v1/processing/file/${tokenId}`,
        thumbnailUrl: '',
        mediaTitle: options.privateMode ? null : downloadResponse?.fileInfo?.mediaTitle,
        expirationDate: expDate,
        mediaLength: Number(downloadResponse?.fileInfo?.mediaLength || 0),
        fileSize: Number(downloadResponse?.fileInfo?.fileSize || 0),
        fileCodec: downloadResponse?.fileInfo?.fileCodec,
        fileType: downloadResponse?.fileInfo?.fileType,
        fileName: options.privateMode ? null : downloadResponse?.videoName,
        fileFormat: downloadResponse?.fileInfo?.fileFormat,
        localFilePath: persistedPath,
    })

    if (!options.privateMode) {
        try {
            recordDownloadStats(downloadResponse?.fileInfo?.fileSize)
        } catch (statsErr) {
            logger.error(statsErr, 'failed to update stats')
        }
    }
})

mediaProcessingQueue.onFailed((job, err) => {
    const { tokenId, options } = job.data
    if (err?.name === 'CancelledError') {
        updateStatus(tokenId, { status: ProcessingPhrases.CANCELLED, statusCode: ProcessingCodes.CANCELLED, expired: true, expirationDate: new Date() })
        return
    }
    // the message can hold stderr with the url or title
    logger.error(options.privateMode ? { name: err?.name } : err, `job ${tokenId} failed`)
    const status = err?.message ? `${ProcessingPhrases.FAILED} (${err.message})` : ProcessingPhrases.FAILED
    updateStatus(tokenId, { status, statusCode: ProcessingCodes.FAILED, expired: true, expirationDate: new Date() })
})

// Define express
const router = express.Router();
router.post('/processing/process', async (req, res) => {
    let tokenId = null;

    try {
        const parsed = processSchema.safeParse(req.body)
        if (!parsed.success) {
            return formatResponse(res, StatusCodes.BAD_REQUEST, parsed.error.flatten().fieldErrors)
        }

        const inputURL = parsed.data.inputURL
        const downloadOptions = parsed.data.downloadOptions
        // unguessable, since the tokenId alone authorizes fetching or deleting the file
        tokenId = crypto.randomBytes(12).toString('base64url')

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
            disablePostProcessing: false,
            fallbackOnProcessingFailure: false,
            ...(downloadOptions ?? {}),
        }
        options.titleFormat = TitleFormatMapping[options.titleFormat] ?? options.titleFormat

        // Private mode: still need a status row to track progress, just don't remember the source URL in it
        insertStatus({ tokenId, originalURL: options.privateMode ? null : inputURL, private: !!options.privateMode, expired: false, downloadURL: null, status: ProcessingPhrases.QUEUED, statusCode: ProcessingCodes.QUEUED })

        mediaProcessingQueue.add({ tokenId, inputURL, options })

        formatResponse(res, StatusCodes.OK, { tokenId })
    } catch (ex) {
        logger.error(ex, 'could not queue request')
        if (tokenId) {
            updateStatus(tokenId, { status: ProcessingPhrases.FAILED, statusCode: ProcessingCodes.FAILED, expired: true, expirationDate: new Date() })
        }
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, 'Could not queue your request, please try again.')
    }
});

module.exports = router;
module.exports.processSchema = processSchema;
