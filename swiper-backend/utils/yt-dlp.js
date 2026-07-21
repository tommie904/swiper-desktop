const util = require('node:util')
const { exec } = require('child_process');
const execPromise = util.promisify(exec);
const path = require('node:path')
const { YTDLPTitleFormats } = require('../objects/dlp_definitions');
const { formatResponse } = require('./response');
const fs_nopromises = require('node:fs');
const fs = require('node:fs').promises;
var ffmpeg = require('fluent-ffmpeg');
const AdmZip = require('adm-zip');

// Environment variables
require('dotenv').config()
const { getYtDlpBinary } = require('./utils');
const { ProcessingPhrases, ProcessingCodes } = require('../objects/status_definitions');
const config = require('../config');
const FFMPEG_LOCATION = require('ffmpeg-static'); //process.env.FFMPEG_LOCATION
const FFPROBE_LOCATION = require('ffprobe-static').path;
const YTDLP_LOCATION =  getYtDlpBinary() //process.env.YTDLP_LOCATION
// Where in-progress downloads go. Packaged app can't write next to itself, so use userData instead
const BIN_LOCATION = config.isPackaged
    ? path.join(config.getUserDataDir(), 'scratch')
    : path.join(__dirname, "../.bin")

// Zips/extraResources copies don't reliably preserve the unix executable bit, especially when built on Windows, so re-assert it here
function ensureExecutable(filePath) {
    if (process.platform === 'win32' || !filePath || !fs_nopromises.existsSync(filePath)) return
    try {
        fs_nopromises.chmodSync(filePath, 0o755)
    } catch (ex) {
        console.error(`Failed to chmod ${filePath}:`, ex)
    }
}

// Create a shared directory with both ffmpeg and ffprobe so yt-dlp can find them
const FFMPEG_DIR = path.join(BIN_LOCATION, 'ffmpeg')
if (!fs_nopromises.existsSync(FFMPEG_DIR)) fs_nopromises.mkdirSync(FFMPEG_DIR, { recursive: true })
const ffmpegLinkPath = path.join(FFMPEG_DIR, path.basename(FFMPEG_LOCATION))
const ffprobeLinkPath = path.join(FFMPEG_DIR, path.basename(FFPROBE_LOCATION))
if (!fs_nopromises.existsSync(ffmpegLinkPath)) fs_nopromises.copyFileSync(FFMPEG_LOCATION, ffmpegLinkPath)
if (!fs_nopromises.existsSync(ffprobeLinkPath)) fs_nopromises.copyFileSync(FFPROBE_LOCATION, ffprobeLinkPath)
ensureExecutable(ffmpegLinkPath)
ensureExecutable(ffprobeLinkPath)
ensureExecutable(YTDLP_LOCATION)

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
}

// Creator mode: near-lossless crf/preset per video codec, for footage headed to an editor rather than a viewer
const CREATOR_MODE_VIDEO_ARGS = {
    libx264: ['-crf', '16', '-preset', 'slow'],
    libx265: ['-crf', '18', '-preset', 'slow'],
    'libvpx-vp8': ['-crf', '4', '-b:v', '0'],
    'libvpx-vp9': ['-crf', '12', '-b:v', '0'],
}

// Creator mode audio args, per codec. FLAC's already lossless so it's left alone
const CREATOR_MODE_AUDIO_ARGS = {
    aac: ['-b:a', '320k'],
    opus: ['-b:a', '320k'],
    vorbis: ['-q:a', '10'],
}

// Extra yt-dlp flags from settings, all off by default. Add more as another if line
function buildExtraFlags(options) {
    const flags = []
    if (options.downloadSubtitles) flags.push(`--write-subs --sub-langs ${options.subtitleLanguage || 'en'}`)
    if (options.embedChapters) flags.push('--embed-chapters')
    if (options.sponsorblockRemove) flags.push('--sponsorblock-remove sponsor')
    if (options.rateLimit) flags.push(`--limit-rate ${options.rateLimit}`)
    if (options.extraArgs) flags.push(options.extraArgs) // raw passthrough for anything not covered above
    return flags
}

