// Environment variables (must be first so all modules see the values)
require('dotenv').config()

// Libraries
const { startCleanupSchedule, stopCleanupSchedule } = require('./cleanup');
const config = require('./config');
const path = require('node:path');
const express = require('express');
const bodyParser = require('body-parser');
const logger = require('pino')();

// Where the built frontend lives, different path once packaged
const FRONTEND_DIR = config.isPackaged
    ? path.join(process.resourcesPath, 'frontend')
    : path.join(__dirname, '..', 'swiper-frontend', 'out')

// Inline script/style is needed by Next's static export; favicons come from DuckDuckGo
const CSP = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://icons.duckduckgo.com",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join('; ')

// Only our own window may talk to the API: blocks DNS rebinding and cross-site requests
function localOnly(req, res, next) {
    const port = req.socket.localPort
    const allowedHosts = [`localhost:${port}`, `127.0.0.1:${port}`]
    if (!allowedHosts.includes(req.headers.host)) return res.status(403).end()

    const origin = req.headers.origin
    if (origin && !allowedHosts.some((h) => origin === `http://${h}`)) return res.status(403).end()

    next()
}

// Build the express app (routes + middleware), without starting it
function createApp() {
    const app = express();

    app.use(localOnly)
    app.use((req, res, next) => {
        res.setHeader('Content-Security-Policy', CSP)
        res.setHeader('X-Content-Type-Options', 'nosniff')
        next()
    })

    // JSON only; form-encoded bodies would let any website post here as a simple request
    app.use(bodyParser.json({ type: 'application/json' }))

    // Define routes
    app.use('/api/v1', require('./api/v1/processing/get-stats'));
    app.use('/api/v1', require('./api/v1/processing/get-status'));
    app.use('/api/v1', require('./api/v1/processing/get-file'));
    app.use('/api/v1', require('./api/v1/processing/post-processing-request'));

    // serve the built frontend so electron loads one url. static assets first, then an
    // .html fallback per route (next emits a dir per page, so the file has to win)
    app.use(express.static(FRONTEND_DIR))
    app.get('*', (req, res, next) => {
        const routePath = req.path === '/' ? 'index' : req.path.replace(/^\/|\/$/g, '')
        res.sendFile(path.join(FRONTEND_DIR, `${routePath}.html`), (err) => {
            if (err) next()
        })
    })

    return app;
}

let server = null

// Starts the server, just returns it if it's already running
async function startServer(port = 2900) {
    if (server) return server

    const app = createApp()
    startCleanupSchedule()

    return new Promise((resolve, reject) => {
        // Loopback only, so the API isn't reachable from the LAN
        server = app.listen(port, '127.0.0.1', () => {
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
    startServer(config.PORT)

    process.on('SIGINT', async () => {
        logger.info('closing server')
        await stopServer()
        process.exit();
    });
}
