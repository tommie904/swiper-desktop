'use client'

import './Titlebar.css'

const Titlebar = ({title = "Swiper"}) => {
    return (
        <div id="swiper-titlebar">
            <p>{title}</p>
        </div>
    )
}

export default Titlebar
