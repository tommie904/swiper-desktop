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

// must match build.appId in package.json
const APP_ID = 'com.uzo.swiper'
const PORT = Number(process.env.PORT) || 2900
const QUEUE_CONCURRENCY = 1
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000 // hourly

// where the database and downloads live. SWIPER_DATA_DIR is for plain node runs and tests
function getUserDataDir() {
    if (isElectron) return electronApp.getPath('userData')
    return process.env.SWIPER_DATA_DIR || path.join(__dirname, 'data')
}

// Where finished downloads end up
function getDownloadsDir() {
    if (isElectron) return electronApp.getPath('downloads')
    return path.join(getUserDataDir(), 'downloads')
}

// in-progress downloads. temp, not userData: big files shouldn't land in the roaming profile on windows
function getScratchDir() {
    if (!isPackaged) return path.join(__dirname, '.bin', 'scratch')
    return path.join(electronApp.getPath('temp'), electronApp.getName(), 'scratch')
}

// updated yt-dlp lives here
function getToolsDir() {
    return path.join(getUserDataDir(), 'bin')
}

// electron only, plain node logs to stdout
function getLogFile() {
    if (!isElectron) return null
    return path.join(electronApp.getPath('logs'), 'main.log')
}

module.exports = {
    isElectron,
    isPackaged,
    APP_ID,
    PORT,
    QUEUE_CONCURRENCY,
    CLEANUP_INTERVAL_MS,
    getUserDataDir,
    getDownloadsDir,
    getScratchDir,
    getToolsDir,
    getLogFile,
}
