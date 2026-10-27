// puts the pinned yt-dlp (lib/yt-dlp/release.json) into lib/yt-dlp. runs on npm install,
// binaries aren't in git anymore (each bump added ~95mb to history)
//   node scripts/fetch-yt-dlp.js             this platform
//   node scripts/fetch-yt-dlp.js --all       all 3
//   node scripts/fetch-yt-dlp.js --pin <ver> bump release.json to another yt-dlp release, then fetch
const fs = require('node:fs')
const path = require('node:path')
const { fetchChecksums, fetchAsset, sha256File } = require('../utils/yt-dlp-release')
const { getYtDlpAssetName } = require('../utils/utils')

const LIB_DIR = path.join(__dirname, '..', 'lib', 'yt-dlp')
const RELEASE_FILE = path.join(LIB_DIR, 'release.json')
const ALL_ASSETS = ['yt-dlp.exe', 'yt-dlp_macos', 'yt-dlp_linux']

async function pin(version) {
    const sums = await fetchChecksums(version)
    const sha256 = Object.fromEntries(ALL_ASSETS.map((asset) => {
        if (!sums[asset]) throw new Error(`${version} has no ${asset}`)
        return [asset, sums[asset]]
    }))
    fs.writeFileSync(RELEASE_FILE, JSON.stringify({ version, sha256 }, null, 2) + '\n')
    console.log(`pinned yt-dlp ${version}`)
}

async function main() {
    const args = process.argv.slice(2)
    const pinIndex = args.indexOf('--pin')
    if (pinIndex !== -1) await pin(args[pinIndex + 1])

    const { version, sha256 } = JSON.parse(fs.readFileSync(RELEASE_FILE, 'utf8'))
    const assets = args.includes('--all') ? ALL_ASSETS : [getYtDlpAssetName()].filter(Boolean)

    for (const asset of assets) {
        const dest = path.join(LIB_DIR, asset)
        if (sha256File(dest) === sha256[asset]) {
            if (process.platform !== 'win32') fs.chmodSync(dest, 0o755)
            continue
        }
        console.log(`fetching yt-dlp ${version} (${asset})`)
        await fetchAsset(version, asset, dest, sha256[asset])
    }
}

main().catch((err) => {
    console.error(`fetch-yt-dlp: ${err.message}`)
    process.exit(1)
})
