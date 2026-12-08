const { app, BrowserWindow, ipcMain, dialog, shell, Menu, session } = require('electron')
const path = require('node:path')

// before anything below opens the db or log file
require('./migrate-data-dir').migrateLegacyDataDir(app)

const { startServer, stopServer } = require('./app')
const { findStatus, close: closeDb } = require('./db/sqlite')
const { killActiveProcesses } = require('./utils/yt-dlp')
const { mediaQueue, cancelAllJobs } = require('./queue/media-queue')
const logger = require('./utils/logger')
const config = require('./config')

// must stay localhost:PORT, settings/history are in localStorage tied to this origin
const APP_ORIGIN = `http://localhost:${config.PORT}`

// one instance only (port + db), second launch focuses the first
if (!app.requestSingleInstanceLock()) {
    app.quit()
    process.exit(0)
}

// win notifications need this, matches the installer shortcut
if (process.platform === 'win32') app.setAppUserModelId(config.APP_ID)

// no menu bar on win/linux. mac needs app + edit menus or cmd+c/v/q etc don't work
Menu.setApplicationMenu(process.platform === 'darwin'
    ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    : null)

// only our own page may use ipc or get permissions
const isAppOrigin = (url) => {
    try {
        return new URL(url).origin === APP_ORIGIN
    } catch {
        return false
    }
}
const isTrustedSender = (event) => isAppOrigin(event.senderFrame?.url)

// paste button, copy url, download notifications. everything else is denied
const ALLOWED_PERMISSIONS = new Set(['clipboard-read', 'clipboard-sanitized-write', 'notifications'])

function restrictPermissions() {
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
        callback(ALLOWED_PERMISSIONS.has(permission) && isAppOrigin(details.requestingUrl))
    })
    session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
        return ALLOWED_PERMISSIONS.has(permission) && requestingOrigin === APP_ORIGIN
    })
}

// Opens a native folder picker for the settings page's download directory field
ipcMain.handle('select-download-directory', async (event) => {
    if (!isTrustedSender(event)) return null
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
})

// Opens the OS file explorer on a download; takes a tokenId so the renderer can't pick arbitrary paths
ipcMain.on('reveal-file', (event, tokenId) => {
    if (!isTrustedSender(event) || typeof tokenId !== 'string') return
    const filePath = findStatus(tokenId)?.localFilePath
    if (filePath) shell.showItemInFolder(filePath)
})

// http(s) links open in the default browser, everything else is dropped
function openExternally(url) {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
}

// right click cut/copy/paste
function showContextMenu(webContents, params) {
    const { isEditable, selectionText, editFlags } = params
    const template = isEditable
        ? [
            { role: 'cut', enabled: editFlags.canCut },
            { role: 'copy', enabled: editFlags.canCopy },
            { role: 'paste', enabled: editFlags.canPaste },
            { type: 'separator' },
            { role: 'selectAll', enabled: editFlags.canSelectAll },
        ]
        : selectionText.trim() ? [{ role: 'copy' }] : []
    if (template.length) Menu.buildFromTemplate(template).popup({ window: BrowserWindow.fromWebContents(webContents) })
}

let mainWindow = null

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 900,
        title: 'Swiper',
        backgroundColor: '#000000',
        // mac gets it from the bundle, win/linux set the window/taskbar icon explicitly
        ...(process.platform !== 'darwin' && { icon: path.join(__dirname, 'build', 'icon.png') }),
        // custom titlebar everywhere. overlay height also centers the mac traffic lights,
        // color/symbolColor are win/linux only
        titleBarStyle: 'hidden',
        titleBarOverlay: {
            color: '#000000',
            symbolColor: '#ffffff',
            height: 40,
        },
        // mac keeps native rounded corners
        ...(process.platform !== 'darwin' && { roundedCorners: false }),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    })

    // No new windows, and the app window never leaves the app
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        openExternally(url)
        return { action: 'deny' }
    })
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (isAppOrigin(url)) return
        event.preventDefault()
        openExternally(url)
    })
    mainWindow.webContents.on('context-menu', (event, params) => showContextMenu(mainWindow.webContents, params))

    mainWindow.loadURL(APP_ORIGIN)

    mainWindow.on('closed', () => {
        mainWindow = null
    })
}

app.on('second-instance', () => {
    if (!mainWindow) return createWindow()
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
})

app.whenReady().then(async () => {
    try {
        await startServer(config.PORT)
    } catch (ex) {
        logger.error(ex, 'could not start the local server')
        const reason = ex?.code === 'EADDRINUSE'
            ? `Port ${config.PORT} is already in use by another program. Close it, or start Swiper with the PORT environment variable set to a free port.`
            : `${ex?.message || ex}`
        dialog.showErrorBox('Swiper could not start', reason)
        app.exit(1)
        return
    }
    restrictPermissions()
    createWindow()
})

// mac: stays alive in the dock until cmd+q, downloads keep going
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// give cancelled jobs a moment to write their status before the db closes
async function waitForQueueIdle(timeoutMs) {
    const deadline = Date.now() + timeoutMs
    while (mediaQueue.busy && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50))
}

// cancel jobs and kill yt-dlp/ffmpeg instead of orphaning them, then close server and db
let shutDown = false
app.on('will-quit', (event) => {
    if (shutDown) return
    event.preventDefault()
    shutDown = true
    logger.info('shutting down')
    cancelAllJobs()
    killActiveProcesses()
    waitForQueueIdle(3000)
        .then(() => stopServer())
        .catch((ex) => logger.error(ex, 'shutdown failed'))
        .finally(() => {
            closeDb()
            // quit() is ignored once a signal started the quit, windows are already closed here
            app.exit(0)
        })
})
