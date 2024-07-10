'use client'

import { Tab, Tabs } from "@nextui-org/react";
import './Navbar.css'
import '../../src/app/globals.css'
import SwiperData from '../../src/app/data.json'
import { useState } from "react";
import { usePathname } from 'next/navigation'

const SwiperNavbar = () => {
    const [selected, setSelected] = useState(usePathname());
    return (
        <div className="w-screen" id="swiper-navbar-parent">
            <div className="flex rounded-full justify-center swiper-card" id="swiper-navbar">
                <Tabs variant="underlined" radius="full" disableCursorAnimation selectedKey={selected} onSelectionChange={setSelected}>
                    <Tab title='Downloader' key={SwiperData['navEndpoints']['downloader']} href={SwiperData['navEndpoints']['downloader']}></Tab>
                    <Tab title='Settings'  key={SwiperData['navEndpoints']['settings']} href={SwiperData['navEndpoints']['settings']}></Tab>
                    <Tab title='Service Status'  key={SwiperData['navEndpoints']['serviceStatus']} href={SwiperData['navEndpoints']['serviceStatus']}></Tab>
                    <Tab title='About'  key={SwiperData['navEndpoints']['about']} href={SwiperData['navEndpoints']['about']}></Tab>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;