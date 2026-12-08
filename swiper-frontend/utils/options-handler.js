import { deleteRemoteFile } from "../src/app/api-endpoints";
import { pickElement } from "./elements";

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
    disablePostProcessing: false,
    fallbackOnProcessingFailure: false,
    autoDownload: true, // open the file's folder once a download finishes
    downloadHistory: [],
    inputUrl: 'https://www.youtube.com/',
    maxHistoryLength: 12,
    downloadDirectory: '', // empty means use the default (Downloads/swiper-downloads)
    autoDeleteDays: 0, // 0 = keep files forever
    showNotifications: true,
    downloadSubtitles: false,
    subtitleLanguage: 'en',
    embedChapters: false,
    sponsorblockRemove: false,
    rateLimit: '', // ex "2M", empty means unlimited
    extraArgs: '', // raw extra yt-dlp flags, passed through as-is
    privateMode: false, // when on, don't add new downloads to history and hide the history pane
    hideHistoryPane: false, // always hide the history pane, regardless of privateMode
    skipSplashScreen: false,
    language: 'en', // ui locale for next-intl
    batchColors: {}, // batchId -> color, for batch downloads submitted together
    batchLabels: {}, // batchId -> { number, element }, shown as #N (Element)
    nextBatchNumber: 1, // only goes up, so numbers aren't reused after deletes
}

// older history entries are bare tokenId strings, or {tokenId, batchId} without a jobId/url yet
export function normalizeHistoryEntry(entry) {
    if (typeof entry === 'string') return { tokenId: entry, batchId: null, jobId: entry, url: null }
    return { jobId: entry.tokenId, url: null, ...entry }
}

let cachedSettings = null
let storageListenerAttached = false

function attachStorageInvalidation() {
    if (storageListenerAttached || typeof window === 'undefined') return
    storageListenerAttached = true
    window.addEventListener('storage', (event) => {
        if (event.key === settingsName || event.key === null) cachedSettings = null
    })
}

// parse stored settings, falling back to a fresh copy of defaults if the blob is missing or corrupt
function readSettings() {
    try {
        const parsed = JSON.parse(localStorage.getItem(settingsName))
        if (parsed && typeof parsed === 'object') return parsed
    } catch {}
    return { ...defaultSettings }
}

// load once into memory and merge any missing default keys
function ensureSettingsLoaded() {
    if (typeof window === 'undefined') return { ...defaultSettings }
    attachStorageInvalidation()
    if (cachedSettings) return cachedSettings

    const stored = localStorage.getItem(settingsName)
    const parsed = stored ? readSettings() : { ...defaultSettings }
    let updated = !stored
    for (const key in defaultSettings) {
        if (!(key in parsed)) {
            parsed[key] = defaultSettings[key]
            updated = true
        }
    }
    if (updated) localStorage.setItem(settingsName, JSON.stringify(parsed))
    cachedSettings = parsed
    return cachedSettings
}

// make sure the stored blob exists and has every default key merged in
export async function verifyExistence() {
    ensureSettingsLoaded()
}

export async function modifySettings(key, value) {
    const settings = ensureSettingsLoaded()
    const next = { ...settings, [key]: value }
    cachedSettings = next
    if (typeof window !== 'undefined') localStorage.setItem(settingsName, JSON.stringify(next))
}

// adds several entries in one write, a loop of single appends races on localStorage
export async function appendManyToHistory(entries) {
    try {
        let modified = getSettingsValue('downloadHistory')
        const maxHistoryLength = getSettingsValue('maxHistoryLength')
        modified = [...entries, ...modified]

        if (modified.length > maxHistoryLength)
            modified = modified.slice(0, maxHistoryLength)

        await modifySettings('downloadHistory', modified)
    } catch {
        // best effort, a failed history write shouldn't block the download
    }
}

// Best-effort file wipe for every entry, doesn't touch the history list itself
async function deleteHistoryFiles(tokenIds) {
    await Promise.all(tokenIds.map((tokenId) => deleteRemoteFile(tokenId)))
}

// Wrapper for wiping the history, optionally deleting the files off disk first
export async function clearHistory(deleteFiles = false) {
    if (deleteFiles) {
        const tokenIds = (getSettingsValue('downloadHistory') ?? []).map((e) => normalizeHistoryEntry(e).tokenId)
        await deleteHistoryFiles(tokenIds)
    }
    await modifySettings('downloadHistory', [])
}

// Removes a single entry from the history, returns the updated list
export async function removeFromHistory(tokenId) {
    const updated = (getSettingsValue('downloadHistory') ?? [])
        .map(normalizeHistoryEntry)
        .filter((e) => e.tokenId !== tokenId)
    await modifySettings('downloadHistory', updated)
    return updated
}

// one read and one write for a bulk delete, a loop of single removes races on localStorage
export async function removeManyFromHistory(tokenIds) {
    const toRemove = new Set(tokenIds)
    const updated = (getSettingsValue('downloadHistory') ?? [])
        .map(normalizeHistoryEntry)
        .filter((e) => !toRemove.has(e.tokenId))
    await modifySettings('downloadHistory', updated)
    return updated
}

export async function setBatchColor(batchId, color) {
    const batchColors = getSettingsValue('batchColors') ?? {}
    await modifySettings('batchColors', { ...batchColors, [batchId]: color })
}

// numbers a new batch and gives it an element no visible batch is using
export async function assignBatchLabel(batchId, takenElements = []) {
    const number = getSettingsValue('nextBatchNumber') ?? 1
    const label = { number, element: pickElement(takenElements) }
    const batchLabels = getSettingsValue('batchLabels') ?? {}
    await modifySettings('batchLabels', { ...batchLabels, [batchId]: label })
    await modifySettings('nextBatchNumber', number + 1)
    return label
}

export function getSettingsValue(key) {
    if (typeof window === 'undefined') return defaultSettings[key];
    const settings = ensureSettingsLoaded()
    return key in settings ? settings[key] : defaultSettings[key]
}

export async function getSettingsObject() {
    return { ...ensureSettingsLoaded() }
}
