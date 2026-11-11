// download status and stats, stored locally
const path = require('node:path')
const fs = require('node:fs')
const Database = require('better-sqlite3')
const config = require('../config')

const SCHEMA = `
    CREATE TABLE IF NOT EXISTS status (
        tokenId TEXT PRIMARY KEY,
        originalURL TEXT,
        downloadURL TEXT,
        expirationDate TEXT,
        expired INTEGER DEFAULT 0,
        status TEXT,
        thumbnailUrl TEXT,
        mediaTitle TEXT,
        uploadDate TEXT,
        mediaLength REAL,
        fileSize REAL,
        fileCodec TEXT,
        fileFormat TEXT,
        fileType TEXT,
        fileName TEXT,
        localFilePath TEXT,
        progress INTEGER,
        statusCode TEXT,
        fallback INTEGER DEFAULT 0,
        private INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS stats (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        totalDownloads INTEGER NOT NULL DEFAULT 0,
        totalBytesDownloaded REAL NOT NULL DEFAULT 0,
        averageBytesPerDownload REAL NOT NULL DEFAULT 0,
        downloadsByDay TEXT NOT NULL DEFAULT '{}',
        downloadsByHour TEXT NOT NULL DEFAULT '{}',
        updatedAt TEXT
    );
`

// columns added after the first release, bolted onto old db files
const ADDED_COLUMNS = {
    progress: 'INTEGER',
    statusCode: 'TEXT',
    fallback: 'INTEGER DEFAULT 0',
    private: 'INTEGER DEFAULT 0',
}

// user_version steps, each runs once
const MIGRATIONS = [
    // v1 (0.2.0): auto delete is opt in now, clear the old 24h deadlines
    (db) => db.exec(`UPDATE status SET expirationDate = NULL WHERE expired = 0 AND statusCode = 'COMPLETED'`),
]

const STATUS_COLUMNS = [
    'originalURL', 'downloadURL', 'expirationDate', 'expired', 'status', 'statusCode',
    'thumbnailUrl', 'mediaTitle', 'uploadDate', 'mediaLength', 'fileSize',
    'fileCodec', 'fileFormat', 'fileType', 'fileName', 'localFilePath', 'progress', 'fallback', 'private',
]
const BOOLEAN_COLUMNS = new Set(['expired', 'fallback', 'private'])
const UNFINISHED_CODES = ['QUEUED', 'PROCESSING', 'DOWNLOADING', 'CONVERTING']

function toColumnValue(key, value) {
    if (BOOLEAN_COLUMNS.has(key)) return value ? 1 : 0
    if (value instanceof Date) return value.toISOString()
    return value ?? null
}

function migrate(db) {
    db.exec(SCHEMA)
    const existing = db.prepare('PRAGMA table_info(status)').all().map((c) => c.name)
    for (const [name, type] of Object.entries(ADDED_COLUMNS)) {
        if (!existing.includes(name)) db.exec(`ALTER TABLE status ADD COLUMN ${name} ${type}`)
    }

    const version = db.pragma('user_version', { simple: true })
    for (let v = version; v < MIGRATIONS.length; v++) {
        MIGRATIONS[v](db)
        db.pragma(`user_version = ${v + 1}`)
    }

    db.prepare('INSERT OR IGNORE INTO stats (id, updatedAt) VALUES (1, ?)').run(new Date().toISOString())
}

function rowToStatus(row) {
    if (!row) return null
    return { ...row, expired: !!row.expired, fallback: !!row.fallback, private: !!row.private }
}

