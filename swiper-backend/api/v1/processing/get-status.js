// Libraries
const express = require('express');
const bodyParser = require('body-parser');

// Define objects
const { StatusModel, StatsModel } = require('../../../objects/schemas');
const { formatResponse } = require('../../../utils/response');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { getCachedStatus, setCachedStatus } = require('../../../utils/redis');

// Define express
var app = express();
const router = express.Router();
router.get('/processing/status/:tokenId', async (req, res) => {
    const tokenId = req?.params?.tokenId
    try {
        // Check Redis cache first
        const cached = await getCachedStatus(tokenId)
        if (cached) return formatResponse(res, StatusCodes.OK, cached)

            // Get the model
            const statusObject = await StatusModel.findOne({ tokenId: tokenId })

        if (statusObject) {
            // Cache when found
            await setCachedStatus(tokenId, statusObject)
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