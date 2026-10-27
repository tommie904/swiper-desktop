// yt-dlp --print filename output for https://youtu.be/jNQXAC9IVRw with each template, minus extension
const TITLE_FORMAT_EXAMPLES = {
    normal: 'jawed - Me at the zoo',
    nerdy: '[video] [20050424] [jNQXAC9IVRw] [@jawed] [19] Me at the zoo',
    pretty: '[jNQXAC9IVRw] jawed - Me at the zoo',
    shortened: 'jNQXAC9IVRw',
}

// auto = what yt-dlp delivered, webm for this video
export function titleFormatPreview(format, extension) {
    const example = TITLE_FORMAT_EXAMPLES[format]
    if (!example) return ''
    return `${example}.${!extension || extension === 'auto' ? 'webm' : extension}`
}
