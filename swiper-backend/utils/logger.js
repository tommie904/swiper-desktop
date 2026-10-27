// also writes <logs>/main.log in electron, packaged app has no visible stdout
const pino = require('pino')
const config = require('../config')

function createLogger() {
    const logFile = config.getLogFile()
    if (!logFile) return pino()

    return pino({}, pino.multistream([
        { stream: process.stdout },
        { stream: pino.destination({ dest: logFile, mkdir: true, sync: true }) },
    ]))
}

module.exports = createLogger()
