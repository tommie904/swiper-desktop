'use client'

import './Titlebar.css'
import { useHydrated } from '../../utils/use-hydrated'

const Titlebar = ({title = "Swiper"}) => {
    // mac uses the native title bar, so this custom one is non-mac only
    const isMac = useHydrated() && window.electronAPI?.platform === 'darwin'

    if (isMac) return null

    return (
        <div id="swiper-titlebar">
            <p>{title}</p>
        </div>
    )
}

export default Titlebar
