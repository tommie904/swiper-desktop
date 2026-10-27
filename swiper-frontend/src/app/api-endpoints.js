export const FETCHER = (...args) => fetch(...args).then(res => res.json())

const API_BASEURL = '/api/v1/'

export const STATIC_SWIPER_ENDPOINTS = {
    processRequest: API_BASEURL + 'processing/process',
    processStatus: API_BASEURL + 'processing/status/',
    processFile: API_BASEURL + 'processing/file/',
    statsRequest: API_BASEURL + 'stats/',
    toolVersions: API_BASEURL + 'tools/versions',
    updateYtDlp: API_BASEURL + 'tools/yt-dlp/update',
}

export const resolveProcessStatusRequest = (tokenId) => {
    return STATIC_SWIPER_ENDPOINTS.processStatus + tokenId
}

// deletes the file off disk, not just the history entry
export const deleteRemoteFile = (tokenId) => {
    return fetch(STATIC_SWIPER_ENDPOINTS.processFile + tokenId, { method: 'DELETE' })
}
