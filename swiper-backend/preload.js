const { contextBridge, ipcRenderer } = require('electron')

// Lets the frontend open a real folder picker and reveal downloaded files, both main-process-only APIs
contextBridge.exposeInMainWorld('electronAPI', {
    selectDownloadDirectory: () => ipcRenderer.invoke('select-download-directory'),
    revealFile: (filePath) => ipcRenderer.send('reveal-file', filePath),
    platform: process.platform,
})
