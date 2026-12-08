// simple queue
const config = require('../config')

function createQueue(concurrency = config.QUEUE_CONCURRENCY) {
    const pending = []
    const active = new Set()
    let handler = null
    let failHandler = null

    function runNext() {
        if (active.size >= concurrency) return
        const job = pending.shift()
        if (!job) return

        active.add(job)
        Promise.resolve()
            .then(() => handler(job))
            .catch((err) => {
                if (failHandler) failHandler(job, err)
            })
            .finally(() => {
                active.delete(job)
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
        // anything queued or running
        get busy() {
            return pending.length > 0 || active.size > 0
        },
        add(data) {
            pending.push({ data, controller: new AbortController() })
            runNext()
        },
        // Drops matching jobs that haven't started yet and aborts the ones already running,
        // the handler gets the abort through job.controller.signal
        cancel(matchFn) {
            let dropped = 0
            for (let i = pending.length - 1; i >= 0; i--) {
                if (!matchFn(pending[i].data)) continue
                const [job] = pending.splice(i, 1)
                job.controller.abort()
                dropped++
            }

            let aborted = 0
            for (const job of active) {
                if (!matchFn(job.data)) continue
                job.controller.abort()
                aborted++
            }

            return { dropped, aborted }
        },
    }
}

module.exports = { createQueue }
