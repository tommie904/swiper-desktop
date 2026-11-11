const test = require('node:test')
const assert = require('node:assert/strict')
const childProcess = require('node:child_process')
const { EventEmitter } = require('node:events')
const path = require('node:path')

// record the yt-dlp argv instead of running it, has to be swapped before yt-dlp.js loads
const calls = []
const realSpawn = childProcess.spawn
childProcess.spawn = (file, args, opts) => {
    calls.push({ file, args, opts })
    const child = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter(), pid: undefined, exitCode: 1 })
    process.nextTick(() => {
        child.stderr.emit('data', 'ERROR: boom')
        child.emit('close', 1, null)
    })
    return child
}
test.after(() => { childProcess.spawn = realSpawn })

const { splitShellArgs, isDeniedFlag, windowsTrimLength, dlpDownload } = require('../utils/yt-dlp')

test('splitShellArgs groups quoted words', () => {
    assert.deepEqual(splitShellArgs('--format "best video" -x \'a b\''), ['--format', 'best video', '-x', 'a b'])
    assert.deepEqual(splitShellArgs('   '), [])
})

test('isDeniedFlag blocks dangerous flags', () => {
    for (const token of ['--', '--exec', '--exe', '--exec=rm', '--paths', '-o/tmp/x', '-vU', '-P', '-a',
        '--download-archive', '--write-pages', '--load-pages', '--config-location', '--cookies-from-browser']) {
        assert.equal(isDeniedFlag(token), true, token)
    }
})

test('isDeniedFlag allows normal flags and values', () => {
    for (const token of ['--no-playlist', '--format', 'bestvideo', '-x', '-v', '--limit-rate', '2M', '--sub-langs']) {
        assert.equal(isDeniedFlag(token), false, token)
    }
})

test('windowsTrimLength keeps the longest dir under MAX_PATH', () => {
    const shortDir = 'C:\\x'
    const longDir = `C:\\${'a'.repeat(150)}`
    assert.equal(windowsTrimLength([shortDir, longDir]), 259 - longDir.length - 24)
    assert.equal(windowsTrimLength([`C:\\${'a'.repeat(300)}`]), 32)
})

test('dlpDownload puts fixed flags before user flags and strips denied ones', async () => {
    const options = {
        titleFormat: '%(title)s.%(ext)s',
        embedMetadata: false,
        extraArgs: '--format -- --exec "rm -rf" --no-playlist',
        downloadDirectory: '',
    }
    await assert.rejects(dlpDownload('tok123', 'https://example.com/v', null, options))

    const { args, opts } = calls.at(-1)
    const ignoreConfig = args.indexOf('--ignore-config')
    const userFlag = args.indexOf('--no-playlist')
    assert.ok(ignoreConfig !== -1 && ignoreConfig < args.indexOf('--format'), 'ignore-config before user flags')
    assert.ok(userFlag > args.indexOf('-o'), 'user flags after fixed flags')
    assert.deepEqual(args.slice(-2), ['--', 'https://example.com/v'])
    assert.equal(args.filter((a) => a === '--').length, 1, 'user -- dropped')
    assert.ok(!args.includes('--exec'))
    assert.equal(args[args.indexOf('-P') + 1], opts.cwd)
    assert.equal(path.basename(opts.cwd), 'tok123')
    assert.equal(opts.detached, process.platform !== 'win32')
    assert.equal(args[args.indexOf('-o') + 1], '%(playlist_index&{} - |)s%(title)s.%(ext)s')
})
