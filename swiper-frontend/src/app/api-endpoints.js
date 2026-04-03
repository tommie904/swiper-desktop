export const FETCHER = (...args) => fetch(...args).then(res => res.json())

const API_BASEURL = 'http://localhost:2900/api/v1/'

export const STATIC_SWIPER_ENDLPOINTS = {
    processRequest: API_BASEURL + 'processing/process',
    processStatus: API_BASEURL + 'processing/status/',
    statsRequest: API_BASEURL + 'stats/'
}

export const resolveProcessStatusRequest = (tokenId) => {
    //console.log(STATIC_SWIPER_ENDLPOINTS.processStatus + tokenId)
    return STATIC_SWIPER_ENDLPOINTS.processStatus + tokenId
}