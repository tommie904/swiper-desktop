// tool versions + in-app yt-dlp updater
const fs = require('node:fs')
const util = require('node:util')
const { execFile } = require('node:child_process')
const execFileAwait = util.promisify(execFile)
const express = require('express')
const { StatusCodes } = require('http-status-codes')

const { formatResponse } = require('../../../utils/response')
const { getYtDlpBinary, getYtDlpAssetName, getUpdatedYtDlpBinary, getFfmpegBinaries } = require('../../../utils/utils')
const { fetchLatestVersion, fetchChecksums, fetchAsset, sha256File } = require('../../../utils/yt-dlp-release')
const { mediaQueue } = require('../../../queue/media-queue')
const logger = require('../../../utils/logger')

// first line of `<binary> <flag>`, null if it doesn't run
async function versionOf(binary, flag) {
    if (!binary) return null
    try {
        // onefile yt-dlp unpacks itself on first run, can be slow
        const { stdout } = await execFileAwait(binary, [flag], { timeout: 60000, windowsHide: true })
        return stdout.split('\n')[0].trim() || null
    } catch (ex) {
        logger.error(ex, `${binary} ${flag} failed`)
        return null
    }
}

async function getVersions() {
    const { ffmpeg, ffprobe } = getFfmpegBinaries()
    const ytdlp = getYtDlpBinary()
    const [ytdlpVersion, ffmpegVersion, ffprobeVersion] = await Promise.all([
        versionOf(ytdlp, '--version'),
        versionOf(ffmpeg, '-version'),
        versionOf(ffprobe, '-version'),
    ])
    return {
        ytdlp: ytdlpVersion,
        ytdlpUpdated: ytdlp === getUpdatedYtDlpBinary(),
        ffmpeg: ffmpegVersion,
        ffprobe: ffprobeVersion,
    }
}

// latest yt-dlp -> userData/bin if it differs from what's in use. one at a time
let updateInFlight = null

async function updateYtDlp() {
    const asset = getYtDlpAssetName()
    if (!asset) throw new Error(`yt-dlp has no build for ${process.platform}`)

    const version = await fetchLatestVersion()
    const sums = await fetchChecksums(version)
    if (sums[asset] === sha256File(getYtDlpBinary())) {
        return { updated: false, version: await versionOf(getYtDlpBinary(), '--version') }
    }

    const dest = getUpdatedYtDlpBinary()
    const previous = fs.existsSync(dest) ? fs.readFileSync(dest) : null
    await fetchAsset(version, asset, dest, sums[asset])

    // never leave a copy that doesn't run
    const installed = await versionOf(dest, '--version')
    if (!installed) {
        if (previous) fs.writeFileSync(dest, previous, { mode: 0o755 })
        else fs.rmSync(dest, { force: true })
        throw new Error('the downloaded yt-dlp failed to run, kept the previous version')
    }

    logger.info(`yt-dlp updated to ${installed}`)
    return { updated: true, version: installed }
}

const router = express.Router()

router.get('/tools/versions', async (req, res) => {
    try {
        formatResponse(res, StatusCodes.OK, await getVersions())
    } catch (ex) {
        logger.error(ex, 'could not read tool versions')
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, 'Could not read tool versions.')
    }
})

router.post('/tools/yt-dlp/update', async (req, res) => {
    // windows can't replace a running exe, and a mid-download swap is risky everywhere
    if (mediaQueue.busy) return formatResponse(res, StatusCodes.CONFLICT, 'Wait for downloads to finish before updating yt-dlp.')
    try {
        updateInFlight ??= updateYtDlp().finally(() => { updateInFlight = null })
        formatResponse(res, StatusCodes.OK, await updateInFlight)
    } catch (ex) {
        logger.error(ex, 'yt-dlp update failed')
        formatResponse(res, StatusCodes.BAD_GATEWAY, `Updating yt-dlp failed: ${ex.message}`)
    }
})

module.exports = router
