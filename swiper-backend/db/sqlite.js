// Tracks download status and stats locally
const path = require('node:path')
const fs = require('node:fs')
const Database = require('better-sqlite3')
const config = require('../config')

const dataDir = config.getUserDataDir()
fs.mkdirSync(dataDir, { recursive: true })

const db = new Database(path.join(dataDir, 'swiper.db'))
db.pragma('journal_mode = WAL')

db.exec(`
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
        fallback INTEGER DEFAULT 0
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
`)

// Old db files won't have these columns yet since they were added after the fact, bolt them on if missing
const existingColumns = db.prepare(`PRAGMA table_info(status)`).all().map((c) => c.name)
if (!existingColumns.includes('progress')) {
    db.exec(`ALTER TABLE status ADD COLUMN progress INTEGER`)
}
if (!existingColumns.includes('statusCode')) {
    db.exec(`ALTER TABLE status ADD COLUMN statusCode TEXT`)
}
if (!existingColumns.includes('fallback')) {
    db.exec(`ALTER TABLE status ADD COLUMN fallback INTEGER DEFAULT 0`)
}

// v0.2.0: auto delete is opt in now, clear the old 24h deadlines
if (db.pragma('user_version', { simple: true }) < 1) {
    db.exec(`UPDATE status SET expirationDate = NULL WHERE expired = 0 AND statusCode = 'COMPLETED'`)
    db.pragma('user_version = 1')
}

db.prepare(`
    INSERT OR IGNORE INTO stats (id, updatedAt) VALUES (1, ?)
`).run(new Date().toISOString())

const STATUS_COLUMNS = [
    'originalURL', 'downloadURL', 'expirationDate', 'expired', 'status', 'statusCode',
    'thumbnailUrl', 'mediaTitle', 'uploadDate', 'mediaLength', 'fileSize',
    'fileCodec', 'fileFormat', 'fileType', 'fileName', 'localFilePath', 'progress', 'fallback',
]

function rowToStatus(row) {
    if (!row) return null
    return { ...row, expired: !!row.expired, fallback: !!row.fallback }
}

function findStatus(tokenId) {
    return rowToStatus(db.prepare('SELECT * FROM status WHERE tokenId = ?').get(tokenId))
}

function insertStatus(entry) {
    db.prepare(`
        INSERT INTO status (tokenId, originalURL, downloadURL, expirationDate, expired, status, statusCode)
        VALUES (@tokenId, @originalURL, @downloadURL, @expirationDate, @expired, @status, @statusCode)
    `).run({
        tokenId: entry.tokenId,
        originalURL: entry.originalURL ?? null,
        downloadURL: entry.downloadURL ?? null,
        expirationDate: entry.expirationDate ?? null,
        expired: entry.expired ? 1 : 0,
        status: entry.status ?? null,
        statusCode: entry.statusCode ?? null,
    })
    return findStatus(entry.tokenId)
}

// Updates a status row with whatever fields you pass in
function updateStatus(tokenId, patch) {
    const keys = Object.keys(patch).filter((k) => STATUS_COLUMNS.includes(k))
    if (keys.length === 0) return findStatus(tokenId)

    const setClause = keys.map((k) => `${k} = @${k}`).join(', ')
    const params = { tokenId }
    for (const key of keys) {
        let value = patch[key]
        if (key === 'expired' || key === 'fallback') value = value ? 1 : 0
        if (value instanceof Date) value = value.toISOString()
        params[key] = value ?? null
    }

    db.prepare(`UPDATE status SET ${setClause} WHERE tokenId = @tokenId`).run(params)
    return findStatus(tokenId)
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

// Adds a finished download to the running stats totals
function recordDownloadStats(fileSize) {
    const stats = getStats()
    const today = new Date().toISOString().slice(0, 10)
    const hour = String(new Date().getHours())

    const newTotal = stats.totalDownloads + 1
    const newBytes = stats.totalBytesDownloaded + Number(fileSize || 0)
    stats.downloadsByDay[today] = (stats.downloadsByDay[today] || 0) + 1
    stats.downloadsByHour[hour] = (stats.downloadsByHour[hour] || 0) + 1

    db.prepare(`
        UPDATE stats SET
            totalDownloads = ?,
            totalBytesDownloaded = ?,
            averageBytesPerDownload = ?,
            downloadsByDay = ?,
            downloadsByHour = ?,
            updatedAt = ?
        WHERE id = 1
    `).run(
        newTotal,
        newBytes,
        newBytes / newTotal,
        JSON.stringify(stats.downloadsByDay),
        JSON.stringify(stats.downloadsByHour),
        new Date().toISOString(),
    )
}

// How much space downloads are using right now, unlike totalBytesDownloaded this goes down once cleanup deletes stuff
function getCurrentDiskUsage() {
    const row = db.prepare(`
        SELECT COUNT(*) AS count, COALESCE(SUM(fileSize), 0) AS bytes
        FROM status WHERE expired = 0 AND localFilePath IS NOT NULL
    `).get()
    return { count: row.count, bytes: row.bytes }
}

// Downloads that are past their expiration date and not marked expired yet
function findExpirable() {
    const now = new Date().toISOString()
    return db.prepare(`
        SELECT tokenId, localFilePath FROM status
        WHERE expired = 0 AND expirationDate IS NOT NULL AND expirationDate < ?
    `).all(now)
}

module.exports = {
    db,
    findStatus,
    insertStatus,
    updateStatus,
    getStats,
    recordDownloadStats,
    getCurrentDiskUsage,
    findExpirable,
}
