const ProcessingPhrases = {
    QUEUED: "File is currently in queue.",
    PROCESSING: "File is currently being processed.",
    DOWNLOADING: "File is currently being downloaded.",
    CONVERTING: "File is currently being converted.",
    COMPLETED: "File has been processed successfully.",
    FAILED: "File couldn't be processed.",
}

// Same keys as ProcessingPhrases, short codes so the frontend isn't parsing English sentences
const ProcessingCodes = {
    QUEUED: 'QUEUED',
    PROCESSING: 'PROCESSING',
    DOWNLOADING: 'DOWNLOADING',
    CONVERTING: 'CONVERTING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
}

module.exports = {ProcessingPhrases, ProcessingCodes}