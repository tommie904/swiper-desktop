const { platform } = require('node:process');
const path = require('node:path');
const fs = require('node:fs');
const config = require('../config');

// Is object empty ?
function isEmpty(obj) {
    return Object.keys(obj).length === 0;
}

// Get the correct yt-dlp binary path
function getYtDlpBinary() {
    // packaged app ships the yt-dlp binaries in a different spot
    const baseDir = config.isPackaged
        ? path.join(process.resourcesPath, 'lib', 'yt-dlp')
        : path.join(__dirname, '..', 'lib', 'yt-dlp')

    switch (platform) {
        case 'darwin':
            return path.join(baseDir, 'yt-dlp_macos')
        case 'win32':
            return path.join(baseDir, 'yt-dlp.exe')
        case 'linux':
            return path.join(baseDir, 'yt-dlp_linux')
        default:
            return null
    }
}

// ffmpeg and ffprobe, co-located so yt-dlp's --ffmpeg-location finds both. Packaged: electron-builder
// puts them there at build time, a real resourcesPath dir, never inside app.asar. Dev: mirror the two
// separate node_modules packages into one local scratch dir instead.
function getFfmpegBinaries() {
    const binaryName = (name) => platform === 'win32' ? `${name}.exe` : name

    if (config.isPackaged) {
        const dir = path.join(process.resourcesPath, 'lib', 'ffmpeg')
        return { dir, ffmpeg: path.join(dir, binaryName('ffmpeg')), ffprobe: path.join(dir, binaryName('ffprobe')) }
    }

    const realFfmpeg = require('ffmpeg-static')
    const realFfprobe = require('ffprobe-static').path
    const dir = path.join(__dirname, '..', '.bin', 'ffmpeg')
    fs.mkdirSync(dir, { recursive: true })
    const ffmpeg = path.join(dir, path.basename(realFfmpeg))
    const ffprobe = path.join(dir, path.basename(realFfprobe))
    if (!fs.existsSync(ffmpeg)) fs.copyFileSync(realFfmpeg, ffmpeg)
    if (!fs.existsSync(ffprobe)) fs.copyFileSync(realFfprobe, ffprobe)
    return { dir, ffmpeg, ffprobe }
}

module.exports = { isEmpty, getYtDlpBinary, getFfmpegBinaries }
