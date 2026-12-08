import Sqids from 'sqids'

const sqids = new Sqids()

// history-list identity only, separate from tokenId so duplicate/collided jobs still key uniquely
export const generateJobId = () => sqids.encode([Date.now(), Math.floor(Math.random() * 1000000)])

// for comparing URLs (duplicate checks), not for display or requests
export const normalizeUrlForCompare = (url) => url.trim().toLowerCase()

// null for empty or unparseable input, so callers can use it directly in render
export const getDomainInformation = (url) => {
    if (!url) return null
    try {
        const { hostname } = new URL(url)
        return hostname ? { hostname } : null
    } catch {
        return null
    }
}

export const CliPrefixes = {
    success: ' ✓ success',
    warning: ' • warning',
    info: ' • info ',
    error: ' • error ',
}

// kept out of the random pool so a batch color never reads as a status (red/yellow/green)
const BANNED_HUE_RANGES = [
    [345, 360], [0, 15],
    [35, 65],
    [100, 160],
]
const isBannedHue = (hue) => BANNED_HUE_RANGES.some(([start, end]) => hue >= start && hue < end)

// Vivid HSL. lightness starts at 60 since blues/purples read too dark on black below that
export const randomBatchColor = () => {
    let hue
    do {
        hue = Math.floor(Math.random() * 360)
    } while (isBannedHue(hue))
    const saturation = 55 + Math.floor(Math.random() * 30) // 55-85%
    const lightness = 60 + Math.floor(Math.random() * 12) // 60-72%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}