'use client'

import './Titlebar.css'

// The whole strip is draggable, this is what moves the window since the real titlebar is hidden
const Titlebar = ({title = "Swiper"}) => {
    return (
        <div id="swiper-titlebar">
            <p>{title}</p>
        </div>
    )
}

export default Titlebar
