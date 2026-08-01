const util = require('node:util')
const { execFile } = require('child_process');
const execFileAwait = util.promisify(execFile);
const path = require('node:path')
const fs_nopromises = require('node:fs');
const fs = require('node:fs').promises;
var ffmpeg = require('fluent-ffmpeg');
const AdmZip = require('adm-zip');

// Environment variables
require('dotenv').config()
const { getYtDlpBinary, getFfmpegBinaries } = require('./utils');
const { ProcessingPhrases, ProcessingCodes } = require('../objects/status_definitions');
const config = require('../config');

const { dir: FFMPEG_DIR, ffmpeg: FFMPEG_LOCATION, ffprobe: FFPROBE_LOCATION } = getFfmpegBinaries()
ffmpeg.setFfmpegPath(FFMPEG_LOCATION)
ffmpeg.setFfprobePath(FFPROBE_LOCATION)
const YTDLP_LOCATION = getYtDlpBinary()
// Where in-progress downloads go. Packaged app can't write next to itself, so use userData instead
const BIN_LOCATION = config.isPackaged
    ? path.join(config.getUserDataDir(), 'scratch')
    : path.join(__dirname, "../.bin")

// Zips/extraResources copies don't reliably preserve the unix executable bit, especially when built on Windows, so re-assert it ourselves
function ensureExecutable(filePath) {
    if (process.platform === 'win32' || !filePath || !fs_nopromises.existsSync(filePath)) return
    try {
        fs_nopromises.chmodSync(filePath, 0o755)
    } catch (ex) {
        console.error(`Failed to chmod ${filePath}:`, ex)
    }
}

ensureExecutable(FFMPEG_LOCATION)
ensureExecutable(FFPROBE_LOCATION)
ensureExecutable(YTDLP_LOCATION)

<<<<<<< Updated upstream
// exec() wrapper for await
async function execAwait(cmd) {
    try {
        const { stdout, stderr } = await execPromise(cmd);
        if (stdout) {
            console.log(`stderr: ${stdout}`);
        }
        if (stderr) {
            console.log(`stderr: ${stderr}`);
        }
        return 0
    } catch (ex) {
        console.error(ex);
        return -1
    }
=======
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
>>>>>>> Stashed changes
}

// Extra yt-dlp flags from settings, all off by default. Add more as another if line
function buildExtraFlags(options) {
    const flags = []
    if (options.downloadSubtitles) flags.push('--write-subs', '--sub-langs', options.subtitleLanguage || 'en')
    if (options.embedChapters) flags.push('--embed-chapters')
    if (options.sponsorblockRemove) flags.push('--sponsorblock-remove', 'sponsor')
    if (options.rateLimit) flags.push('--limit-rate', options.rateLimit)
    if (options.extraArgs) flags.push(...splitShellArgs(options.extraArgs)) // raw passthrough for anything not covered above
    return flags
}

// Zips up a whole folder, used for playlists since we're not re-encoding every item
function zipDirectory(sourceDir, outPath) {
    const zip = new AdmZip()
    zip.addLocalFolder(sourceDir)
    zip.writeZip(outPath)
}

const DOWNLOAD_FAILED_REASON = "The source couldn't be downloaded — it may be unavailable, private, or blocked."

// Thrown once the job's abort signal fires, kept apart from real failures so a cancelled
// job doesn't get reported as one the source refused
class CancelledError extends Error {
    constructor() {
        super('Download was cancelled.')
        this.name = 'CancelledError'
    }
}

