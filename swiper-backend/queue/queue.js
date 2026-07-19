// simple queue
const config = require('../config')

function createQueue(concurrency = config.QUEUE_CONCURRENCY) {
    const pending = []
    let active = 0
    let handler = null
    let failHandler = null

    function runNext() {
        if (active >= concurrency) return
        const job = pending.shift()
        if (!job) return

        active++
        Promise.resolve()
            .then(() => handler(job))
            .catch((err) => {
                if (failHandler) failHandler(job, err)
            })
            .finally(() => {
                active--
                runNext()
            })
    }

    return {
        process(fn) {
            handler = fn
        },
        onFailed(fn) {
            failHandler = fn
        },
        add(data) {
            pending.push({ data })
            runNext()
        },
    }
}

module.exports = { createQueue }
