// Sends a finished download back to the client
const express = require('express');
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { formatResponse } = require('../../../utils/response');
const { findStatus, updateStatus } = require('../../../db/sqlite');
const { deleteStored } = require('../../../storage/local-storage');
const { cancelJob } = require('../../../queue/media-queue');

// Define express
const router = express.Router();
router.get('/processing/file/:tokenId', async (req, res) => {
    const tokenId = req?.params?.tokenId
    try {
        const statusObject = findStatus(tokenId)

        if (!statusObject || !statusObject.localFilePath || statusObject.expired) {
            return formatResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
        }

        res.download(statusObject.localFilePath, statusObject.fileName || undefined)
    } catch (ex) {
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, ReasonPhrases.INTERNAL_SERVER_ERROR)
    }
});

// Wipes the file off disk and marks the row expired
router.delete('/processing/file/:tokenId', async (req, res) => {
    const tokenId = req?.params?.tokenId
    try {
        const statusObject = findStatus(tokenId)

        if (!statusObject) {
            return formatResponse(res, StatusCodes.NOT_FOUND, ReasonPhrases.NOT_FOUND)
        }

        updateStatus(tokenId, { expired: true, expirationDate: new Date() })
        cancelJob(tokenId)
        await deleteStored([statusObject.localFilePath])

        formatResponse(res, StatusCodes.OK, { tokenId })
    } catch (ex) {
        formatResponse(res, StatusCodes.INTERNAL_SERVER_ERROR, ReasonPhrases.INTERNAL_SERVER_ERROR)
    }
});

module.exports = router;
