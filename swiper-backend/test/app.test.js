const test = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { createApp } = require('../app')
const { processSchema } = require('../api/v1/processing/post-processing-request')

let server
let port

test.before(async () => {
    server = createApp().listen(0, '127.0.0.1')
    await new Promise((r) => server.once('listening', r))
    port = server.address().port
})

test.after(() => new Promise((r) => server.close(r)))

function get(path, headers = {}) {
    return new Promise((resolve, reject) => {
        http.get({ host: '127.0.0.1', port, path, headers: { host: `localhost:${port}`, ...headers } }, (res) => {
            res.resume()
            resolve(res.statusCode)
        }).on('error', reject)
    })
}

test('our own window gets through', async () => {
    assert.equal(await get('/api/v1/stats'), 200)
    assert.equal(await get('/api/v1/stats', { origin: `http://localhost:${port}`, 'sec-fetch-site': 'same-origin' }), 200)
})

test('dns rebinding, other origins and cross-site requests are refused', async () => {
    assert.equal(await get('/api/v1/stats', { host: `evil.example:${port}` }), 403)
    assert.equal(await get('/api/v1/stats', { origin: 'https://evil.example' }), 403)
    assert.equal(await get('/api/v1/stats', { 'sec-fetch-site': 'cross-site' }), 403)
    assert.equal(await get('/api/v1/stats', { 'sec-fetch-site': 'same-site' }), 403)
})

test('responses carry a csp', async () => {
    const csp = await new Promise((resolve) => {
        http.get({ host: '127.0.0.1', port, path: '/api/v1/stats', headers: { host: `localhost:${port}` } }, (res) => {
            res.resume()
            resolve(res.headers['content-security-policy'])
        })
    })
    assert.match(csp, /default-src 'self'/)
    assert.doesNotMatch(csp, /duckduckgo/)
})

test('processSchema validates urls and extra args', () => {
    const ok = (body) => processSchema.safeParse(body).success
    assert.equal(ok({ inputURL: 'https://example.com/v' }), true)
    assert.equal(ok({ inputURL: 'file:///etc/passwd' }), false)
    assert.equal(ok({ inputURL: 'not a url' }), false)
    assert.equal(ok({ inputURL: 'https://example.com/v', downloadOptions: { extraArgs: '--no-playlist' } }), true)
    assert.equal(ok({ inputURL: 'https://example.com/v', downloadOptions: { extraArgs: '-- --ignore-config' } }), false)
    assert.equal(ok({ inputURL: 'https://example.com/v', downloadOptions: { extraArgs: '--exe x' } }), false)
    assert.equal(ok({ inputURL: 'https://example.com/v', downloadOptions: { downloadDirectory: 'relative/dir' } }), false)
})
