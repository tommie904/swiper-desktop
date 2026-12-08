// deletes downloads past their auto delete date (opt in), runs on a timer
const { findExpirable, markExpired } = require('./db/sqlite')
const { deleteStored } = require('./storage/local-storage')
const config = require('./config')
const logger = require('./utils/logger')

async function sweepExpired() {
    const expirable = findExpirable()
    if (expirable.length === 0) return

    await deleteStored(expirable.map((row) => row.localFilePath))
    markExpired(expirable.map((row) => row.tokenId))
}

let interval = null

function startCleanupSchedule() {
    if (interval) return
    sweepExpired().catch((err) => logger.error(err, 'initial cleanup sweep failed'))
    interval = setInterval(() => {
        sweepExpired().catch((err) => logger.error(err, 'cleanup sweep failed'))
    }, config.CLEANUP_INTERVAL_MS)
    interval.unref?.()
}

function stopCleanupSchedule() {
    if (interval) clearInterval(interval)
    interval = null
}

module.exports = { sweepExpired, startCleanupSchedule, stopCleanupSchedule }
