// info referencing codecs to file containers
export const videoCodecContainers = {
    'libx264':     ['mp4', 'mpeg'],
    'libx265':     ['mp4'],
    'libvpx-vp8':  ['webm'],
    'libvpx-vp9':  ['webm'],
}

export const audioCodecContainers = {
    'opus':   ['webm', 'ogg'],
    'flac':   ['flac'],
    'aac':    ['m4a', 'mp4'],
    'vorbis': ['webm', 'ogg'],
    'mp3': ['mp3', 'mpeg', 'avi'],
}

export function getCompatibleVideoExtensions(codec) {
    return videoCodecContainers[codec] || []
}

export function getCompatibleAudioExtensions(codec) {
    return audioCodecContainers[codec] || []
}
