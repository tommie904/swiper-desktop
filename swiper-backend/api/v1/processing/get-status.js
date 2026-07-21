// Libraries
const express = require('express');
const { formatResponse } = require('../../../utils/response');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { findStatus } = require('../../../db/sqlite');

// Define express
const router = express.Router();
router.get('/processing/status/:tokenId', async (req, res) => {
    const tokenId = req?.params?.tokenId
    try {
        const statusObject = findStatus(tokenId)

        if (statusObject) {
            formatResponse(res, StatusCodes.OK, statusObject)
        } else {
            formatResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
        }
    } catch (ex) {
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, ReasonPhrases.INTERNAL_SERVER_ERROR)
    }
});

module.exports = router;
