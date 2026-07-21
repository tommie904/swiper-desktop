import { STATIC_SWIPER_ENDLPOINTS, deleteRemoteFile } from "../src/app/api-endpoints";

const settingsName = 'swiper-user-settings'

const defaultSettings = {
    height: 1080,
    preferredCodec: 'libx264',
    videoUnmuted: true,
    embedMetadata: true,
    titleFormat: 'normal',
    videoExtension: 'mp4',
    audioCodec: 'aac',
    audioExtension: 'm4a',
    audioOnly: false,
    audioQuality: 0,
    disablePostProcessing: false,
    fallbackOnProcessingFailure: false,
    creatorMode: false, // near-lossless ffmpeg args on conversion, bigger files
    autoDownload: true,
    downloadHistory: [],
    inputUrl: 'https://www.youtube.com/',
    maxHistoryLength: 12,
    downloadDirectory: '', // empty means use the default (Downloads/swiper-downloads)
    showNotifications: true,
    downloadSubtitles: false,
    subtitleLanguage: 'en',
    embedChapters: false,
    sponsorblockRemove: false,
    rateLimit: '', // ex "2M", empty means unlimited
    extraArgs: '', // raw extra yt-dlp flags, passed through as-is
    privateMode: false, // when on, don't add new downloads to history and hide the history pane
    hideHistoryPane: false, // always hide the history pane, regardless of privateMode
    language: 'en', // UI locale, drives next-intl — add more locale codes as they become available
}

export async function verifyExistance() {
    if (typeof window === 'undefined') return;
    const existing = localStorage.getItem(settingsName)
    if (!existing) {
        localStorage.setItem(settingsName, JSON.stringify(defaultSettings))
    } else {
        // Merge any missing keys from defaults into existing settings
        const parsed = JSON.parse(existing)
        let updated = false
        for (const key in defaultSettings) {
            if (!(key in parsed)) {
                parsed[key] = defaultSettings[key]
                updated = true
            }
        }
        if (updated) {
            localStorage.setItem(settingsName, JSON.stringify(parsed))
        }
    }
}

export async function modifySettings(key, value) {
    // Verify 
    await verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    if (settingsObject) {
        var settings = JSON.parse(settingsObject)
        var clone = settings
        clone[key] = value
        localStorage.setItem(settingsName,
            JSON.stringify(clone)
        )
    }
}

// Wrapper for adding to the history
export async function appendToHistory(tokenId) {
    try {
        // add
        let modified = getSettingsValue('downloadHistory')
        let maxHistoryLength = getSettingsValue('maxHistoryLength')
        modified.unshift(tokenId)

        // keep history length
        if (modified.length > maxHistoryLength)
            modified = modified.slice(0, maxHistoryLength)

        modifySettings(
            'downloadHistory',
            modified
        )
    } catch (ex) {
        //console.error(ex)
    }
}

// Best-effort file wipe for every entry, doesn't touch the history list itself
async function deleteHistoryFiles(tokenIds) {
    await Promise.all(tokenIds.map((tokenId) => deleteRemoteFile(tokenId)))
}

// Wrapper for wiping the history, optionally deleting the files off disk first
export async function clearHistory(deleteFiles = false) {
    if (deleteFiles) {
        await deleteHistoryFiles(getSettingsValue('downloadHistory') ?? [])
    }
    await modifySettings('downloadHistory', [])
}

// Removes a single entry from the history, returns the updated list
export async function removeFromHistory(tokenId) {
    const updated = getSettingsValue('downloadHistory')?.filter((id) => id !== tokenId) ?? []
    await modifySettings('downloadHistory', updated)
    return updated
}

export function getSettingsValue(key) {
    if (typeof window === 'undefined') return defaultSettings[key];
    // Verify 
    verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    settingsObject = JSON.parse(settingsObject)
    //console.log(settingsObject)
    if (settingsObject) {
        return settingsObject[key]
    }
    return defaultSettings[key];
}

export async function getSettingsObject() {
    // Verify 
    await verifyExistance()

    // Modify
    var settingsObject = localStorage.getItem(settingsName)
    if (settingsObject) {
        //alert(JSON.stringify(settingsObject))
        return JSON.parse(settingsObject)
    }
}