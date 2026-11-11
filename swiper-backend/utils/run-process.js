// spawn with output capture, in its own process group on mac/linux so the whole tree can be killed.
// execFile drops the detached option, so it can't do this
const { spawn } = require('node:child_process')
const path = require('node:path')

// only the tail is kept, long playlists print a lot of progress
const OUTPUT_TAIL_BYTES = 1024 * 1024

function runProcess(file, args, options = {}) {
    const child = spawn(file, args, { ...options, windowsHide: true, detached: process.platform !== 'win32' })
    const output = { stdout: '', stderr: '' }
    const append = (key) => (chunk) => {
        output[key] = (output[key] + chunk).slice(-OUTPUT_TAIL_BYTES)
    }
    child.stdout.on('data', append('stdout'))
    child.stderr.on('data', append('stderr'))

    const promise = new Promise((resolve, reject) => {
        child.on('error', reject)
        child.on('close', (code, signal) => {
            if (code === 0) return resolve(output)
            reject(Object.assign(new Error(`${path.basename(file)} exited with ${code ?? signal}`), { code, signal, ...output }))
        })
    })
    return { child, promise }
}

module.exports = { runProcess }
