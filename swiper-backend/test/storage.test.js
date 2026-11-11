const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { persistDownload, deleteStored } = require('../storage/local-storage')

function tempDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-storage-'))
}

test('persistDownload moves the file and sidecars into a per token folder', async () => {
    const scratch = tempDir()
    const dest = tempDir()
    fs.writeFileSync(path.join(scratch, 'a.mp4'), 'video')
    fs.writeFileSync(path.join(scratch, 'a.en.vtt'), 'subs')

    const saved = await persistDownload('tok', path.join(scratch, 'a.mp4'), 'a.mp4', dest, [path.join(scratch, 'a.en.vtt')])
    assert.equal(saved, path.join(dest, 'tok', 'a.mp4'))
    assert.equal(fs.readFileSync(saved, 'utf8'), 'video')
    assert.ok(fs.existsSync(path.join(dest, 'tok', 'a.en.vtt')))
    assert.ok(!fs.existsSync(path.join(scratch, 'a.mp4')))

    await deleteStored([saved, null])
    assert.ok(!fs.existsSync(path.join(dest, 'tok')))
})

test('a title with path separators stays inside the token folder', async () => {
    const scratch = tempDir()
    const dest = tempDir()
    fs.writeFileSync(path.join(scratch, 'x'), 'v')
    const saved = await persistDownload('tok', path.join(scratch, 'x'), '../../escape.mp4', dest)
    assert.equal(path.dirname(saved), path.join(dest, 'tok'))
})

test('falls back to copy when rename crosses drives', async (t) => {
    const scratch = tempDir()
    const dest = tempDir()
    fs.writeFileSync(path.join(scratch, 'a.mp4'), 'video')
    t.mock.method(fs.promises, 'rename', async () => {
        throw Object.assign(new Error('cross-device link'), { code: 'EXDEV' })
    })

    const saved = await persistDownload('tok', path.join(scratch, 'a.mp4'), 'a.mp4', dest)
    assert.equal(fs.readFileSync(saved, 'utf8'), 'video')
    assert.ok(!fs.existsSync(path.join(scratch, 'a.mp4')))
})
