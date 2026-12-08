import test from 'node:test'
import assert from 'node:assert/strict'
import { getDomainInformation, normalizeUrlForCompare, randomBatchColor } from '../utils/swiper-utils.js'
import { getCompatibleVideoExtensions, getCompatibleAudioExtensions } from '../utils/codec-compat.js'
import { titleFormatPreview } from '../utils/title-format-preview.js'
import { ELEMENTS, pickElement } from '../utils/elements.js'

test('getDomainInformation', () => {
    assert.deepEqual(getDomainInformation('https://www.youtube.com/watch?v=x'), { hostname: 'www.youtube.com' })
    assert.equal(getDomainInformation(''), null)
    assert.equal(getDomainInformation('not a url'), null)
    assert.equal(getDomainInformation('mailto:a@b.c'), null)
})

test('normalizeUrlForCompare', () => {
    assert.equal(normalizeUrlForCompare('  HTTPS://A.b/C '), 'https://a.b/c')
})

test('batch colors avoid status hues', () => {
    const banned = [[345, 360], [0, 15], [35, 65], [100, 160]]
    for (let i = 0; i < 500; i++) {
        const [, hue, s, l] = randomBatchColor().match(/hsl\((\d+), (\d+)%, (\d+)%\)/).map(Number)
        assert.ok(!banned.some(([a, b]) => hue >= a && hue < b), `hue ${hue}`)
        assert.ok(s >= 55 && s < 85 && l >= 60 && l < 72)
    }
})

test('codec compat', () => {
    assert.deepEqual(getCompatibleVideoExtensions('libvpx-vp9'), ['webm', 'mkv'])
    assert.ok(getCompatibleVideoExtensions('auto').includes('mov'))
    assert.deepEqual(getCompatibleAudioExtensions('alac'), ['m4a'])
    assert.deepEqual(getCompatibleAudioExtensions('nope'), [])
})

test('title format preview', () => {
    assert.equal(titleFormatPreview('shortened', 'mp4'), 'jNQXAC9IVRw.mp4')
    assert.equal(titleFormatPreview('normal', 'auto'), 'jawed - Me at the zoo.webm')
    assert.equal(titleFormatPreview('missing', 'mp4'), '')
})

test('element list is complete and unique', () => {
    assert.equal(ELEMENTS.length, 118)
    assert.equal(new Set(ELEMENTS).size, 118)
    assert.equal(ELEMENTS[0], 'Hydrogen')
    assert.equal(ELEMENTS[73], 'Tungsten')
    assert.equal(ELEMENTS[117], 'Oganesson')
})

test('pickElement skips taken names until none are free', () => {
    const taken = ELEMENTS.slice(0, 117)
    for (let i = 0; i < 50; i++) assert.equal(pickElement(taken), 'Oganesson')
    assert.ok(ELEMENTS.includes(pickElement(ELEMENTS)))
})