// file path or ':memory:'
function openDb(file) {
    const db = new Database(file)
    db.pragma('journal_mode = WAL')
    migrate(db)

    function findStatus(tokenId) {
        return rowToStatus(db.prepare('SELECT * FROM status WHERE tokenId = ?').get(tokenId))
    }

    function insertStatus(entry) {
        db.prepare(`
            INSERT INTO status (tokenId, originalURL, downloadURL, expirationDate, expired, status, statusCode, private)
            VALUES (@tokenId, @originalURL, @downloadURL, @expirationDate, @expired, @status, @statusCode, @private)
        `).run({
            tokenId: entry.tokenId,
            originalURL: toColumnValue('originalURL', entry.originalURL),
            downloadURL: toColumnValue('downloadURL', entry.downloadURL),
            expirationDate: toColumnValue('expirationDate', entry.expirationDate),
            expired: toColumnValue('expired', entry.expired),
            status: toColumnValue('status', entry.status),
            statusCode: toColumnValue('statusCode', entry.statusCode),
            private: toColumnValue('private', entry.private),
        })
    }

    // sets whichever known columns the patch has
    function updateStatus(tokenId, patch) {
        const keys = Object.keys(patch).filter((k) => STATUS_COLUMNS.includes(k))
        if (keys.length === 0) return

        const params = { tokenId }
        for (const key of keys) params[key] = toColumnValue(key, patch[key])
        const setClause = keys.map((k) => `${k} = @${k}`).join(', ')
        db.prepare(`UPDATE status SET ${setClause} WHERE tokenId = @tokenId`).run(params)
    }

    // jobs only live in memory, anything unfinished at startup was cut off by a quit or crash
    function failInterruptedJobs() {
        const placeholders = UNFINISHED_CODES.map(() => '?').join(', ')
        return db.prepare(`
            UPDATE status SET status = ?, statusCode = 'FAILED', expired = 1, expirationDate = ?
            WHERE statusCode IN (${placeholders})
        `).run('Interrupted when Swiper closed.', new Date().toISOString(), ...UNFINISHED_CODES).changes
    }

    // private downloads keep their path only for the session they ran in
    function scrubPrivateJobs() {
        return db.prepare(`
            UPDATE status SET localFilePath = NULL, fileName = NULL, mediaTitle = NULL, originalURL = NULL
            WHERE private = 1 AND (localFilePath IS NOT NULL OR fileName IS NOT NULL)
        `).run().changes
    }

    function getStats() {
        const row = db.prepare('SELECT * FROM stats WHERE id = 1').get()
        if (!row) return null
        return {
            totalDownloads: row.totalDownloads,
            totalBytesDownloaded: row.totalBytesDownloaded,
            averageBytesPerDownload: row.averageBytesPerDownload,
            downloadsByDay: JSON.parse(row.downloadsByDay || '{}'),
            downloadsByHour: JSON.parse(row.downloadsByHour || '{}'),
            updatedAt: row.updatedAt,
        }
    }

    // adds a finished download to the running totals
    function recordDownloadStats(fileSize, now = new Date()) {
        const stats = getStats()
        const today = now.toISOString().slice(0, 10)
        const hour = String(now.getHours())

        const newTotal = stats.totalDownloads + 1
        const newBytes = stats.totalBytesDownloaded + Number(fileSize || 0)
        stats.downloadsByDay[today] = (stats.downloadsByDay[today] || 0) + 1
        stats.downloadsByHour[hour] = (stats.downloadsByHour[hour] || 0) + 1

        db.prepare(`
            UPDATE stats SET totalDownloads = ?, totalBytesDownloaded = ?, averageBytesPerDownload = ?,
                downloadsByDay = ?, downloadsByHour = ?, updatedAt = ?
            WHERE id = 1
        `).run(newTotal, newBytes, newBytes / newTotal, JSON.stringify(stats.downloadsByDay),
            JSON.stringify(stats.downloadsByHour), now.toISOString())
    }

    // space downloads use right now, goes down once cleanup deletes things
    function getCurrentDiskUsage() {
        const row = db.prepare(`
            SELECT COUNT(*) AS count, COALESCE(SUM(fileSize), 0) AS bytes
            FROM status WHERE expired = 0 AND localFilePath IS NOT NULL
        `).get()
        return { count: row.count, bytes: row.bytes }
    }

    // past their auto delete date and not marked expired yet
    function findExpirable(now = new Date()) {
        return db.prepare(`
            SELECT tokenId, localFilePath FROM status
            WHERE expired = 0 AND expirationDate IS NOT NULL AND expirationDate < ?
        `).all(now.toISOString())
    }

    function markExpired(tokenIds) {
        const mark = db.prepare('UPDATE status SET expired = 1 WHERE tokenId = ?')
        db.transaction((ids) => ids.forEach((id) => mark.run(id)))(tokenIds)
    }

    return {
        db,
        findStatus,
        insertStatus,
        updateStatus,
        failInterruptedJobs,
        scrubPrivateJobs,
        getStats,
        recordDownloadStats,
        getCurrentDiskUsage,
        findExpirable,
        markExpired,
        close: () => db.close(),
    }
}

const dataDir = config.getUserDataDir()
fs.mkdirSync(dataDir, { recursive: true })

module.exports = { openDb, ...openDb(path.join(dataDir, 'swiper.db')) }
