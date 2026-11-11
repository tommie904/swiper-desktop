const test = require('node:test')
const assert = require('node:assert/strict')
const { createQueue } = require('../queue/queue')

const tick = () => new Promise((r) => setImmediate(r))

test('runs jobs one at a time in order', async () => {
    const queue = createQueue(1)
    const order = []
    let running = 0
    queue.process(async (job) => {
        running++
        assert.equal(running, 1)
        await tick()
        order.push(job.data.id)
        running--
    })
    for (const id of [1, 2, 3]) queue.add({ id })
    assert.equal(queue.busy, true)
    while (queue.busy) await tick()
    assert.deepEqual(order, [1, 2, 3])
})

test('cancel drops pending jobs and aborts the running one', async () => {
    const queue = createQueue(1)
    const started = []
    const failed = []
    queue.process((job) => {
        started.push(job.data.id)
        return new Promise((resolve, reject) => {
            job.controller.signal.addEventListener('abort', () => reject(Object.assign(new Error('x'), { name: 'CancelledError' })))
        })
    })
    queue.onFailed((job, err) => failed.push([job.data.id, err.name]))
    queue.add({ id: 'a' })
    queue.add({ id: 'b' })
    await tick()

    assert.deepEqual(queue.cancel((d) => d.id === 'b'), { dropped: 1, aborted: 0 })
    assert.deepEqual(queue.cancel((d) => d.id === 'a'), { dropped: 0, aborted: 1 })
    while (queue.busy) await tick()
    assert.deepEqual(started, ['a'])
    assert.deepEqual(failed, [['a', 'CancelledError']])
})
