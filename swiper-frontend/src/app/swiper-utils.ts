export const getDomainInformation = (url : string) => {
    const url_obj = new URL(url)
    const resolved_url = `https://icons.duckduckgo.com/ip3/${url_obj.hostname}.ico`

    return {
        name: url_obj.hostname.toString() || 'an unknown origin',
        faviconUrl: resolved_url,
    }
}

export const CliPrefixes = {
    success: '✓ success',
    warning: '⚠ warning',
    info: 'ⓘ info',
    error: '✗ error',
}