// Libraries
const express = require('express');
const bodyParser = require('body-parser');

// Define objects
const { StatusModel, StatsModel } = require('../../../objects/schemas');
const { formatResponse } = require('../../../utils/response');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');

// Define express
var app = express();
const router = express.Router();
router.get('/processing/status/:tokenId', async (req, res) => {
    const tokenId = req?.params?.tokenId
    try {
        // Fetch from MongoDB and return the JSON associated with the tokenId

        // Get model
        const statusObject = await StatusModel.findOne({ tokenId: tokenId })

        // Validate
        if (statusObject) {
            formatResponse(res, StatusCodes.OK, statusObject)
        } else {
            formatResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
        }

    } catch (ex) {
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, ReasonPhrases.INTERNAL_SERVER_ERROR)
    }
});

// Define version
app.use('/v1', router);

module.exports = router;