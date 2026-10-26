// yt-dlp --print filename output for https://youtu.be/ecHycJyHXbk with each template, minus extension
const TITLE_FORMAT_EXAMPLES = {
    normal: "wermi's trash palace - ripsquad - jun13rs",
    nerdy: '[video] [20220308] [ecHycJyHXbk] [@tpalace] [2-12] ripsquad - jun13rs',
    pretty: "[ecHycJyHXbk] wermi's trash palace - ripsquad - jun13rs",
    shortened: 'ecHycJyHXbk',
}

// auto = what yt-dlp delivered, webm for this video
export function titleFormatPreview(format, extension) {
    const example = TITLE_FORMAT_EXAMPLES[format]
    if (!example) return ''
    return `${example}.${!extension || extension === 'auto' ? 'webm' : extension}`
}
