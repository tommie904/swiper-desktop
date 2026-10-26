const fs = require('node:fs')

// reads exe headers (mach-o / elf / pe) -> ['arm64'], ['x64','arm64'] for universal, [] if unknown
function binaryArchs(filePath) {
    const fd = fs.openSync(filePath, 'r')
    try {
        const header = Buffer.alloc(4096)
        const buf = header.subarray(0, fs.readSync(fd, header, 0, header.length, 0))

        if (buf.readUInt32LE(0) === 0xfeedfacf) return [machoCpu(buf.readUInt32LE(4))]

        // universal mach-o, 20 byte entry per slice
        if (buf.readUInt32BE(0) === 0xcafebabe) {
            const count = buf.readUInt32BE(4)
            const archs = []
            for (let i = 0; i < count; i++) archs.push(machoCpu(buf.readUInt32BE(8 + i * 20)))
            return archs
        }

        if (buf.readUInt32BE(0) === 0x7f454c46) {
            const machine = buf.readUInt16LE(18)
            return [{ 0x3e: 'x64', 0xb7: 'arm64', 0x03: 'ia32', 0x28: 'armv7l' }[machine] ?? `elf:${machine}`]
        }

        if (buf.toString('latin1', 0, 2) === 'MZ') {
            const machine = readAt(fd, buf.readUInt32LE(0x3c)).readUInt16LE(4)
            return [{ 0x8664: 'x64', 0xaa64: 'arm64', 0x014c: 'ia32' }[machine] ?? `pe:${machine}`]
        }

        return []
    } finally {
        fs.closeSync(fd)
    }
}

function readAt(fd, position) {
    const buf = Buffer.alloc(8)
    fs.readSync(fd, buf, 0, buf.length, position)
    return buf
}

function machoCpu(cputype) {
    return { 0x01000007: 'x64', 0x0100000c: 'arm64', 0x00000007: 'ia32' }[cputype] ?? `macho:${cputype}`
}

module.exports = { binaryArchs }

// node scripts/binary-arch.js <file>...
if (require.main === module) {
    for (const file of process.argv.slice(2)) console.log(`${file}: ${binaryArchs(file).join(', ') || 'unknown'}`)
}
