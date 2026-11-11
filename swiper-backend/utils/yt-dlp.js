const { execFile } = require('child_process');
const path = require('node:path')
const fs_nopromises = require('node:fs');
const fs = require('node:fs').promises;
var ffmpeg = require('fluent-ffmpeg');
const AdmZip = require('adm-zip');
const logger = require('./logger');

const { getYtDlpBinary, getFfmpegBinaries } = require('./utils');
const { ProcessingPhrases, ProcessingCodes } = require('../objects/status_definitions');
const { getStorageDir } = require('../storage/local-storage');
const { runProcess } = require('./run-process');
const config = require('../config');

const { dir: FFMPEG_DIR, ffmpeg: FFMPEG_LOCATION, ffprobe: FFPROBE_LOCATION } = getFfmpegBinaries()
ffmpeg.setFfmpegPath(FFMPEG_LOCATION)
ffmpeg.setFfprobePath(FFPROBE_LOCATION)
const BIN_LOCATION = config.getScratchDir()

// dev copies can lose the exec bit. packaged ones got it in afterPack and may be read-only
function ensureExecutable(filePath) {
    if (process.platform === 'win32' || !filePath || !fs_nopromises.existsSync(filePath)) return
    if (config.isPackaged && filePath.startsWith(process.resourcesPath)) return
    try {
        fs_nopromises.chmodSync(filePath, 0o755)
    } catch (ex) {
        logger.error(`Failed to chmod ${filePath}: ${ex}`)
    }
}

ensureExecutable(FFMPEG_LOCATION)
ensureExecutable(FFPROBE_LOCATION)
ensureExecutable(getYtDlpBinary())

// Creator mode: near-lossless crf/preset per video codec, for footage headed to an editor rather than a viewer
const CREATOR_MODE_VIDEO_ARGS = {
    libx264: ['-crf', '16', '-preset', 'slow'],
    libx265: ['-crf', '18', '-preset', 'slow'],
    libvpx: ['-crf', '4', '-b:v', '0'],
    'libvpx-vp9': ['-crf', '12', '-b:v', '0'],
    'libaom-av1': ['-crf', '15', '-cpu-used', '4'],
}

// Creator mode audio args, per codec. FLAC/ALAC/PCM are already lossless so they're left alone
const CREATOR_MODE_AUDIO_ARGS = {
    aac: ['-b:a', '320k'],
    opus: ['-b:a', '320k'],
    vorbis: ['-q:a', '10'],
    mp3: ['-b:a', '320k'],
}

// Encoder option name -> the codec_name ffprobe reports (video names don't match, e.g. libx264 -> h264)
const VIDEO_CODEC_NAMES = { libx264: 'h264', libx265: 'hevc', libvpx: 'vp8', 'libvpx-vp9': 'vp9', 'libaom-av1': 'av1' }
const AUDIO_CODEC_NAMES = { aac: 'aac', flac: 'flac', opus: 'opus', vorbis: 'vorbis', mp3: 'mp3', alac: 'alac', pcm_s16le: 'pcm_s16le' }
// Reverse of the above, used to resolve 'auto' codec choices back to a concrete encoder name
const VIDEO_ENCODER_FOR_CODEC_NAME = Object.fromEntries(Object.entries(VIDEO_CODEC_NAMES).map(([enc, name]) => [name, enc]))
const AUDIO_ENCODER_FOR_CODEC_NAME = Object.fromEntries(Object.entries(AUDIO_CODEC_NAMES).map(([enc, name]) => [name, enc]))

// setting value -> ffmpeg encoder. there's no "mp3" encoder, native opus/vorbis are experimental
const AUDIO_ENCODERS = { mp3: 'libmp3lame', opus: 'libopus', vorbis: 'libvorbis' }
const resolveAudioEncoder = (codec) => AUDIO_ENCODERS[codec] || codec

// File extension -> ffmpeg muxer name, only where they differ (e.g. .m4a files are muxed as "ipod", there's no "m4a" muxer)
const MUXER_NAMES = { m4a: 'ipod', mkv: 'matroska', aac: 'adts' }
const resolveMuxer = (extension) => MUXER_NAMES[extension] || extension

