// info referencing codecs to file containers
export const videoCodecContainers = {
    'libx264':     ['mp4', 'mkv', 'mov', 'mpeg'],
    'libx265':     ['mp4', 'mkv', 'mov'],
    'libvpx':      ['webm', 'mkv'],
    'libvpx-vp9':  ['webm', 'mkv'],
    'libaom-av1':  ['webm', 'mkv', 'mp4'],
}

export const audioCodecContainers = {
    'opus':        ['opus', 'webm', 'ogg'],
    'flac':        ['flac'],
    'aac':         ['m4a', 'mp4', 'aac'],
    'vorbis':      ['webm', 'ogg'],
    'mp3':         ['mp3'],
    'alac':        ['m4a'],
    'pcm_s16le':   ['wav'],
}

// 'auto' means "whatever the source already has", so every container's on the table
export function getCompatibleVideoExtensions(codec) {
    if (codec === 'auto') return Object.values(videoCodecContainers).flat()
    return videoCodecContainers[codec] || []
}

export function getCompatibleAudioExtensions(codec) {
    if (codec === 'auto') return Object.values(audioCodecContainers).flat()
    return audioCodecContainers[codec] || []
}
