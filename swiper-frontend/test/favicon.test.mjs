import test from 'node:test'
import assert from 'node:assert/strict'
import { bundledIconFor, isCompleteHostname, getFaviconCandidates, GENERIC_ICON } from '../utils/favicon.js'

test('bundled icons match subdomains', () => {
    assert.equal(bundledIconFor('www.youtube.com'), '/favicons/youtube.ico')
    assert.equal(bundledIconFor('music.youtube.com'), '/favicons/youtube.ico')
    assert.equal(bundledIconFor('YOUTU.BE'), '/favicons/youtube.ico')
    assert.equal(bundledIconFor('player.vimeo.com'), '/favicons/vimeo.ico')
    assert.equal(bundledIconFor('notyoutube.com'), null)
    assert.equal(bundledIconFor('example.com'), null)
})

test('half typed hosts and ips are not complete', () => {
    assert.equal(isCompleteHostname('example.com'), true)
    assert.equal(isCompleteHostname('sub.example.co.uk'), true)
    assert.equal(isCompleteHostname('xn--80ak6aa92e.xn--p1ai'), true)
    assert.equal(isCompleteHostname('example'), false)
    assert.equal(isCompleteHostname('example.c'), false)
    assert.equal(isCompleteHostname('127.0.0.1'), false)
})

test('candidates go bundled, then the site, then generic', () => {
    assert.deepEqual(getFaviconCandidates('www.youtube.com'), ['/favicons/youtube.ico'])
    assert.deepEqual(getFaviconCandidates('example.com'), ['https://example.com/favicon.ico', GENERIC_ICON])
    assert.deepEqual(getFaviconCandidates('Example.COM'), ['https://example.com/favicon.ico', GENERIC_ICON])
    assert.deepEqual(getFaviconCandidates(''), [GENERIC_ICON])
    assert.deepEqual(getFaviconCandidates('exam'), [GENERIC_ICON])
})

test('private mode never contacts the site', () => {
    assert.deepEqual(getFaviconCandidates('example.com', { privateMode: true }), [GENERIC_ICON])
    assert.deepEqual(getFaviconCandidates('youtube.com', { privateMode: true }), ['/favicons/youtube.ico'])
})
