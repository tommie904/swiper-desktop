// Variables
const PORT = 2900

// Libraries
const { slowDown } = require('express-slow-down')
const { query } = require('express-validator');
const { StatusCodes } = require('http-status-codes');
const { formatResponse } = require('./utils/response');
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

// Environment variables
require('dotenv').config()
const MONGO_CONNECTION = process.env.MONGO_CONNECTION_STRING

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
var server = app.listen(PORT, () => {
    logger.info(`swiper-backend started on port ${PORT}`)
})

// Exit event 
process.on('SIGINT', function () {
    logger.info('closing server')
    server.close();
    // calling .shutdown allows your process to exit normally
    toobusy.shutdown();
    process.exit();
});