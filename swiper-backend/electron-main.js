const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron')
const path = require('node:path')
const { startServer, stopServer } = require('./app')
const config = require('./config')

// Windows won't show Notification API toasts without this, even in dev/portable where there's no Start Menu shortcut
app.setAppUserModelId('com.uzo.swiper')

// No ribbon bar
Menu.setApplicationMenu(null)

// Opens a native folder picker for the settings page's download directory field
ipcMain.handle('select-download-directory', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
})

// Opens the OS file explorer with the given file selected
ipcMain.on('reveal-file', (event, filePath) => {
    if (filePath) shell.showItemInFolder(filePath)
})

let mainWindow = null

async function createWindow() {
    await startServer(config.PORT)

    mainWindow = new BrowserWindow({
        width: 1280,
        height: 925,
        title: 'Swiper',
        backgroundColor: '#000000',
        roundedCorners: false, // sharp corners
        titleBarStyle: 'hidden',
        titleBarOverlay: {
            color: '#000000', // matches the strip drawn in the renderer, no visible seam
            symbolColor: '#ffffff',
            height: 40,
        },
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
    })

    mainWindow.loadURL(`http://localhost:${config.PORT}`)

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
