'use client'

import './Titlebar.css'

// The whole strip is draggable, this is what moves the window since we hid the real titlebar
const Titlebar = ({title = "Swiper"}) => {
    return (
        <div id="swiper-titlebar">
            <p>{title}</p>
        </div>
    )
}

export default Titlebar