// Which containers each codec can actually go in, used only to resolve an 'auto' extension against a forced codec
const VIDEO_CODEC_CONTAINERS = {
    libx264: ['mp4', 'mkv', 'mov', 'mpeg'],
    libx265: ['mp4', 'mkv', 'mov'],
    libvpx: ['webm', 'mkv'],
    'libvpx-vp9': ['webm', 'mkv'],
    'libaom-av1': ['webm', 'mkv', 'mp4'],
}
// audio codecs each video container can hold, first is the fallback
const VIDEO_CONTAINER_AUDIO_CODECS = {
    mp4: ['aac', 'mp3', 'opus', 'flac', 'alac'],
    webm: ['opus', 'vorbis'],
    mkv: ['aac', 'opus', 'flac', 'vorbis', 'mp3', 'alac', 'pcm_s16le'],
    mov: ['aac', 'alac', 'mp3', 'pcm_s16le'],
    mpeg: ['mp3'],
}
const AUDIO_CODEC_CONTAINERS = {
    opus: ['opus', 'webm', 'ogg'],
    flac: ['flac'],
    aac: ['m4a', 'mp4', 'aac'],
    vorbis: ['webm', 'ogg'],
    mp3: ['mp3'],
    alac: ['m4a'],
    pcm_s16le: ['wav'],
}

