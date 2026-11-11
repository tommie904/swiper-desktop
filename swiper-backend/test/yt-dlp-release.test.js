const test = require('node:test')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { parseChecksums, fetchAsset, fetchLatestVersion } = require('../utils/yt-dlp-release')
const { getYtDlpAssetName } = require('../utils/utils')

const hash = (data) => crypto.createHash('sha256').update(data).digest('hex')

test('parseChecksums reads sha256sum lines and skips junk', () => {
    const a = 'a'.repeat(64)
    const sums = parseChecksums(`${a}  yt-dlp_macos\n\nnot-a-hash yt-dlp.exe\n${'B'.repeat(64)} yt-dlp_linux\n`)
    assert.deepEqual(sums, { 'yt-dlp_macos': a, 'yt-dlp_linux': 'b'.repeat(64) })
})

test('fetchAsset rejects a checksum mismatch and writes nothing', async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-rel-'))
    const dest = path.join(dir, 'yt-dlp')
    t.mock.method(globalThis, 'fetch', async () => new Response('tampered'))

    await assert.rejects(fetchAsset('2026.10.26', 'yt-dlp_linux', dest, hash('original')), /checksum mismatch/)
    assert.deepEqual(fs.readdirSync(dir), [])
})

test('fetchAsset writes a verified binary', async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-rel-'))
    const dest = path.join(dir, 'yt-dlp')
    t.mock.method(globalThis, 'fetch', async () => new Response('binary'))

    await fetchAsset('2026.10.26', 'yt-dlp_linux', dest, hash('binary'))
    assert.equal(fs.readFileSync(dest, 'utf8'), 'binary')
    assert.deepEqual(fs.readdirSync(dir), ['yt-dlp'])
})

test('fetchLatestVersion only accepts date tags', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ tag_name: '2026.10.26' }))
    assert.equal(await fetchLatestVersion(), '2026.10.26')

    t.mock.method(globalThis, 'fetch', async () => Response.json({ tag_name: '../../evil' }))
    await assert.rejects(fetchLatestVersion(), /unexpected yt-dlp release tag/)
})

test('yt-dlp asset names follow platform and arch', () => {
    assert.equal(getYtDlpAssetName('darwin', 'arm64'), 'yt-dlp_macos')
    assert.equal(getYtDlpAssetName('darwin', 'x64'), 'yt-dlp_macos')
    assert.equal(getYtDlpAssetName('win32', 'x64'), 'yt-dlp.exe')
    assert.equal(getYtDlpAssetName('win32', 'arm64'), 'yt-dlp_arm64.exe')
    assert.equal(getYtDlpAssetName('linux', 'x64'), 'yt-dlp_linux')
    assert.equal(getYtDlpAssetName('linux', 'arm64'), 'yt-dlp_linux_aarch64')
    assert.equal(getYtDlpAssetName('freebsd', 'x64'), null)
})
