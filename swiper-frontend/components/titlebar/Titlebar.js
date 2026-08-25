'use client'

import { useEffect, useState } from 'react'
import './Titlebar.css'

const Titlebar = ({title = "Swiper"}) => {
    const [isMac, setIsMac] = useState(false)
    useEffect(() => {
        setIsMac(window.electronAPI?.platform === 'darwin')
    }, [])

    if (isMac) return null

    return (
        <div id="swiper-titlebar">
            <p>{title}</p>
        </div>
    )
}

export default Titlebar
