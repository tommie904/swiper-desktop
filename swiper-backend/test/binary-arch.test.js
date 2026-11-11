const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { binaryArchs } = require('../scripts/binary-arch')

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiper-arch-'))

function file(name, buf) {
    const p = path.join(dir, name)
    fs.writeFileSync(p, buf)
    return p
}

test('mach-o thin and universal', () => {
    const thin = Buffer.alloc(64)
    thin.writeUInt32LE(0xfeedfacf, 0)
    thin.writeUInt32LE(0x0100000c, 4)
    assert.deepEqual(binaryArchs(file('thin', thin)), ['arm64'])

    const fat = Buffer.alloc(64)
    fat.writeUInt32BE(0xcafebabe, 0)
    fat.writeUInt32BE(2, 4)
    fat.writeUInt32BE(0x01000007, 8)
    fat.writeUInt32BE(0x0100000c, 28)
    assert.deepEqual(binaryArchs(file('fat', fat)), ['x64', 'arm64'])
})

test('elf', () => {
    const elf = Buffer.alloc(64)
    elf.writeUInt32BE(0x7f454c46, 0)
    elf.writeUInt16LE(0xb7, 18)
    assert.deepEqual(binaryArchs(file('elf', elf)), ['arm64'])
})

test('pe', () => {
    const pe = Buffer.alloc(256)
    pe.write('MZ', 0, 'latin1')
    pe.writeUInt32LE(0x80, 0x3c)
    pe.write('PE\0\0', 0x80, 'latin1')
    pe.writeUInt16LE(0x8664, 0x84)
    assert.deepEqual(binaryArchs(file('pe', pe)), ['x64'])
})

test('unknown', () => {
    assert.deepEqual(binaryArchs(file('txt', Buffer.from('hello world, not a binary'))), [])
})
