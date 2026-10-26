// also writes <logs>/main.log in electron, packaged app has no visible stdout
const pino = require('pino')
const config = require('../config')

// no hostname, users paste these lines into public issues
const options = { base: { pid: process.pid } }

function createLogger() {
    const logFile = config.getLogFile()
    if (!logFile) return pino(options)

    return pino(options, pino.multistream([
        { stream: process.stdout },
        { stream: pino.destination({ dest: logFile, mkdir: true, sync: true }) },
    ]))
}

module.exports = createLogger()
