// saves finished downloads
const fsp = require('node:fs').promises
const path = require('node:path')
const config = require('../config')

// default is Downloads/swiper-downloads, but the user can override this per-request from settings
function getStorageDir(customDir) {
    return customDir || path.join(config.getDownloadsDir(), 'swiper-downloads')
}

// cross-drive, or win antivirus/indexer holding the file
const COPY_INSTEAD_CODES = new Set(['EXDEV', 'EPERM', 'EBUSY'])

async function moveFile(from, to) {
    try {
        await fsp.rename(from, to)
    } catch (ex) {
        if (!COPY_INSTEAD_CODES.has(ex.code)) throw ex
        await fsp.copyFile(from, to)
        await fsp.rm(from, { force: true })
    }
}

// scratch -> permanent storage, sidecars too
async function persistDownload(tokenId, localPath, filename, customDir, sidecarPaths = []) {
    const destDir = path.join(getStorageDir(customDir), tokenId)
    await fsp.mkdir(destDir, { recursive: true })
    // basename so a title with path separators can't escape destDir
    const destPath = path.join(destDir, path.basename(filename))
    await moveFile(localPath, destPath)

    for (const sidecar of sidecarPaths) {
        await moveFile(sidecar, path.join(destDir, path.basename(sidecar)))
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
