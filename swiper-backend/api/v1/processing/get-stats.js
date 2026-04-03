// Libraries
const express = require('express');
const bodyParser = require('body-parser');
const { formatResponse } = require('../../../utils/response');
const { dlpDownload } = require('../../../utils/yt-dlp');
const { generateUUID } = require('../../../utils/random');
const { StatsModel } = require('../../../objects/schemas');

// Define express
var app = express();
const router = express.Router();
router.get('/stats', async (req, res) => {
    try {
        let stats = await StatsModel.findOne();
        if (!stats) stats = new StatsModel();
        formatResponse(res, 200, stats);
    } catch (ex) {
        console.error(ex);
        formatResponse(res, 500, 'Failed to fetch stats.');
    }
});

// Define version
app.use('/v1', router);

module.exports = router ;