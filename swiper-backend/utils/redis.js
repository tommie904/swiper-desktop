const Redis = require('ioredis')
require('dotenv').config()

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    lazyConnect: true,
    enableOfflineQueue: false, // drop commands instead of queuing if disconnected
})

const STATUS_TTL = 60 // cache ttl in seconds

redis.on('error', (err) => {
    // Log but don't crash — Redis is a cache, not required for correctness
    console.error('Redis error:', err.message)
})

async function getCachedStatus(tokenId) {
    try {
        const raw = await redis.get(`status:${tokenId}`)
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

async function setCachedStatus(tokenId, data) {
    try {
        await redis.set(`status:${tokenId}`, JSON.stringify(data), 'EX', STATUS_TTL)
    } catch {}
}

async function invalidateCachedStatus(tokenId) {
    try {
        await redis.del(`status:${tokenId}`)
    } catch {}
}

module.exports = { redis, getCachedStatus, setCachedStatus, invalidateCachedStatus }
