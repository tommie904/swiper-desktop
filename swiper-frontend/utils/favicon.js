// favicon lookup: a bundled icon, then the site's own /favicon.ico, then a generic icon. no third party services

export const GENERIC_ICON = '/favicons/generic.svg'

// registrable domain -> bundled icon in public/favicons
const BUNDLED_ICONS = {
    'youtube.com': '/favicons/youtube.ico',
    'youtu.be': '/favicons/youtube.ico',
    'youtube-nocookie.com': '/favicons/youtube.ico',
    'vimeo.com': '/favicons/vimeo.ico',
    'tiktok.com': '/favicons/tiktok.ico',
    'instagram.com': '/favicons/instagram.png',
    'dailymotion.com': '/favicons/dailymotion.ico',
    'dai.ly': '/favicons/dailymotion.ico',
}

// matches subdomains too, m.youtube.com and music.youtube.com -> youtube.com
export function bundledIconFor(hostname) {
    let host = hostname.toLowerCase().replace(/\.$/, '')
    while (host) {
        if (BUNDLED_ICONS[host]) return BUNDLED_ICONS[host]
        const dot = host.indexOf('.')
        if (dot === -1) return null
        host = host.slice(dot + 1)
    }
    return null
}

// only worth a request once it looks like a full domain, not a half typed one or an ip
export const isCompleteHostname = (hostname) => /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*[a-z0-9]$/i.test(hostname)

// ordered sources to try, the last one always loads
export function getFaviconCandidates(hostname, { privateMode = false } = {}) {
    if (!hostname) return [GENERIC_ICON]
    const bundled = bundledIconFor(hostname)
    if (bundled) return [bundled]
    // private mode doesn't contact the site until the download itself
    if (privateMode || !isCompleteHostname(hostname)) return [GENERIC_ICON]
    return [`https://${hostname.toLowerCase()}/favicon.ico`, GENERIC_ICON]
}