// Splits a free-form flags string into argv tokens (quotes group a multi-word value), no shell involved
function splitShellArgs(str) {
    const matches = str.match(/"[^"]*"|'[^']*'|\S+/g) || []
    return matches.map((s) => s.replace(/^["']|["']$/g, ''))
}

// yt-dlp flags that run/load code, read config or local files, or write outside the download dir.
// blocked in extraArgs (the api schema uses the same check)
const DENIED_LONG_FLAGS = [
    '--exec', '--exec-before-download', '--postprocessor-args', '--ppa', '--use-postprocessor',
    '--downloader', '--external-downloader', '--downloader-args', '--external-downloader-args',
    '--plugin-dirs', '--ffmpeg-location', '--js-runtimes', '--remote-components', '--netrc-cmd',
    '--netrc-location', '--alias', '--update', '--update-to', '--paths', '--output', '--print-to-file',
    '--cache-dir', '--load-info-json', '--load-info', '--config-location', '--config-locations',
    '--batch-file', '--cookies', '--cookies-from-browser', '--no-ignore-config', '--enable-file-urls',
    '--client-certificate', '--client-certificate-key', '--download-archive', '--write-pages', '--load-pages',
]
const DENIED_SHORT_FLAGS = new Set(['U', 'P', 'o', 'a'])

function isDeniedFlag(token) {
    // bare -- ends option parsing
    if (token === '--') return true
    if (token.startsWith('--')) {
        const name = token.split('=')[0]
        // yt-dlp accepts any unambiguous prefix (--exe = --exec), so abbreviations count too
        return name.length > 2 && DENIED_LONG_FLAGS.some((flag) => flag.startsWith(name))
    }
    // short flags can be bundled (-vU) or carry their value (-o/tmp/x)
    if (/^-[A-Za-z]/.test(token)) return [...token.slice(1)].some((c) => DENIED_SHORT_FLAGS.has(c))
    return false
}

// Extra yt-dlp flags from settings, all off by default. Add more as another if line
function buildExtraFlags(options) {
    const flags = []
    if (options.downloadSubtitles) flags.push('--write-subs', '--sub-langs', options.subtitleLanguage || 'en')
    if (options.embedChapters) flags.push('--embed-chapters')
    if (options.sponsorblockRemove) flags.push('--sponsorblock-remove', 'sponsor')
    if (options.rateLimit) flags.push('--limit-rate', options.rateLimit)
    if (options.extraArgs) flags.push(...splitShellArgs(options.extraArgs).filter((t) => !isDeniedFlag(t)))
    return flags
}

// filename budget so the longest dir stays under windows MAX_PATH (259 + nul), 24 for .f123/.ext/.part
function windowsTrimLength(dirs) {
    return Math.max(32, 259 - Math.max(...dirs.map((d) => d.length)) - 24)
}

// playlists ship as a zip. async so a big one doesn't freeze the window
async function zipDirectory(sourceDir, outPath) {
    const zip = new AdmZip()
    await zip.addLocalFolderPromise(sourceDir, {})
    await zip.writeZipPromise(outPath)
}

// subs, unembedded thumbnails etc, kept next to the media
const SIDECAR_EXTENSIONS = new Set(['.vtt', '.srt', '.ass', '.ssa', '.lrc', '.ttml', '.srv1', '.srv2', '.srv3', '.json3',
    '.jpg', '.jpeg', '.png', '.webp', '.json', '.description'])
const PARTIAL_EXTENSIONS = new Set(['.part', '.ytdl', '.temp'])
const isSidecar = (file) => SIDECAR_EXTENSIONS.has(path.extname(file).toLowerCase())
const isPartial = (file) => PARTIAL_EXTENSIONS.has(path.extname(file).toLowerCase()) || file === 'temp'

// running yt-dlp/ffmpeg, killed on quit
const activeProcesses = new Set()
function killActiveProcesses() {
    for (const kill of activeProcesses) {
        try { kill() } catch { /* already gone */ }
    }
    activeProcesses.clear()
}

const DOWNLOAD_FAILED_REASON = "The source couldn't be downloaded — it may be unavailable, private, or blocked."

// thrown when the abort signal fires, so a cancel isn't logged as a source failure
class CancelledError extends Error {
    constructor() {
        super('Download was cancelled.')
        this.name = 'CancelledError'
    }
}

const isCancellation = (ex, signal) => ex?.name === 'CancelledError' || ex?.name === 'AbortError' || ex?.code === 'ABORT_ERR' || !!signal?.aborted

// remove what a job left in scratch: the per-token dir and the playlist zip
async function cleanupScratch(tokenId) {
    if (!tokenId) return
    await fs.rm(path.join(BIN_LOCATION, tokenId), { recursive: true, force: true }).catch(() => {})
    await fs.rm(path.join(BIN_LOCATION, `${tokenId}.zip`), { force: true }).catch(() => {})
}

// startup only, leftovers from a crash
async function clearScratch() {
    await fs.rm(BIN_LOCATION, { recursive: true, force: true }).catch((ex) => logger.error(ex, 'could not clear scratch'))
}

// argv array, not a shell string, yt-dlp is executed directly, no shell parses these values
// youtube needs a js runtime now (403s without one). electron runs as node with ELECTRON_RUN_AS_NODE
const JS_RUNTIME_ARGS = ['--js-runtimes', `node:${process.execPath}`]
const JS_RUNTIME_ENV = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }

// yt-dlp spawns ffmpeg and a js runtime, killing only the parent would orphan them
function killTree(child) {
    if (!child?.pid || child.exitCode !== null) return
    if (process.platform === 'win32') return execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {})
    try { process.kill(-child.pid, 'SIGKILL') } catch { child.kill('SIGKILL') }
}

// no url, title or home path in logs, users paste them into issues
function logFailure(err, message, privateMode) {
    // prefer stderr, never the full command line
    const detail = privateMode ? undefined : (err?.stderr?.trim().split('\n').slice(-5).join('\n') || (err?.cmd ? undefined : err?.message))
    logger.error({ name: err?.name, code: err?.code, signal: err?.signal, detail }, message)
}

async function executeYTDLP(args, signal, cwd, privateMode) {
    const run = runProcess(getYtDlpBinary(), [...JS_RUNTIME_ARGS, ...args], { env: JS_RUNTIME_ENV, cwd })
    const kill = () => killTree(run.child)
    activeProcesses.add(kill)
    signal?.addEventListener('abort', kill, { once: true })
    try {
        const { stdout, stderr } = await run.promise
        if (stdout) logger.debug(`yt-dlp stdout: ${stdout}`)
        if (stderr) logger.debug(`yt-dlp stderr: ${stderr}`)
    } catch (ex) {
        if (isCancellation(ex, signal)) throw new CancelledError()
        logFailure(ex, 'yt-dlp failed', privateMode)
        const detail = ex.stderr?.trim() || ex.message
        throw new Error(detail ? `${DOWNLOAD_FAILED_REASON} (${detail})` : DOWNLOAD_FAILED_REASON)
    } finally {
        activeProcesses.delete(kill)
        signal?.removeEventListener('abort', kill)
    }
}

function withExtension(filePath, extension) {
    const { dir, name } = path.parse(filePath)
    return path.join(dir, `${name}.${extension}`)
}

// Keeps the source's own container for an 'auto' extension if the resolved codec fits it, else the first that does
function resolveAutoExtension(sourceExtension, codec, codecContainers) {
    const compatible = codecContainers[codec] || []
    return compatible.includes(sourceExtension) ? sourceExtension : (compatible[0] || sourceExtension)
}

// Resolves 'auto' picks against the source, so a mixed request only forces what was actually asked for
function resolveAutoOptions(options, probe) {
    const resolved = { ...options }
    const sourceExtension = probe.extension.replace(/^\./, '')

    if (resolved.height === 'auto') resolved.height = probe.actualHeight || options.height

    if (resolved.audioOnly) {
        if (resolved.audioCodec === 'auto') resolved.audioCodec = AUDIO_ENCODER_FOR_CODEC_NAME[probe.audioCodecName] || 'aac'
        if (resolved.audioExtension === 'auto') resolved.audioExtension = resolveAutoExtension(sourceExtension, resolved.audioCodec, AUDIO_CODEC_CONTAINERS) || 'm4a'
        return resolved
    }

    if (resolved.preferredCodec === 'auto') resolved.preferredCodec = VIDEO_ENCODER_FOR_CODEC_NAME[probe.videoCodecName] || 'libx264'
    if (resolved.videoExtension === 'auto') resolved.videoExtension = resolveAutoExtension(sourceExtension, resolved.preferredCodec, VIDEO_CODEC_CONTAINERS) || 'mp4'
    if (resolved.audioCodec === 'auto') resolved.audioCodec = AUDIO_ENCODER_FOR_CODEC_NAME[probe.audioCodecName] || 'aac'
    // audio codec is shared with audio only mode so it may not fit, eg aac in webm -> opus
    const fits = VIDEO_CONTAINER_AUDIO_CODECS[resolved.videoExtension]
    if (fits && !fits.includes(resolved.audioCodec)) resolved.audioCodec = fits[0]
    return resolved
}

// true when yt-dlp's output already matches the request so ffmpeg can skip. options must be run through resolveAutoOptions first
function needsProcessing(options, probe) {
    if (options.creatorMode) return true // always wants specific crf/preset args, not a plain pass-through

    if (options.audioOnly) {
        if (!probe.hasAudioStream) return true
        if (probe.extension !== `.${options.audioExtension.trim()}`) return true
        if (AUDIO_CODEC_NAMES[options.audioCodec.trim()] !== probe.audioCodecName) return true
        return false
    }

    if (!probe.hasVideoStream) return true
    if (options.videoUnmuted !== probe.hasAudioStream) return true
    if (probe.extension !== `.${options.videoExtension.trim()}`) return true
    if (VIDEO_CODEC_NAMES[options.preferredCodec.trim()] !== probe.videoCodecName) return true
    if (options.videoUnmuted && AUDIO_CODEC_NAMES[options.audioCodec.trim()] !== probe.audioCodecName) return true
    if (options.height < probe.actualHeight) return true
    return false
}

// onUpdate(patch) pushes live status/progress to the db. signal (optional) aborts yt-dlp/ffmpeg and clears the partial download
// options: { height, preferredCodec, audioCodec, videoUnmuted, embedMetadata, titleFormat, videoExtension, audioExtension, audioOnly, disablePostProcessing }
const dlpDownload = async (tokenId, url, outputPath, options, onUpdate = () => {}, signal = null) => {
    const throwIfCancelled = () => {
        if (signal?.aborted) throw new CancelledError()
    }

    try {
        throwIfCancelled()
        if (!options) return
        if (!tokenId) return null
        if (!outputPath) outputPath = BIN_LOCATION
        if (!options.height) options.height = 1080

        // yt-dlp only fetches and delivers here, no format selectors, ffmpeg owns re-encoding
        var command = []

        // Output path
        var output_dir = path.join(outputPath, tokenId)
        var temp_ffmpeg_data = path.join(output_dir, 'temp')

        // Return object
        var downloadResponse = {
            localPath: null,
            videoName: null,
            outputDirectory: output_dir,
            fileInfo: {
                mediaTitle: `${tokenId}`,
                mediaLength: null,
                fileFormat: null,
                fileCodec: null,
                fileType: null,
                fileSize: null,
                fileHeight: null,
            }
        }

        // Options
        if (options.embedMetadata) {
            command.push('--embed-thumbnail')
            command.push('--add-metadata', '--compat-options', 'embed-metadata')
        }

        // fixed flags before user flags so a dangling user flag can't eat --ignore-config
        command.unshift('--ignore-config')
        // so saving to exfat/ntfs drives works from mac/linux too
        command.push('--windows-filenames')
        command.push('--ffmpeg-location', FFMPEG_DIR)
        command.push('--ignore-errors')
        if (process.platform === 'win32') command.push('--trim-filenames', String(windowsTrimLength([output_dir, path.join(getStorageDir(options.downloadDirectory), tokenId)])))
        // -P so a % in the dir isn't read as a template field. playlist_index only renders in playlists
        command.push('-P', output_dir, '-o', `%(playlist_index&{} - |)s${options.titleFormat}`)
        command.push(...buildExtraFlags(options))
        command.push('--', url) // -- so a url starting with - isn't read as a flag
        logger.debug({ command }, 'yt-dlp command')

        // Let the frontend know we've actually started pulling the file down
        onUpdate({ status: ProcessingPhrases.DOWNLOADING, statusCode: ProcessingCodes.DOWNLOADING })

        // Execute combined command
        await fs.mkdir(output_dir, { recursive: true })
        await executeYTDLP(command, signal, output_dir, options.privateMode)

        // Return the video file path
        var files = (await fs.readdir(output_dir)).filter((file) => !isPartial(file))
        var mediaFiles = files.filter((file) => !isSidecar(file))

        // --ignore-errors can leave yt-dlp exiting 0 with nothing downloaded
        if (mediaFiles.length === 0)
            throw new Error(DOWNLOAD_FAILED_REASON)

        // More than one media file means it was a playlist, zip the whole folder instead of
        // trying to re-encode every item and call the zip "the download"
        if (mediaFiles.length > 1) {
            const zipName = `${tokenId}.zip`
            const zipPath = path.join(outputPath, zipName)
            await zipDirectory(output_dir, zipPath)
            await fs.rm(output_dir, { recursive: true, force: true })

            const zipStats = await fs.stat(zipPath)
            downloadResponse.localPath = zipPath
            downloadResponse.videoName = zipName
            downloadResponse.fileInfo.fileType = 'playlist'
            downloadResponse.fileInfo.fileFormat = 'zip'
            downloadResponse.fileInfo.mediaTitle = `Playlist (${mediaFiles.length} items)`
            downloadResponse.fileInfo.fileSize = zipStats.size

            return downloadResponse
        }

        downloadResponse.localPath = path.join(output_dir, mediaFiles[0])
        downloadResponse.videoName = mediaFiles[0]
        downloadResponse.fileInfo.mediaTitle = path.parse(mediaFiles[0]).name
        downloadResponse.sidecarPaths = files.filter(isSidecar).map((file) => path.join(output_dir, file))

        // re-encode with ffmpeg if the raw download doesn't already match the requested format
        const runFfmpeg = async () => {
            // Skip re-encoding entirely, leave the raw yt-dlp output alone
            if (options.disablePostProcessing) return

            return new Promise(async (resolve, reject) => {
                // Either fails the job or, if the user's opted into it, keeps the raw unconverted file and notes why
                const failOrFallback = (reason) => {
                    if (options.fallbackOnProcessingFailure) {
                        downloadResponse.fallback = true
                        downloadResponse.fallbackReason = reason
                        return resolve()
                    }
                    return reject(new Error(reason))
                }

                try {
                    // Probe the raw download for its actual height, which streams it actually has, and its duration
                    var actualHeight = null
                    var hasVideoStream = false
                    var hasAudioStream = false
                    var sourceDuration = 0
                    var videoCodecName = null
                    var audioCodecName = null
                    // must fail here, otherwise no streams -> endless lavfi input and ffmpeg never ends
                    await new Promise((res, rej) => {
                        ffmpeg(downloadResponse.localPath).ffprobe(function (err, data) {
                            if (err) {
                                logFailure(err, 'ffprobe (pre-encode) failed', options.privateMode)
                                return rej(new Error(`couldn't read the downloaded file (${err.message})`))
                            }
                            var vStream = data?.streams?.find(s => s.codec_type === 'video')
                            var aStream = data?.streams?.find(s => s.codec_type === 'audio')
                            if (vStream) {
                                actualHeight = vStream.height
                                hasVideoStream = true
                                videoCodecName = vStream.codec_name
                            }
                            if (aStream) {
                                hasAudioStream = true
                                audioCodecName = aStream.codec_name
                            }
                            sourceDuration = Number(data?.format?.duration ?? 0) || 0
                            res()
                        })
                    })

                    const probe = { hasVideoStream, hasAudioStream, actualHeight, videoCodecName, audioCodecName, extension: path.extname(downloadResponse.localPath) }
                    const resolvedOptions = resolveAutoOptions(options, probe)

                    // The requested output already matches what yt-dlp delivered, nothing for ffmpeg to do
                    if (!needsProcessing(resolvedOptions, probe)) return resolve()

                    // Now onto the ffmpeg step, tell the frontend conversion has started
                    onUpdate({ status: ProcessingPhrases.CONVERTING, statusCode: ProcessingCodes.CONVERTING, progress: 0 })

                    // FFMPEG video object
                    var video = ffmpeg(downloadResponse.localPath)
                    var outputMaps = null

                    // yt-dlp always grabs full video+audio regardless of audioOnly, so just trust the setting here
                    if (!resolvedOptions.audioOnly) { // If the user wants a video file back
                        // No real video: pair the source's audio with a synthesized black screen instead of failing
                        if (!hasVideoStream) {
                            const fillHeight = Number(resolvedOptions.height) || 720
                            const fillWidth = Math.round(fillHeight * 16 / 9)
                            video.input(`color=c=black:s=${fillWidth}x${fillHeight}:r=30`).inputOptions(['-f', 'lavfi'])
                            outputMaps = ['-map', '1:v', ...(hasAudioStream ? ['-map', '0:a'] : [])]
                            video.outputOptions(['-shortest'])
                        }

                        // Mute the video ?
                        if (!resolvedOptions.videoUnmuted) {
                            video.noAudio();
                        } else if (!hasAudioStream && hasVideoStream) {
                            // Real video but no audio track: fill in silence so the container still gets one
                            video.input('anullsrc=channel_layout=stereo:sample_rate=44100').inputOptions(['-f', 'lavfi'])
                            outputMaps = ['-map', '0:v', '-map', '1:a']
                            video.outputOptions(['-shortest'])
                        }

                        video
                            .audioCodec(resolveAudioEncoder(resolvedOptions.audioCodec.trim()))
                            .videoCodec(resolvedOptions.preferredCodec.trim())
                            .format(resolveMuxer(resolvedOptions.videoExtension.trim()))

                        if (outputMaps) video.outputOptions(outputMaps)

                        // Creator mode: swap the encoder's default crf for a near-lossless one, bigger files but safe for re-editing
                        if (resolvedOptions.creatorMode) {
                            const videoArgs = CREATOR_MODE_VIDEO_ARGS[resolvedOptions.preferredCodec.trim()]
                            if (videoArgs) video.outputOptions(videoArgs)
                            if (resolvedOptions.videoUnmuted) {
                                const audioArgs = CREATOR_MODE_AUDIO_ARGS[resolvedOptions.audioCodec.trim()]
                                if (audioArgs) video.outputOptions(audioArgs)
                            }
                        }

                        // Compress the video if the requested height is smaller than the actual video height
                        if (resolvedOptions.height < actualHeight) {
                            video.size(`?x${Number(resolvedOptions.height)}`) // ?x<height> keeps width proportional, height was in the wrong slot before
                        }
                    } else { // If the user wants an audio file back
                        // No real audio anywhere in the source: hand back silence instead of failing
                        if (!hasAudioStream) {
                            video.input('anullsrc=channel_layout=stereo:sample_rate=44100').inputOptions(['-f', 'lavfi'])
                            video.outputOptions(['-map', '1:a', '-t', String(sourceDuration || 1)])
                        }

                        // Re-encode the audio to the requested formats
                        video
                            .audioCodec(resolveAudioEncoder(resolvedOptions.audioCodec.trim()))
                            .outputFormat(resolveMuxer(resolvedOptions.audioExtension.trim()))
                            .noVideo()

                        if (resolvedOptions.creatorMode) {
                            const audioArgs = CREATOR_MODE_AUDIO_ARGS[resolvedOptions.audioCodec.trim()]
                            if (audioArgs) video.outputOptions(audioArgs)
                        }
                    }

                    // FFMPEG events, progress only written when the percent changes
                    var lastPercent = -1
                    video.on('progress', function (progress) {
                        var percent = Math.max(0, Math.min(100, Math.round(Number(progress.percent) || 0)))
                        if (percent === lastPercent) return
                        lastPercent = percent
                        onUpdate({ progress: percent })
                    })

                    video.on('end', async function () {
                        activeProcesses.delete(killEncode)
                        signal?.removeEventListener('abort', killEncode)
                        onUpdate({ progress: 100 })
                        // has to settle on failure (eg antivirus lock on win) or the queue stalls
                        try {
                            const requestedExtension = (resolvedOptions.audioOnly ? resolvedOptions.audioExtension : resolvedOptions.videoExtension).trim()
                            const sourcePath = downloadResponse.localPath
                            const finalPath = withExtension(sourcePath, requestedExtension)

                            await fs.rename(temp_ffmpeg_data, finalPath)
                            if (finalPath !== sourcePath) await fs.rm(sourcePath, { force: true })

                            downloadResponse.localPath = finalPath
                            downloadResponse.videoName = path.basename(finalPath)
                            resolve()
                        } catch (ex) {
                            logFailure(ex, 'could not replace the original with the converted file', options.privateMode)
                            failOrFallback(`Saving the converted file failed${ex?.message ? `: ${ex.message}` : ''}.`)
                        }
                    })

                    video.on('error', async function (err) {
                        activeProcesses.delete(killEncode)
                        signal?.removeEventListener('abort', killEncode)
                        if (signal?.aborted) return reject(new CancelledError())
                        logFailure(err, 'ffmpeg convert failed', options.privateMode)
                        return failOrFallback(`Converting the file failed${err?.message ? `: ${err.message}` : ''}.`)
                    })

                    // Save the video, do this last since the listeners above need to be attached first
                    const killEncode = () => video.kill('SIGKILL')
                    activeProcesses.add(killEncode)
                    signal?.addEventListener('abort', killEncode, { once: true })
                    // abort may land before ffmpeg has spawned
                    video.on('start', () => { if (signal?.aborted) killEncode() })
                    video.save(temp_ffmpeg_data)
                } catch (ex) {
                    logFailure(ex, 'ffmpeg convert failed unexpectedly', options.privateMode)
                    return failOrFallback(`Converting the file failed unexpectedly${ex?.message ? `: ${ex.message}` : ''}.`)
                }
            })
        }

        await runFfmpeg()

        // fill in file info from the final file
        downloadResponse.fileInfo.fileSize = (await fs.stat(downloadResponse.localPath)).size
        downloadResponse.fileInfo.fileFormat = path.extname(downloadResponse.localPath).replace('.', '')

        // probe the final file for codec, length, height
        await new Promise((resolve) => {
            ffmpeg(downloadResponse.localPath).ffprobe(function (err, data) {
                const stream = data?.streams?.[0]
                if (!stream) {
                    if (err) logger.debug(err, 'ffprobe (post-encode)')
                    return resolve()
                }
                downloadResponse.fileInfo.fileCodec = stream.codec_long_name
                downloadResponse.fileInfo.mediaLength = Number(data?.format?.duration) || Number(stream.duration) || 0
                downloadResponse.fileInfo.fileType = stream.codec_type
                downloadResponse.fileInfo.fileHeight = stream.height
                resolve()
            })
        })

        // Delete the temp file if we made one
        if (fs_nopromises.existsSync(temp_ffmpeg_data)) {
            await fs.unlink(temp_ffmpeg_data)
        }

        return downloadResponse;
    } catch (ex) {
        // on failure or cancel, drop the partial download left in scratch
        await cleanupScratch(tokenId)
        throw ex;
    }
}

module.exports = { dlpDownload, splitShellArgs, isDeniedFlag, windowsTrimLength, resolveAutoOptions, needsProcessing, cleanupScratch, clearScratch, killActiveProcesses, VIDEO_CODEC_CONTAINERS, AUDIO_CODEC_CONTAINERS }
