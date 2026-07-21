// Libraries
const express = require('express');
const { formatResponse } = require('../../../utils/response');
const { getStats, getCurrentDiskUsage } = require('../../../db/sqlite');

// Define express
const router = express.Router();
router.get('/stats', async (req, res) => {
    try {
        const stats = getStats();
        const onDisk = getCurrentDiskUsage();
        formatResponse(res, 200, { ...stats, currentFileCount: onDisk.count, currentBytesOnDisk: onDisk.bytes });
    } catch (ex) {
        console.error(ex);
        formatResponse(res, 500, 'Failed to fetch stats.');
    }
});

module.exports = router;
