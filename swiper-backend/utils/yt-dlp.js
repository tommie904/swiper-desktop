const util = require('node:util')
const { exec } = require('child_process');
const execPromise = util.promisify(exec);
const path = require('node:path')
const { YTDLPTitleFormats } = require('../objects/dlp_definitions');
const { formatResponse } = require('./response');
const fs_nopromises = require('node:fs');
const fs = require('node:fs').promises;
var ffmpeg = require('fluent-ffmpeg');

// Environment variables
require('dotenv').config()
const { getYtDlpBinary } = require('./utils');
const FFMPEG_LOCATION = require('ffmpeg-static'); //process.env.FFMPEG_LOCATION
const FFPROBE_LOCATION = require('ffprobe-static').path;
const YTDLP_LOCATION =  getYtDlpBinary() //process.env.YTDLP_LOCATION
const BIN_LOCATION = path.join(__dirname, "../.bin")

// Create a shared directory with both ffmpeg and ffprobe so yt-dlp can find them
const FFMPEG_DIR = path.join(BIN_LOCATION, 'ffmpeg')
if (!fs_nopromises.existsSync(FFMPEG_DIR)) fs_nopromises.mkdirSync(FFMPEG_DIR, { recursive: true })
const ffmpegLinkPath = path.join(FFMPEG_DIR, path.basename(FFMPEG_LOCATION))
const ffprobeLinkPath = path.join(FFMPEG_DIR, path.basename(FFPROBE_LOCATION))
if (!fs_nopromises.existsSync(ffmpegLinkPath)) fs_nopromises.copyFileSync(FFMPEG_LOCATION, ffmpegLinkPath)
if (!fs_nopromises.existsSync(ffprobeLinkPath)) fs_nopromises.copyFileSync(FFPROBE_LOCATION, ffprobeLinkPath)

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

async function executeYTDLP(args) {
    try {
        const execCode = await execAwait(`${YTDLP_LOCATION} ${args}`)
        return new Promise((resolve, reject) => {
            if (execCode > -1) {
                resolve();
            } else {
                reject()
            }
        });
    }catch(ex) {
        return new Promise((resolve, reject) => {
            reject()
        });
    }
}

// TODO : videoFormat will be an object with codec and extension name for the values
const dlpDownload = async (tokenId, url, outputPath, options /*= { height: 1080, preferredCodec: 'libx264', audioCodec: 'opus', videoUnmuted: true, embedMetadata: true, titleFormat: YTDLPTitleFormats.NORMAL, videoExtension: 'mp4', audioExtension: 'mp3', audioOnly: false, audioQuality: 0, disablePostProcessing: false }*/) => {
    try {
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

        // Compile command
        //command.push(!options.audioOnly || options.videoUnmuted ? `-f bestvideo+bestaudio/best` : '') // merge audio stream if video isnt set as mute and the option isnt audio only
        // command.push('-v')
        //command.push('--list-formats')
        command.push(`--ffmpeg-location "${FFMPEG_DIR}"`)
        command.push('--ignore-errors')
        command.push('--no-playlist')
        //command.push(`-f "best[height<=${options.height}]+bestaudio/best[height>=${options.height}]+bestaudio"`); // Get the closest resolution, wheather it's greater than or less than our desired height, it'll be resized with FFMPEG later
        //command.push('-f bestvideo*+bestaudio/best')
        command.push(`-o "${path.join(output_dir, options.titleFormat).replace(/\\$/g, '')}"`); // Output formatting
        command.push(`"${url}"`); // URL input
        console.log(command) // Debugging (prints the compiled command to the console)

        // Execute combined command
        await executeYTDLP(command.join(' '))

        // Return the video file path
        var files = await fs.readdir(output_dir);
        if (files.length > 0)
            downloadResponse.localPath = path.join(output_dir, files[0])
        downloadResponse.videoName = files[0]

        // Use FFMPEG to re-encode file (if needed)
        const process = async () => {
            return new Promise((resolve, reject) => {
                try {
                    // Begin processing file
                    if (!options.disablePostProcessing) {
                        // FFMPEG video object
                        var video = ffmpeg(downloadResponse.localPath)
                        var fileType = null
                        var actualHeight = null

                        if (!options.audioOnly || fileType == 'video') { // If the user wants a video file back or if the downloaded file is detected as a video     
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

                            // Compress the video if the requested height is smaller than the actual video height
                            if (options.height < actualHeight) {
                                video.size(`${Number(options.height)}x?`)
                            }
                        } else if(options.audioOnly || fileType == 'audio') { // If the user wants an audio file back
                            console.log("TRYING AUDIO")

                            // Re-encode the audio to the requested formats
                            video
                                .audioCodec(options.audioCodec.trim())
                                .outputFormat(options.audioExtension.trim())
                                .noVideo()
                        }

                        // Save the video
                        video.save(temp_ffmpeg_data)
                    }else{
                        resolve()
                    }

                    // FFMPEG events
                    video.on('progress', function (progress) {
                        console.log('Processing: ' + (Number(progress.percent) || 0) + '%');
                    })

                    video.on('end', async function () {
                        var fileData = fs_nopromises.createReadStream(temp_ffmpeg_data)
                        await fs.truncate(downloadResponse.localPath, 0);
                        await fs.writeFile(downloadResponse.localPath, fileData);

                        // Change extensions
                        if (!options.disablePostProcessing) {
                            if (options.audioOnly || fileType == 'audio') {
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
                        }

                        console.log('Finished processing');
                        resolve()
                    })

                    video.on('error', async function (err) {
                        console.log(err)
                        return reject(downloadResponse)
                    })
                } catch (ex) {
                    console.log(ex)
                    return reject(downloadResponse)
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
                var duration = !isNaN(stream.duration) ?? stream.duration ? stream.tags.DURATION : -1
                downloadResponse.fileInfo.fileCodec = codecName
                downloadResponse.fileInfo.mediaLength = duration
                downloadResponse.fileInfo.fileType = codecType
                downloadResponse.fileInfo.fileHeight = height

                resolve()
            });
        })

        // Delete the temp file
        await fs.unlink(temp_ffmpeg_data)

        console.log(downloadResponse)
        return downloadResponse;
    } catch (ex) {
        console.log(ex)
        return ex;
    }
}

module.exports = { dlpDownload }