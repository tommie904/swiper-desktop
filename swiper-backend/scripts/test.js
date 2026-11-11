// runs test/ under electron's node (better-sqlite3 is built for its abi), one file at a time since they share a data dir
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const electron = require('electron')

const root = path.join(__dirname, '..')
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-test-'))

const result = spawnSync(electron, ['--test', '--test-concurrency=1', 'test/*.test.js'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', SWIPER_DATA_DIR: dataDir },
})

fs.rmSync(dataDir, { recursive: true, force: true })
process.exit(result.status ?? 1)
