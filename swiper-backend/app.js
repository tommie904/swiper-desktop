// Environment variables (must be first so all modules see the values)
require('dotenv').config()

// Libraries
const { startCleanupSchedule, stopCleanupSchedule } = require('./cleanup');
const config = require('./config');
const path = require('node:path');
const express = require('express');
const bodyParser = require('body-parser');
const logger = require('pino')();
const cors = require('cors');

// Where the built frontend lives, different path once packaged
const FRONTEND_DIR = config.isPackaged
    ? path.join(process.resourcesPath, 'frontend')
    : path.join(__dirname, '..', 'swiper-frontend', 'out')

// Build the express app (routes + middleware), without starting it
function createApp() {
    const app = express();

    // CORS
    app.use(cors())

    // Parsing json
    app.use(bodyParser.json({ type: 'application/json' }))

    // Parsing urlencoded data
    app.use(bodyParser.urlencoded({
        extended: true
    }));

    // Define routes
    app.use('/api/v1', require('./api/v1/processing/get-stats'));
    app.use('/api/v1', require('./api/v1/processing/get-status'));
    app.use('/api/v1', require('./api/v1/processing/get-file'));
    app.use('/api/v1', require('./api/v1/processing/post-processing-request'));

    // Serve the built frontend from here too so electron just loads one url.
    // Next also makes a folder with the same name as each page, so we have
    // to check for the .html file first or express tries to serve the folder
    app.get('*', (req, res, next) => {
        const routePath = req.path === '/' ? 'index' : req.path.replace(/^\/|\/$/g, '')
        res.sendFile(path.join(FRONTEND_DIR, `${routePath}.html`), (err) => {
            if (err) next()
        })
    })
    app.use(express.static(FRONTEND_DIR))

    return app;
}

let server = null

// Starts the server, just returns it if it's already running
async function startServer(port = 2900) {
    if (server) return server

    const app = createApp()
    startCleanupSchedule()

    return new Promise((resolve, reject) => {
        server = app.listen(port, () => {
            logger.info(`swiper-backend started on port ${port}`)
            resolve(server)
        })
        server.on('error', reject)
    })
}

// Stops the server
function stopServer() {
    return new Promise((resolve) => {
        stopCleanupSchedule()
        if (!server) return resolve()
        server.close(() => {
            server = null
            resolve()
        })
    })
}

// Catch any promise rejection that wasn't handled locally — prevents Node from crashing the process
process.on('unhandledRejection', (reason, promise) => {
    logger.error({ reason, promise }, 'unhandledRejection — a promise rejected without a catch');
});

// Catch any synchronous throw that escaped all try/catch blocks
process.on('uncaughtException', (err) => {
    logger.error(err, 'uncaughtException — recovering and continuing');
});

module.exports = { createApp, startServer, stopServer }

// Lets this run with plain "node app.js" too, without electron
if (require.main === module) {
    startServer(process.env.PORT || 2900)

    process.on('SIGINT', async () => {
        logger.info('closing server')
        await stopServer()
        process.exit();
    });
}
