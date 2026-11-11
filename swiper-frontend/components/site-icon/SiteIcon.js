'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getFaviconCandidates } from '../../utils/favicon'

// typing a url shouldn't fire a request per keystroke
const SETTLE_MS = 400

function useSettledValue(value, delay) {
    const [settled, setSettled] = useState(value)
    useEffect(() => {
        const timer = setTimeout(() => setSettled(value), delay)
        return () => clearTimeout(timer)
    }, [value, delay])
    return settled
}

// a host that never answers would leave the icon blank, so slow sources count as failed
const LOAD_TIMEOUT_MS = 3000

// steps to the next candidate when one fails or times out
const IconImage = ({ candidates, size, className }) => {
    const [index, setIndex] = useState(0)
    const loaded = useRef(false)
    const next = useCallback(() => setIndex((i) => Math.min(i + 1, candidates.length - 1)), [candidates.length])

    useEffect(() => {
        if (index >= candidates.length - 1) return
        const timer = setTimeout(() => { if (!loaded.current) next() }, LOAD_TIMEOUT_MS)
        return () => clearTimeout(timer)
    }, [index, candidates.length, next])

    return (
        <Image className={className} src={candidates[index]} width={size} height={size} alt=''
            onLoad={() => { loaded.current = true }} onError={next} />
    )
}

const SiteIcon = ({ hostname, privateMode = false, size = 18, className = '' }) => {
    const settledHostname = useSettledValue(hostname, SETTLE_MS)
    const candidates = getFaviconCandidates(settledHostname, { privateMode })
    // key remounts IconImage so a new host starts from its first candidate
    return <IconImage key={candidates.join('|')} candidates={candidates} size={size} className={className} />
}

export default SiteIcon
