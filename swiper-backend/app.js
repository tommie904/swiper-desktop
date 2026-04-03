// Variables
const PORT = 2900

// Environment variables (must be first so all modules see the values)
require('dotenv').config()

// Libraries
const { StatusCodes } = require('http-status-codes');
const { formatResponse } = require('./utils/response');
const { run } = require('./utils/mongodb');
const toobusy = require('toobusy-js'),
    express = require('express'),
    bodyParser = require('body-parser'),
    logger = require('pino')();
    cors = require('cors')

// CORS 
const corsOptions = {
    origin: 'http://localhost:3000/',
    credentials: true,
    optionSuccessStatus: 200
}

// Define express
var app = express();

// CORS
app.use(cors())

// Parsing json
app.use(bodyParser.json({ type: 'application/json' }))

// Parsing urlencoded data
app.use(bodyParser.urlencoded({
    extended: true
  }));

// Middleware which blocks requests when we're too busy
app.use(function (req, res, next) {
    if (toobusy()) {
        formatResponse(res, StatusCodes.TOO_MANY_REQUESTS, "The server is too busy at the moment, please try again later.")
    } else {
        next();
    }
});

// Define routes
app.use('/api/v1', require('./api/v1/processing/get-stats'));
app.use('/api/v1', require('./api/v1/processing/get-status'));
app.use('/api/v1', require('./api/v1/processing/post-processing-request'));

// Define port for the server
var server = app.listen(PORT, async () => {
    await run().catch(console.dir);
    logger.info(`swiper-backend started on port ${PORT}`)
})

// Catch any promise rejection that wasn't handled locally — prevents Node from crashing the process
process.on('unhandledRejection', (reason, promise) => {
    logger.error({ reason, promise }, 'unhandledRejection — a promise rejected without a catch');
});

// Catch any synchronous throw that escaped all try/catch blocks
process.on('uncaughtException', (err) => {
    logger.error(err, 'uncaughtException — recovering and continuing');
});

// Exit event 
process.on('SIGINT', function () {
    logger.info('closing server')
    server.close();
    // calling .shutdown allows your process to exit normally
    toobusy.shutdown();
    process.exit();
});