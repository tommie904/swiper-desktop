'use client'

import { useState, useEffect } from 'react'

// false during SSR and the first client render, true after mount.
// lets a component defer client-only reads (localStorage, window.electronAPI) without a hydration mismatch
export function useHydrated() {
    const [hydrated, setHydrated] = useState(false)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => setHydrated(true), [])
    return hydrated
}