// Zips up a whole folder, used for playlists since every item isn't re-encoded
function zipDirectory(sourceDir, outPath) {
    const zip = new AdmZip()
    zip.addLocalFolder(sourceDir)
    zip.writeZip(outPath)
}

// Real error's already logged by execAwait, keep this simple
const DOWNLOAD_FAILED_REASON = "The source couldn't be downloaded — it may be unavailable, private, or blocked."

async function executeYTDLP(args) {
    try {
        const execCode = await execAwait(`"${YTDLP_LOCATION}" ${args}`)
        return new Promise((resolve, reject) => {
            if (execCode > -1) {
                resolve();
            } else {
                reject(new Error(DOWNLOAD_FAILED_REASON))
            }
        });
    }catch(ex) {
        return new Promise((resolve, reject) => {
            reject(new Error(DOWNLOAD_FAILED_REASON))
        });
    }
}

// TODO : videoFormat will be an object with codec and extension name for the values
// onUpdate is optional, lets the caller (the queue job) push live status/progress into the db as processing proceeds
const dlpDownload = async (tokenId, url, outputPath, options /*= { height: 1080, preferredCodec: 'libx264', audioCodec: 'opus', videoUnmuted: true, embedMetadata: true, titleFormat: YTDLPTitleFormats.NORMAL, videoExtension: 'mp4', audioExtension: 'mp3', audioOnly: false, audioQuality: 0, disablePostProcessing: false }*/, onUpdate = () => {}) => {
    try {
        // Check if options is avaliable
        if (!options)
            return

        // Validate
        if (!outputPath)
            outputPath = BIN_LOCATION
            console.log("Output path: ", outputPath)

        if (!options.height)
            options.height = 1080

        if (!tokenId) // tokenId is required
            return null

        // Empty command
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
        //command.push(options.audioOnly ? `--extract-audio --no-keep-video` : '')
        //command.push(options.audioOnly ? `--audio-format ${options.audioExtension}` : '')
        command.push(options.audioOnly ? `--audio-quality ${options.audioQuality}` : '')
        command.push(options.embedMetadata ? '--embed-thumbnail ' : '')
        command.push(options.embedMetadata ? '--add-metadata --compat-options embed-metadata' : '')

        command.push(...buildExtraFlags(options))

        // Compile command
        //command.push(!options.audioOnly || options.videoUnmuted ? `-f bestvideo+bestaudio/best` : '') // merge audio stream if video isnt set as mute and the option isnt audio only
        // command.push('-v')
        //command.push('--list-formats')
        command.push(`--ffmpeg-location "${FFMPEG_DIR}"`)
        command.push('--ignore-errors')
        // no --no-playlist here anymore, yt-dlp figures out on its own whether the url is a playlist
        //command.push(`-f "best[height<=${options.height}]+bestaudio/best[height>=${options.height}]+bestaudio"`); // Get the closest resolution, wheather it's greater than or less than the requested height, it'll be resized with FFMPEG later
        //command.push('-f bestvideo*+bestaudio/best')
        command.push(`-o "${path.join(output_dir, options.titleFormat).replace(/\\$/g, '')}"`); // Output formatting
        command.push(`"${url}"`); // URL input
        console.log(command) // Debugging (prints the compiled command to the console)

        // Let the frontend know the download has actually started
        onUpdate({ status: ProcessingPhrases.DOWNLOADING, statusCode: ProcessingCodes.DOWNLOADING })

        // Execute combined command
        await executeYTDLP(command.join(' '))

        // Return the video file path
        var files = await fs.readdir(output_dir);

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

        if (files.length > 0)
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
                    // Now onto the ffmpeg step, tell the frontend conversion has started
                    onUpdate({ status: ProcessingPhrases.CONVERTING, statusCode: ProcessingCodes.CONVERTING, progress: 0 })

                    // Probe the raw download for its actual height before deciding whether to compress it
                    var actualHeight = null
                    var hasVideoStream = false
                    await new Promise((res) => {
                        ffmpeg(downloadResponse.localPath).ffprobe(function (err, data) {
                            if (err) console.log(err)
                            var vStream = data?.streams?.find(s => s.codec_type === 'video')
                            if (vStream) {
                                actualHeight = vStream.height
                                hasVideoStream = true
                            }
                            res()
                        })
                    })

                    // no video stream but video was requested - ffmpeg won't error, it'll just silently hand back audio in a video container
                    if (!options.audioOnly && !hasVideoStream) {
                        return failOrFallback('Requested video output but the source has no video stream')
                    }

                    // FFMPEG video object
                    var video = ffmpeg(downloadResponse.localPath)

                    // yt-dlp always grabs full video+audio regardless of audioOnly, so just trust the setting here
                    if (!options.audioOnly) { // If the user wants a video file back
                        console.log("TRYING VIDEO")

                        // Re-encode the video to the requested formats

                        // Mute the video ?
                        if (!options.videoUnmuted) {
                            video.noAudio();
                        }

                        video
                            .audioCodec(options.audioCodec.trim())
                            .videoCodec(options.preferredCodec.trim())
                            .format(options.videoExtension.trim())

                        // Creator mode: swap the encoder's default crf for a near-lossless one, bigger files but safe for re-editing
                        if (options.creatorMode) {
                            const videoArgs = CREATOR_MODE_VIDEO_ARGS[options.preferredCodec.trim()]
                            if (videoArgs) video.outputOptions(videoArgs)
                            if (options.videoUnmuted) {
                                const audioArgs = CREATOR_MODE_AUDIO_ARGS[options.audioCodec.trim()]
                                if (audioArgs) video.outputOptions(audioArgs)
                            }
                        }

                        // Compress the video if the requested height is smaller than the actual video height
                        if (options.height < actualHeight) {
                            video.size(`?x${Number(options.height)}`) // ?x<height> keeps width proportional, height was in the wrong slot before
                        }
                    } else { // If the user wants an audio file back
                        console.log("TRYING AUDIO")

                        // Re-encode the audio to the requested formats
                        video
                            .audioCodec(options.audioCodec.trim())
                            .outputFormat(options.audioExtension.trim())
                            .noVideo()

                        if (options.creatorMode) {
                            const audioArgs = CREATOR_MODE_AUDIO_ARGS[options.audioCodec.trim()]
                            if (audioArgs) video.outputOptions(audioArgs)
                        }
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
                        if (options.audioOnly) {
                            // Create a path with new extensions
                            var requestedExtension = options.audioExtension.trim()
                            var newAudioExtension = downloadResponse.localPath.replace(/\.[^.]+$/, `.${requestedExtension}`)
                            var newAudioFilename = downloadResponse.videoName.replace(/\.[^.]+$/, `.${requestedExtension}`)

                            // Rename with new extension
                            await fs.rename(downloadResponse.localPath, newAudioExtension)

                            // Update downloadResponse objects
                            downloadResponse.localPath = newAudioExtension
                            downloadResponse.videoName = newAudioFilename
                        } else {
                            // Create a path with new extensions
                            var requestedExtension = options.videoExtension.trim()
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
                        console.log(err) // keep the user-facing message simple
                        return failOrFallback('Converting the file failed.')
                    })

                    // Save the video, do this last since the listeners above need to be attached first
                    video.save(temp_ffmpeg_data)
                } catch (ex) {
                    console.log(ex) // same, keep it simple for the user
                    return failOrFallback('Converting the file failed unexpectedly.')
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
                fileType = codecType
                actualHeight = height

                // Populate data for the response
                var codecName = stream.codec_long_name
                var duration = Number(data.format?.duration ?? stream.duration ?? 0)
                if (!Number.isFinite(duration)) duration = 0
                downloadResponse.fileInfo.fileCodec = codecName
                downloadResponse.fileInfo.mediaLength = duration
                downloadResponse.fileInfo.fileType = codecType
                downloadResponse.fileInfo.fileHeight = height

                resolve()
            });
        })

        // Delete the temp file if one was made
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