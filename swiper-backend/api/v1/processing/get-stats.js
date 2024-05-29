// Libraries
const express = require('express');
const bodyParser = require('body-parser');
const { formatResponse } = require('../../../utils/response');
const { dlpDownload } = require('../../../utils/yt-dlp');
const { generateUUID } = require('../../../utils/random');

// Define express
var app = express();
const router = express.Router();
router.get('/stats', (req, res) => {
    // Use mongoDB and other services to return a JSON response of stats
    // Total amount of space downloaded, videos downloaded in total, videos completed, videos processing
    formatResponse(res, 200, 'yoooo')
});

// Define version
app.use('/v1', router);

module.exports = router ;