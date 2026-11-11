// the download queue, shared by the routes, the updater and electron-main
const { createQueue } = require('./queue')

const mediaQueue = createQueue()

// drops a queued job or aborts a running one
const cancelJob = (tokenId) => mediaQueue.cancel((data) => data.tokenId === tokenId)
const cancelAllJobs = () => mediaQueue.cancel(() => true)

module.exports = { mediaQueue, cancelJob, cancelAllJobs }
