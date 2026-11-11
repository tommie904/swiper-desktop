// download yt-dlp release binaries, verified against the release's SHA2-256SUMS
// used by scripts/fetch-yt-dlp.js and the in-app updater
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const RELEASES = 'https://github.com/yt-dlp/yt-dlp/releases'
const LATEST_API = 'https://api.github.com/repos/yt-dlp/yt-dlp/releases/latest'
// a hung request would otherwise block the updater forever
const TIMEOUT_MS = 120000

const releaseUrl = (version, file) => `${RELEASES}/download/${version}/${file}`

async function request(url) {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`)
    return res
}

const download = async (url) => Buffer.from(await (await request(url)).arrayBuffer())

// resolved once so the sums and the binary come from the same release
async function fetchLatestVersion() {
    const { tag_name: tag } = await (await request(LATEST_API)).json()
    if (!/^\d{4}\.\d{2}\.\d{2}(\.\d+)?$/.test(tag ?? '')) throw new Error(`unexpected yt-dlp release tag: ${tag}`)
    return tag
}

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex')

function sha256File(filePath) {
    return filePath && fs.existsSync(filePath) ? sha256(fs.readFileSync(filePath)) : null
}

// SHA2-256SUMS text -> { 'yt-dlp_macos': '<hex>', ... }
function parseChecksums(text) {
    const sums = {}
    for (const line of text.split('\n')) {
        const [hash, name] = line.trim().split(/\s+/)
        if (/^[0-9a-f]{64}$/i.test(hash ?? '') && name) sums[name] = hash.toLowerCase()
    }
    return sums
}

async function fetchChecksums(version) {
    return parseChecksums((await download(releaseUrl(version, 'SHA2-256SUMS'))).toString('utf8'))
}

async function fetchAsset(version, asset, dest, expectedHash) {
    if (!expectedHash) throw new Error(`no checksum known for ${asset} ${version}`)

    const data = await download(releaseUrl(version, asset))
    const actual = sha256(data)
    if (actual !== expectedHash) {
        throw new Error(`checksum mismatch for ${asset} ${version}: expected ${expectedHash}, got ${actual}`)
    }

    // temp file + rename so a half written binary never gets run
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    const tmp = `${dest}.download`
    fs.writeFileSync(tmp, data, { mode: 0o755 })
    fs.renameSync(tmp, dest)
    if (process.platform !== 'win32') fs.chmodSync(dest, 0o755)
}

module.exports = { fetchLatestVersion, parseChecksums, fetchChecksums, fetchAsset, sha256File }
