const { platform } = require('node:process');
const path = require('node:path');
const fs = require('node:fs');
const config = require('../config');

// release asset per platform-arch, the mac build is universal
const YT_DLP_ASSETS = {
    darwin: 'yt-dlp_macos',
    'win32-x64': 'yt-dlp.exe',
    'win32-arm64': 'yt-dlp_arm64.exe',
    'linux-x64': 'yt-dlp_linux',
    'linux-arm64': 'yt-dlp_linux_aarch64',
}

function getYtDlpAssetName(os = platform, arch = process.arch) {
    return YT_DLP_ASSETS[`${os}-${arch}`] ?? YT_DLP_ASSETS[os] ?? null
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
    if (platform !== 'win32') fs.chmodSync(dest, 0o755)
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

module.exports = { YT_DLP_ASSETS, getYtDlpAssetName, getBundledYtDlpBinary, getUpdatedYtDlpBinary, getYtDlpBinary, getFfmpegBinaries }
