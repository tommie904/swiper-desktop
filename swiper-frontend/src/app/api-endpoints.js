export const FETCHER = (...args) => fetch(...args).then(res => res.json())

const API_BASEURL = '/api/v1/'

export const STATIC_SWIPER_ENDLPOINTS = {
    processRequest: API_BASEURL + 'processing/process',
    processStatus: API_BASEURL + 'processing/status/',
    processFile: API_BASEURL + 'processing/file/',
    statsRequest: API_BASEURL + 'stats/'
}

export const resolveProcessStatusRequest = (tokenId) => {
    //console.log(STATIC_SWIPER_ENDLPOINTS.processStatus + tokenId)
    return STATIC_SWIPER_ENDLPOINTS.processStatus + tokenId
}

// Deletes the file off disk, not just the history entry
export const deleteRemoteFile = (tokenId) => {
    return fetch(STATIC_SWIPER_ENDLPOINTS.processFile + tokenId, { method: 'DELETE' })
}