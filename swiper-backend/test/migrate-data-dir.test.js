const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { migrateLegacyDataDir } = require('../migrate-data-dir')

function setup({ legacy = true, current = 'empty' } = {}) {
    const appData = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-appdata-'))
    const userData = path.join(appData, 'Swiper')
    if (legacy) {
        fs.mkdirSync(path.join(appData, 'swiper-backend'))
        fs.writeFileSync(path.join(appData, 'swiper-backend', 'swiper.db'), 'old')
    }
    if (current !== 'missing') fs.mkdirSync(userData)
    if (current === 'used') fs.writeFileSync(path.join(userData, 'swiper.db'), 'new')
    const app = { getPath: (name) => ({ appData, userData })[name] }
    return { app, appData, userData }
}

test('moves the old folder into the empty one electron created', () => {
    const { app, appData, userData } = setup()
    assert.equal(migrateLegacyDataDir(app), true)
    assert.equal(fs.readFileSync(path.join(userData, 'swiper.db'), 'utf8'), 'old')
    assert.ok(!fs.existsSync(path.join(appData, 'swiper-backend')))
})

test('moves it when the new folder is missing', () => {
    const { app, userData } = setup({ current: 'missing' })
    assert.equal(migrateLegacyDataDir(app), true)
    assert.ok(fs.existsSync(path.join(userData, 'swiper.db')))
})

test('leaves an already used folder alone', () => {
    const { app, appData, userData } = setup({ current: 'used' })
    assert.equal(migrateLegacyDataDir(app), false)
    assert.equal(fs.readFileSync(path.join(userData, 'swiper.db'), 'utf8'), 'new')
    assert.ok(fs.existsSync(path.join(appData, 'swiper-backend')))
})

test('nothing to do without an old folder', () => {
    const { app } = setup({ legacy: false })
    assert.equal(migrateLegacyDataDir(app), false)
})
