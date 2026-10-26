const { platform } = require('node:process');
const path = require('node:path');
const fs = require('node:fs');
const config = require('../config');

function getYtDlpAssetName() {
    switch (platform) {
        case 'darwin':
            return 'yt-dlp_macos'
        case 'win32':
            return 'yt-dlp.exe'
        case 'linux':
            return 'yt-dlp_linux'
        default:
            return null
    }
}

// shipped copy (scripts/fetch-yt-dlp.js)
function getBundledYtDlpBinary() {
    const asset = getYtDlpAssetName()
    if (!asset) return null
    const baseDir = config.isPackaged
        ? path.join(process.resourcesPath, 'lib', 'yt-dlp')
        : path.join(__dirname, '..', 'lib', 'yt-dlp')
    return path.join(baseDir, asset)
}

function getUpdatedYtDlpBinary() {
    const asset = getYtDlpAssetName()
    return asset ? path.join(config.getToolsDir(), asset) : null
}

// updated copy wins over the bundled one
function getYtDlpBinary() {
    const updated = getUpdatedYtDlpBinary()
    if (updated && fs.existsSync(updated)) return updated
    return getBundledYtDlpBinary()
}

// recopy when the source changed (dep bump / arch change)
function copyIfChanged(src, dest) {
    if (fs.existsSync(dest) && fs.statSync(dest).size === fs.statSync(src).size) return
    fs.copyFileSync(src, dest)
}

// ffmpeg + ffprobe in one dir so yt-dlp's --ffmpeg-location finds both. packaged: a resourcesPath dir. dev: copy the two node_modules binaries into one local dir
function getFfmpegBinaries() {
    const binaryName = (name) => platform === 'win32' ? `${name}.exe` : name

    if (config.isPackaged) {
        const dir = path.join(process.resourcesPath, 'lib', 'ffmpeg')
        return { dir, ffmpeg: path.join(dir, binaryName('ffmpeg')), ffprobe: path.join(dir, binaryName('ffprobe')) }
    }

    const realFfmpeg = require('ffmpeg-static')
    const realFfprobe = require('@ffprobe-installer/ffprobe').path
    const dir = path.join(__dirname, '..', '.bin', 'ffmpeg')
    fs.mkdirSync(dir, { recursive: true })
    const ffmpeg = path.join(dir, path.basename(realFfmpeg))
    const ffprobe = path.join(dir, path.basename(realFfprobe))
    copyIfChanged(realFfmpeg, ffmpeg)
    copyIfChanged(realFfprobe, ffprobe)
    return { dir, ffmpeg, ffprobe }
}

module.exports = { getYtDlpAssetName, getBundledYtDlpBinary, getUpdatedYtDlpBinary, getYtDlpBinary, getFfmpegBinaries }
