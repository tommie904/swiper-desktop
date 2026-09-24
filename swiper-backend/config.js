// Config and paths, works whether we're running inside Electron or plain node
const path = require('node:path')

// require('electron') just gives back a path string when run outside electron, not the real module
let electronApp = null
try {
    const electron = require('electron')
    if (electron && typeof electron === 'object' && electron.app) {
        electronApp = electron.app
    }
} catch {
    electronApp = null
}

const isElectron = !!electronApp
const isPackaged = isElectron && electronApp.isPackaged

const PORT = Number(process.env.PORT) || 2900
const QUEUE_CONCURRENCY = 1
const FILE_RETENTION_HOURS = 24
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000 // hourly

// Where the database and downloads live
function getUserDataDir() {
    if (isElectron) return electronApp.getPath('userData')
    return path.join(__dirname, 'data')
}

// Where finished downloads end up
function getDownloadsDir() {
    if (isElectron) return electronApp.getPath('downloads')
    return path.join(getUserDataDir(), 'downloads')
}

module.exports = {
    isElectron,
    isPackaged,
    PORT,
    QUEUE_CONCURRENCY,
    FILE_RETENTION_HOURS,
    CLEANUP_INTERVAL_MS,
    getUserDataDir,
    getDownloadsDir,
}
