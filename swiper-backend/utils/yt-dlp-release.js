// download yt-dlp release binaries, verified against the release's SHA2-256SUMS
// used by scripts/fetch-yt-dlp.js and the in-app updater
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const RELEASES = 'https://github.com/yt-dlp/yt-dlp/releases'

// version = tag like "2026.08.19" or "latest"
function releaseUrl(version, file) {
    return version === 'latest'
        ? `${RELEASES}/latest/download/${file}`
        : `${RELEASES}/download/${version}/${file}`
}

async function download(url) {
    const res = await fetch(url, { redirect: 'follow' })
    if (!res.ok) throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`)
    return Buffer.from(await res.arrayBuffer())
}

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex')

function sha256File(filePath) {
    return filePath && fs.existsSync(filePath) ? sha256(fs.readFileSync(filePath)) : null
}

// -> { 'yt-dlp_macos': '<hex>', ... }
async function fetchChecksums(version) {
    const text = (await download(releaseUrl(version, 'SHA2-256SUMS'))).toString('utf8')
    const sums = {}
    for (const line of text.split('\n')) {
        const [hash, name] = line.trim().split(/\s+/)
        if (hash && name) sums[name] = hash.toLowerCase()
    }
    return sums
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

module.exports = { fetchChecksums, fetchAsset, sha256File }
