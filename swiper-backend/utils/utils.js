const { platform } = require('node:process');
const path = require('node:path');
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

module.exports = { isEmpty, getYtDlpBinary }
