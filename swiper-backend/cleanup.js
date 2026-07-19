// Deletes downloads once they've expired, runs on a timer
const { db, findExpirable } = require('./db/sqlite')
const { deleteStored } = require('./storage/local-storage')
const config = require('./config')

async function sweepExpired() {
    const expirable = findExpirable()
    if (expirable.length === 0) return

    await deleteStored(expirable.map((row) => row.localFilePath))

    const markExpired = db.prepare('UPDATE status SET expired = 1 WHERE tokenId = ?')
    for (const row of expirable) markExpired.run(row.tokenId)
}

let interval = null

function startCleanupSchedule() {
    if (interval) return
    sweepExpired().catch((err) => console.error('Initial cleanup sweep failed:', err))
    interval = setInterval(() => {
        sweepExpired().catch((err) => console.error('Cleanup sweep failed:', err))
    }, config.CLEANUP_INTERVAL_MS)
    interval.unref?.()
}

function stopCleanupSchedule() {
    if (interval) clearInterval(interval)
    interval = null
}

module.exports = { sweepExpired, startCleanupSchedule, stopCleanupSchedule }
