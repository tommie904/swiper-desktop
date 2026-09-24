const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron')
const path = require('node:path')
const { startServer, stopServer } = require('./app')
const { findStatus } = require('./db/sqlite')
const config = require('./config')

const APP_ORIGIN = `http://localhost:${config.PORT}`

// No File/Edit/View/Window/Help bar, this isn't that kind of app
Menu.setApplicationMenu(null)

// Opens a native folder picker for the settings page's download directory field
ipcMain.handle('select-download-directory', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
})

// Opens the OS file explorer on a download; takes a tokenId so the renderer can't pick arbitrary paths
ipcMain.on('reveal-file', (event, tokenId) => {
    if (typeof tokenId !== 'string') return
    const filePath = findStatus(tokenId)?.localFilePath
    if (filePath) shell.showItemInFolder(filePath)
})

// http(s) links open in the default browser, everything else is dropped
function openExternally(url) {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
}

let mainWindow = null

async function createWindow() {
    await startServer(config.PORT)

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 900,
        title: 'Swiper',
        backgroundColor: '#000000',
        ...(process.platform !== 'darwin' && {
            roundedCorners: false,
            titleBarStyle: 'hidden',
            titleBarOverlay: {
                color: '#000000',
                symbolColor: '#ffffff',
                height: 40,
            },
        }),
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
        if (new URL(url).origin === APP_ORIGIN) return
        event.preventDefault()
        openExternally(url)
    })

    mainWindow.loadURL(APP_ORIGIN)

    mainWindow.on('closed', () => {
        mainWindow = null
    })
}

app.whenReady().then(createWindow)

app.on('window-all-closed', async () => {
    await stopServer()
    if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