<<<<<<< Updated upstream
// TODO : videoFormat will be an object with codec and extension name for the values
// onUpdate is optional, lets the caller (the queue job) push live status/progress into the db as we go
const dlpDownload = async (tokenId, url, outputPath, options /*= { height: 1080, preferredCodec: 'libx264', audioCodec: 'opus', videoUnmuted: true, embedMetadata: true, titleFormat: YTDLPTitleFormats.NORMAL, videoExtension: 'mp4', audioExtension: 'mp3', audioOnly: false, audioQuality: 0, disablePostProcessing: false }*/, onUpdate = () => {}) => {
=======
const isCancellation = (ex, signal) => ex?.name === 'CancelledError' || ex?.name === 'AbortError' || ex?.code === 'ABORT_ERR' || !!signal?.aborted

// Wipes whatever a job left in the scratch folder, both the per-token dir and the playlist zip
async function cleanupScratch(tokenId) {
    if (!tokenId) return
    await fs.rm(path.join(BIN_LOCATION, tokenId), { recursive: true, force: true }).catch(() => {})
    await fs.rm(path.join(BIN_LOCATION, `${tokenId}.zip`), { force: true }).catch(() => {})
}

// argv array, not a shell string — yt-dlp is executed directly, no shell parses these values
async function executeYTDLP(args, signal) {
>>>>>>> Stashed changes
    try {
        const { stdout, stderr } = await execFileAwait(YTDLP_LOCATION, args, { maxBuffer: 1024 * 1024 * 20, signal })
        if (stdout) console.log(`stdout: ${stdout}`)
        if (stderr) console.log(`stderr: ${stderr}`)
    } catch (ex) {
        if (isCancellation(ex, signal)) throw new CancelledError()
        console.error(ex)
        const detail = ex.stderr?.trim() || ex.message
        throw new Error(detail ? `${DOWNLOAD_FAILED_REASON} (${detail})` : DOWNLOAD_FAILED_REASON)
    }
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
    return resolved
}

// True once yt-dlp's raw output already matches what was requested, so ffmpeg has nothing to do.
// Expects options already run through resolveAutoOptions — no 'auto' left in them.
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

// onUpdate is optional, lets the caller (the queue job) push live status/progress into the db as processing proceeds
// signal is optional too, aborting it kills yt-dlp/ffmpeg and clears out the partial download
const dlpDownload = async (tokenId, url, outputPath, options /*= { height: 1080, preferredCodec: 'libx264', audioCodec: 'opus', videoUnmuted: true, embedMetadata: true, titleFormat: 'normal', videoExtension: 'mp4', audioExtension: 'mp3', audioOnly: false, disablePostProcessing: false }*/, onUpdate = () => {}, signal = null) => {
    const throwIfCancelled = () => {
        if (signal?.aborted) throw new CancelledError()
    }

    try {
        throwIfCancelled()
        // Check if options is avaliable
        if (!options)
            return

        // Validate
        if (!outputPath)
            // outputPath = 'C:\\Users\\Jay\\source\\repos\\portfolio-projects\\swiper-downloader\\swiper-backend\\.bin'
            outputPath = BIN_LOCATION
            console.log("Output path: ", outputPath)

        if (!options.height)
            options.height = 1080

        if (!tokenId) // tokenId is required
            return null

        // yt-dlp only fetches and delivers here — no format selectors, ffmpeg owns re-encoding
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

        command.push(...buildExtraFlags(options))

        // Compile command
        command.push('--ffmpeg-location', FFMPEG_DIR)
        command.push('--ignore-errors')
        // no --no-playlist here anymore, yt-dlp figures out on its own whether the url is a playlist
<<<<<<< Updated upstream
        //command.push(`-f "best[height<=${options.height}]+bestaudio/best[height>=${options.height}]+bestaudio"`); // Get the closest resolution, wheather it's greater than or less than our desired height, it'll be resized with FFMPEG later
        //command.push('-f bestvideo*+bestaudio/best')
        command.push(`-o "${path.join(output_dir, options.titleFormat).replace(/\\$/g, '')}"`); // Output formatting
        command.push(`"${url}"`); // URL input
=======
        // %(playlist_index&{} - |)s only renders inside a playlist, so same-titled items stop colliding
        // and silently overwriting each other, without touching the filename on a normal single download
        const titleTemplate = path.join(output_dir, `%(playlist_index&{} - |)s${options.titleFormat}`).replace(/\\$/g, '')
        command.push('-o', titleTemplate) // Output formatting
        command.push(url) // URL input
>>>>>>> Stashed changes
        console.log(command) // Debugging (prints the compiled command to the console)

        // Let the frontend know we've actually started pulling the file down
        onUpdate({ status: ProcessingPhrases.DOWNLOADING, statusCode: ProcessingCodes.DOWNLOADING })

        // Execute combined command
        await executeYTDLP(command)

        // Return the video file path
        var files = await fs.readdir(output_dir);

        // --ignore-errors can leave yt-dlp exiting 0 with nothing downloaded
        if (files.length === 0)
            throw new Error(DOWNLOAD_FAILED_REASON)

        // More than one file means it was a playlist, zip the whole folder instead of
        // trying to re-encode every item and call the zip "the download"
        if (files.length > 1) {
            const zipName = `${tokenId}.zip`
            const zipPath = path.join(outputPath, zipName)
            await zipDirectory(output_dir, zipPath)
            await fs.rm(output_dir, { recursive: true, force: true })

            const zipStats = await fs.stat(zipPath)
            downloadResponse.localPath = zipPath
            downloadResponse.videoName = zipName
            downloadResponse.fileInfo.fileType = 'playlist'
            downloadResponse.fileInfo.fileFormat = 'zip'
            downloadResponse.fileInfo.mediaTitle = `Playlist (${files.length} items)`
            downloadResponse.fileInfo.fileSize = zipStats.size

            console.log(downloadResponse)
            return downloadResponse
        }

        downloadResponse.localPath = path.join(output_dir, files[0])
        downloadResponse.videoName = files[0]

        // Use FFMPEG to re-encode file (if needed), matching whatever the user picked in settings
        const process = async () => {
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
<<<<<<< Updated upstream
                    // Now we're onto the ffmpeg step, tell the frontend we're converting
                    onUpdate({ status: ProcessingPhrases.CONVERTING, statusCode: ProcessingCodes.CONVERTING, progress: 0 })

                    // Probe the raw download for its actual height before deciding whether to compress it
=======
                    // Probe the raw download for its actual height, which streams it actually has, and its duration
>>>>>>> Stashed changes
                    var actualHeight = null
                    var hasVideoStream = false
                    var hasAudioStream = false
                    var sourceDuration = 0
                    var videoCodecName = null
                    var audioCodecName = null
                    await new Promise((res) => {
                        ffmpeg(downloadResponse.localPath).ffprobe(function (err, data) {
                            if (err) console.log(err)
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

                    // The requested output already matches what yt-dlp delivered — nothing for ffmpeg to do
                    if (!needsProcessing(resolvedOptions, probe)) {
                        console.log('Output already matches the request, skipping ffmpeg')
                        return resolve()
                    }

                    // Now onto the ffmpeg step, tell the frontend conversion has started
                    onUpdate({ status: ProcessingPhrases.CONVERTING, statusCode: ProcessingCodes.CONVERTING, progress: 0 })

                    // FFMPEG video object
                    var video = ffmpeg(downloadResponse.localPath)
                    var outputMaps = null

                    // yt-dlp always grabs full video+audio regardless of audioOnly, so just trust the setting here
                    if (!resolvedOptions.audioOnly) { // If the user wants a video file back
                        console.log("TRYING VIDEO")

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
                            .audioCodec(resolvedOptions.audioCodec.trim())
                            .videoCodec(resolvedOptions.preferredCodec.trim())
                            .format(resolveMuxer(resolvedOptions.videoExtension.trim()))

                        if (outputMaps) video.outputOptions(outputMaps)

<<<<<<< Updated upstream
=======
                        // Creator mode: swap the encoder's default crf for a near-lossless one, bigger files but safe for re-editing
                        if (resolvedOptions.creatorMode) {
                            const videoArgs = CREATOR_MODE_VIDEO_ARGS[resolvedOptions.preferredCodec.trim()]
                            if (videoArgs) video.outputOptions(videoArgs)
                            if (resolvedOptions.videoUnmuted) {
                                const audioArgs = CREATOR_MODE_AUDIO_ARGS[resolvedOptions.audioCodec.trim()]
                                if (audioArgs) video.outputOptions(audioArgs)
                            }
                        }

>>>>>>> Stashed changes
                        // Compress the video if the requested height is smaller than the actual video height
                        if (resolvedOptions.height < actualHeight) {
                            video.size(`?x${Number(resolvedOptions.height)}`) // ?x<height> keeps width proportional, height was in the wrong slot before
                        }
                    } else { // If the user wants an audio file back
                        console.log("TRYING AUDIO")

                        // No real audio anywhere in the source: hand back silence instead of failing
                        if (!hasAudioStream) {
                            video.input('anullsrc=channel_layout=stereo:sample_rate=44100').inputOptions(['-f', 'lavfi'])
                            video.outputOptions(['-map', '1:a', '-t', String(sourceDuration || 1)])
                        }

                        // Re-encode the audio to the requested formats
                        video
                            .audioCodec(resolvedOptions.audioCodec.trim())
                            .outputFormat(resolveMuxer(resolvedOptions.audioExtension.trim()))
                            .noVideo()
<<<<<<< Updated upstream
=======

                        if (resolvedOptions.creatorMode) {
                            const audioArgs = CREATOR_MODE_AUDIO_ARGS[resolvedOptions.audioCodec.trim()]
                            if (audioArgs) video.outputOptions(audioArgs)
                        }
>>>>>>> Stashed changes
                    }

                    // FFMPEG events
                    video.on('progress', function (progress) {
                        var percent = Math.max(0, Math.min(100, Math.round(Number(progress.percent) || 0)))
                        console.log('Processing: ' + percent + '%');
                        onUpdate({ progress: percent })
                    })

                    video.on('end', async function () {
                        onUpdate({ progress: 100 })
                        var fileData = fs_nopromises.createReadStream(temp_ffmpeg_data)
                        await fs.truncate(downloadResponse.localPath, 0);
                        await fs.writeFile(downloadResponse.localPath, fileData);

                        // Swap the extension to whatever the user asked for
                        if (resolvedOptions.audioOnly) {
                            // Create a path with new extensions
                            var requestedExtension = resolvedOptions.audioExtension.trim()
                            var newAudioExtension = downloadResponse.localPath.replace(/\.[^.]+$/, `.${requestedExtension}`)
                            var newAudioFilename = downloadResponse.videoName.replace(/\.[^.]+$/, `.${requestedExtension}`)

                            // Rename with new extension
                            await fs.rename(downloadResponse.localPath, newAudioExtension)

                            // Update downloadResponse objects
                            downloadResponse.localPath = newAudioExtension
                            downloadResponse.videoName = newAudioFilename
                        } else {
                            // Create a path with new extensions
                            var requestedExtension = resolvedOptions.videoExtension.trim()
                            var newVideoExtension = downloadResponse.localPath.replace(/\.[^.]+$/, `.${requestedExtension}`)
                            var newVideoFilename = downloadResponse.videoName.replace(/\.[^.]+$/, `.${requestedExtension}`)

                            // Rename with new extension
                            await fs.rename(downloadResponse.localPath, newVideoExtension)

                            // Update downloadResponse objects
                            downloadResponse.localPath = newVideoExtension
                            downloadResponse.videoName = newVideoFilename
                        }

                        console.log('Finished processing');
                        resolve()
                    })

                    video.on('error', async function (err) {
                        console.log(err)
                        return failOrFallback(`Converting the file failed${err?.message ? `: ${err.message}` : ''}.`)
                    })

                    // Save the video, do this last since the listeners above need to be attached first
                    video.save(temp_ffmpeg_data)
                } catch (ex) {
                    console.log(ex)
                    return failOrFallback(`Converting the file failed unexpectedly${ex?.message ? `: ${ex.message}` : ''}.`)
                }
            })
        }

        // Execute processing function
        await process()

        // Populate file info
        fs_nopromises.stat(downloadResponse.localPath, (error, fileStats) => {
            downloadResponse.fileInfo.fileSize = fileStats.size;
        });
        var format = path.extname(downloadResponse.localPath).replace('.', '')
        downloadResponse.fileInfo.fileFormat = format

        // Get updated information of video based on the new path
        var new_video = ffmpeg(downloadResponse.localPath)

        // FFProbe the file and return key information about the file
        await new Promise((resolve) => {
            new_video.ffprobe(function (err, data) {
                // Verify data exists
                if (!data) {
                    console.log(err)
                    return resolve()
                }

                // Populate needed data for processing
                var stream = data.streams[0]
                var codecType = stream.codec_type
                var height = stream.height

                // Populate data for the response
                var codecName = stream.codec_long_name
                var duration = !isNaN(stream.duration) ?? stream.duration ? stream.tags.DURATION : -1
                downloadResponse.fileInfo.fileCodec = codecName
                downloadResponse.fileInfo.mediaLength = duration
                downloadResponse.fileInfo.fileType = codecType
                downloadResponse.fileInfo.fileHeight = height

                resolve()
            });
        })

        // Delete the temp file if we made one
        if (fs_nopromises.existsSync(temp_ffmpeg_data)) {
            await fs.unlink(temp_ffmpeg_data)
        }

        console.log(downloadResponse)
        return downloadResponse;
    } catch (ex) {
        console.log(ex)
        return ex;
    }
}

module.exports = { dlpDownload }
