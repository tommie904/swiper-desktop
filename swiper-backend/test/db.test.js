const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Database = require('better-sqlite3')
const { openDb } = require('../db/sqlite')

const fresh = () => openDb(':memory:')

test('insert and find a status row', () => {
    const store = fresh()
    store.insertStatus({ tokenId: 't1', originalURL: 'https://a.b', expired: false, status: 'queued', statusCode: 'QUEUED', private: true })
    const row = store.findStatus('t1')
    assert.equal(row.originalURL, 'https://a.b')
    assert.equal(row.expired, false)
    assert.equal(row.private, true)
    assert.equal(store.findStatus('missing'), null)
})

test('updateStatus ignores unknown columns and converts bools and dates', () => {
    const store = fresh()
    store.insertStatus({ tokenId: 't1' })
    const when = new Date('2030-01-02T03:04:05.000Z')
    store.updateStatus('t1', { expired: true, fallback: 1, expirationDate: when, progress: 40, tokenId: 'hijack', bogus: 'x' })
    const row = store.findStatus('t1')
    assert.equal(row.expired, true)
    assert.equal(row.fallback, true)
    assert.equal(row.expirationDate, when.toISOString())
    assert.equal(row.progress, 40)
    assert.equal(store.findStatus('hijack'), null)
})

test('failInterruptedJobs fails only unfinished rows', () => {
    const store = fresh()
    for (const code of ['QUEUED', 'DOWNLOADING', 'CONVERTING', 'COMPLETED', 'FAILED']) {
        store.insertStatus({ tokenId: code, statusCode: code })
    }
    assert.equal(store.failInterruptedJobs(), 3)
    assert.equal(store.findStatus('DOWNLOADING').statusCode, 'FAILED')
    assert.equal(store.findStatus('DOWNLOADING').expired, true)
    assert.equal(store.findStatus('COMPLETED').statusCode, 'COMPLETED')
})

test('scrubPrivateJobs clears private paths and titles only', () => {
    const store = fresh()
    store.insertStatus({ tokenId: 'p', private: true })
    store.insertStatus({ tokenId: 'n' })
    for (const tokenId of ['p', 'n']) store.updateStatus(tokenId, { localFilePath: '/x/y.mp4', fileName: 'y.mp4', mediaTitle: 'y' })
    store.scrubPrivateJobs()
    assert.equal(store.findStatus('p').localFilePath, null)
    assert.equal(store.findStatus('p').mediaTitle, null)
    assert.equal(store.findStatus('n').localFilePath, '/x/y.mp4')
})

test('findExpirable, markExpired and disk usage', () => {
    const store = fresh()
    store.insertStatus({ tokenId: 'old', expirationDate: new Date('2020-01-01') })
    store.insertStatus({ tokenId: 'new', expirationDate: new Date('2999-01-01') })
    store.insertStatus({ tokenId: 'never' })
    for (const tokenId of ['old', 'new', 'never']) store.updateStatus(tokenId, { localFilePath: `/d/${tokenId}`, fileSize: 10 })

    assert.deepEqual(store.findExpirable().map((r) => r.tokenId), ['old'])
    assert.deepEqual(store.getCurrentDiskUsage(), { count: 3, bytes: 30 })
    store.markExpired(['old'])
    assert.deepEqual(store.findExpirable(), [])
    assert.deepEqual(store.getCurrentDiskUsage(), { count: 2, bytes: 20 })
})

test('recordDownloadStats keeps running totals', () => {
    const store = fresh()
    const now = new Date('2030-05-06T07:08:09Z')
    store.recordDownloadStats(100, now)
    store.recordDownloadStats(300, now)
    const stats = store.getStats()
    assert.equal(stats.totalDownloads, 2)
    assert.equal(stats.totalBytesDownloaded, 400)
    assert.equal(stats.averageBytesPerDownload, 200)
    assert.equal(stats.downloadsByDay['2030-05-06'], 2)
    assert.equal(stats.downloadsByHour[String(now.getHours())], 2)
})

test('opening a pre 0.2.0 db adds columns and runs migrations', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-db-')), 'old.db')
    const legacy = new Database(file)
    legacy.exec(`CREATE TABLE status (tokenId TEXT PRIMARY KEY, originalURL TEXT, downloadURL TEXT, expirationDate TEXT,
        expired INTEGER DEFAULT 0, status TEXT, thumbnailUrl TEXT, mediaTitle TEXT, uploadDate TEXT, mediaLength REAL,
        fileSize REAL, fileCodec TEXT, fileFormat TEXT, fileType TEXT, fileName TEXT, localFilePath TEXT)`)
    legacy.prepare(`INSERT INTO status (tokenId, expirationDate, expired) VALUES ('a', '2020-01-01T00:00:00.000Z', 0)`).run()
    legacy.close()

    // statusCode didn't exist yet, so the v1 migration leaves this row alone
    const store = openDb(file)
    assert.equal(store.db.pragma('user_version', { simple: true }), 1)
    const columns = store.db.prepare('PRAGMA table_info(status)').all().map((c) => c.name)
    for (const name of ['progress', 'statusCode', 'fallback', 'private']) assert.ok(columns.includes(name), name)
    assert.equal(store.findStatus('a').private, false)
    store.close()

    // reopening is a no-op
    openDb(file).close()
    fs.rmSync(path.dirname(file), { recursive: true, force: true })
})
