// launches a packaged build, checks the ui is served and yt-dlp/ffmpeg/ffprobe actually run inside it
//   node scripts/smoke.js [executable]   default: the unpacked app in dist/
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const config = require('../config')

const { build, productName } = require('../package.json')

const DIST = path.join(__dirname, '..', build.directories.output)
const TIMEOUT_MS = 120000

// electron-builder's --dir output: <dist>/<platform>[-arch]-unpacked, or <dist>/mac[-arch]/<name>.app on mac
function findExecutable() {
    const name = productName
    const relative = {
        darwin: path.join(`${name}.app`, 'Contents', 'MacOS', name),
        win32: `${name}.exe`,
        linux: build.linux.executableName,
    }[process.platform]
    if (!relative || !fs.existsSync(DIST)) return null
    return fs.readdirSync(DIST)
        .map((dir) => path.join(DIST, dir, relative))
        .find((file) => fs.existsSync(file))
}

async function getJson(url) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    return res.json()
}

async function waitFor(check) {
    const deadline = Date.now() + TIMEOUT_MS
    let lastError = null
    while (Date.now() < deadline) {
        try {
            return await check()
        } catch (ex) {
            lastError = ex
            await new Promise((resolve) => setTimeout(resolve, 1000))
        }
    }
    throw lastError ?? new Error('timed out')
}

async function main() {
    const executable = process.argv[2] ?? findExecutable()
    if (!executable || !fs.existsSync(executable)) throw new Error('no packaged app found, run electron-builder --dir first')

    // ci runners can't use chromium's sandbox
    const args = process.platform === 'linux' ? ['--no-sandbox'] : []
    console.log(`launching ${executable}`)
    const app = spawn(executable, args, { stdio: 'inherit' })
    let exited = null
    app.on('exit', (code) => { exited = code })

    const base = `http://localhost:${config.PORT}`
    try {
        await waitFor(async () => {
            if (exited !== null) throw new Error(`app exited early with code ${exited}`)
            const res = await fetch(base)
            if (!res.ok || !(await res.text()).includes('<html')) throw new Error('ui not served yet')
        })
        console.log('ui is served')

        const { message: versions } = await waitFor(() => getJson(`${base}/api/v1/tools/versions`))
        console.log(versions)
        const broken = ['ytdlp', 'ffmpeg', 'ffprobe'].filter((tool) => !versions?.[tool])
        if (broken.length) throw new Error(`bundled tools don't run: ${broken.join(', ')}`)
        console.log('smoke test passed')
    } finally {
        app.kill()
    }
}

main().then(() => process.exit(0), (err) => {
    console.error(`smoke test failed: ${err.message}`)
    process.exit(1)
})
