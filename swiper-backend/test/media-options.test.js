const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { resolveAutoOptions, needsProcessing, VIDEO_CODEC_CONTAINERS, AUDIO_CODEC_CONTAINERS } = require('../utils/yt-dlp')

const probe = (overrides = {}) => ({
    hasVideoStream: true,
    hasAudioStream: true,
    actualHeight: 1080,
    videoCodecName: 'h264',
    audioCodecName: 'aac',
    extension: '.mp4',
    ...overrides,
})

const videoOptions = (overrides = {}) => ({
    height: 1080, preferredCodec: 'libx264', videoExtension: 'mp4', audioCodec: 'aac', videoUnmuted: true, audioOnly: false, ...overrides,
})

test('auto options resolve to the source', () => {
    const resolved = resolveAutoOptions(videoOptions({ height: 'auto', preferredCodec: 'auto', videoExtension: 'auto', audioCodec: 'auto' }), probe())
    assert.equal(resolved.height, 1080)
    assert.equal(resolved.preferredCodec, 'libx264')
    assert.equal(resolved.videoExtension, 'mp4')
    assert.equal(resolved.audioCodec, 'aac')
})

test('audio codec is coerced to fit the video container', () => {
    assert.equal(resolveAutoOptions(videoOptions({ preferredCodec: 'libvpx-vp9', videoExtension: 'webm' }), probe()).audioCodec, 'opus')
    assert.equal(resolveAutoOptions(videoOptions({ videoExtension: 'mpeg', audioCodec: 'flac' }), probe()).audioCodec, 'mp3')
    assert.equal(resolveAutoOptions(videoOptions({ videoExtension: 'mkv', audioCodec: 'flac' }), probe()).audioCodec, 'flac')
    // auto audio from an aac source into webm
    assert.equal(resolveAutoOptions(videoOptions({ preferredCodec: 'libvpx-vp9', videoExtension: 'webm', audioCodec: 'auto' }), probe()).audioCodec, 'opus')
})

test('audio only mode keeps any audio codec', () => {
    const resolved = resolveAutoOptions({ audioOnly: true, audioCodec: 'aac', audioExtension: 'auto' }, probe({ extension: '.webm' }))
    assert.equal(resolved.audioCodec, 'aac')
    assert.equal(resolved.audioExtension, 'm4a')
})

test('needsProcessing skips a download that already matches', () => {
    assert.equal(needsProcessing(videoOptions(), probe()), false)
    assert.equal(needsProcessing(videoOptions({ height: 720 }), probe()), true)
    assert.equal(needsProcessing(videoOptions({ videoExtension: 'mkv' }), probe()), true)
    assert.equal(needsProcessing(videoOptions({ preferredCodec: 'libx265' }), probe()), true)
    assert.equal(needsProcessing(videoOptions({ videoUnmuted: false }), probe()), true)
    assert.equal(needsProcessing(videoOptions({ creatorMode: true }), probe()), true)
    assert.equal(needsProcessing(videoOptions(), probe({ hasVideoStream: false })), true)
})

test('needsProcessing for audio only', () => {
    const audio = { audioOnly: true, audioCodec: 'opus', audioExtension: 'opus' }
    assert.equal(needsProcessing(audio, probe({ extension: '.opus', audioCodecName: 'opus' })), false)
    assert.equal(needsProcessing(audio, probe({ extension: '.webm', audioCodecName: 'opus' })), true)
    assert.equal(needsProcessing(audio, probe({ hasAudioStream: false, extension: '.opus' })), true)
})

test('frontend codec maps match the backend', async () => {
    const frontend = await import(pathToFileURL(path.join(__dirname, '..', '..', 'swiper-frontend', 'utils', 'codec-compat.js')).href)
    assert.deepEqual(frontend.videoCodecContainers, VIDEO_CODEC_CONTAINERS)
    assert.deepEqual(frontend.audioCodecContainers, AUDIO_CODEC_CONTAINERS)
})
