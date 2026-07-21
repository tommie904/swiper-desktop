export const getDomainInformation = (url : string) => {
    if (!url) return null
    const url_obj = new URL(url)
    const resolved_url = `https://icons.duckduckgo.com/ip3/${url_obj.hostname}.ico`

    return {
        hostname: url_obj.hostname.toString() || 'an unknown origin',
        favicon: resolved_url,
    }
}

export const CliPrefixes = {
    success: ' ✓ success',
    warning: ' • warning',
    info: ' • info ',
    error: ' • error ',
}