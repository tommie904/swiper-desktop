// 0.2.0 renamed the app from swiper-backend to Swiper, moves the old data folder over once
const fs = require('node:fs')
const path = require('node:path')

const LEGACY_NAME = 'swiper-backend'

// electron creates an empty userData folder before main runs
const isMissingOrEmpty = (dir) => !fs.existsSync(dir) || fs.readdirSync(dir).length === 0

function migrateLegacyDataDir(app) {
    const current = app.getPath('userData')
    const legacy = path.join(app.getPath('appData'), LEGACY_NAME)
    if (current === legacy || !fs.existsSync(legacy) || !isMissingOrEmpty(current)) return false
    try {
        if (fs.existsSync(current)) fs.rmdirSync(current)
        fs.renameSync(legacy, current)
        return true
    } catch {
        // start fresh rather than fail to launch
        return false
    }
}

module.exports = { migrateLegacyDataDir }
