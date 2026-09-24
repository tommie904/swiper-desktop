// saves finished downloads
const fsp = require('node:fs').promises
const path = require('node:path')
const config = require('../config')

// default is Downloads/swiper-downloads, but the user can override this per-request from settings
function getStorageDir(customDir) {
    return customDir || path.join(config.getDownloadsDir(), 'swiper-downloads')
}

// moves a finished download out of the yt-dlp/ffmpeg scratch folder into permanent storage
async function persistDownload(tokenId, localPath, filename, customDir) {
    const destDir = path.join(getStorageDir(customDir), tokenId)
    await fsp.mkdir(destDir, { recursive: true })
    // basename so a title with path separators can't escape destDir
    const destPath = path.join(destDir, path.basename(filename))

    try {
        await fsp.rename(localPath, destPath)
    } catch (ex) {
        // rename fails across drives, so copy + delete instead
        if (ex.code !== 'EXDEV') throw ex
        await fsp.copyFile(localPath, destPath)
        await fsp.unlink(localPath)
    }

    return destPath
}

// delete the per-token folder for each file. takes full paths not tokenIds, since old rows point at wherever the file actually landed
async function deleteStored(filePaths) {
    for (const filePath of filePaths) {
        if (!filePath) continue
        await fsp.rm(path.dirname(filePath), { recursive: true, force: true })
    }
}

module.exports = { getStorageDir, persistDownload, deleteStored }
