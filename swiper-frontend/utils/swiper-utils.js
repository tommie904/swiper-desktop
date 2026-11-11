import Sqids from 'sqids'
import { generateSlug } from 'random-word-slugs'

const sqids = new Sqids()

// history-list identity only, separate from tokenId so duplicate/collided jobs still key uniquely
export const generateJobId = () => sqids.encode([Date.now(), Math.floor(Math.random() * 1000000)])

// friendly display name for a batch, shown in the filter list instead of a raw count
export const generateBatchName = () => generateSlug(3, { format: 'title' })

// for comparing URLs (duplicate checks), not for display or requests
export const normalizeUrlForCompare = (url : string) => url.trim().toLowerCase()

// null for empty or unparseable input, so callers can use it directly in render
export const getDomainInformation = (url : string) => {
    if (!url) return null
    let hostname: string
    try {
        hostname = new URL(url).hostname
    } catch {
        return null
    }
    return {
        hostname: hostname || 'an unknown origin',
        favicon: `https://icons.duckduckgo.com/ip3/${hostname}.ico`,
    }
}

export const CliPrefixes = {
    success: ' ✓ success',
    warning: ' • warning',
    info: ' • info ',
    error: ' • error ',
}

// kept out of the random pool so a batch color never reads as a status (red/yellow/green)
const BANNED_HUE_RANGES: [number, number][] = [
    [345, 360], [0, 15],
    [35, 65],
    [100, 160],
]
const isBannedHue = (hue: number) => BANNED_HUE_RANGES.some(([start, end]) => hue >= start && hue < end)

// Vivid HSL, clamped away from near-white/near-black so it's always readable
export const randomBatchColor = () => {
    let hue
    do {
        hue = Math.floor(Math.random() * 360)
    } while (isBannedHue(hue))
    const saturation = 55 + Math.floor(Math.random() * 30) // 55-85%
    const lightness = 40 + Math.floor(Math.random() * 20) // 40-60%
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}