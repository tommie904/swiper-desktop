'use client'

import { Tab, Tabs } from "@nextui-org/react";
import './Navbar.css'
import '../../src/app/globals.css'
import StaticData from '../../src/app/data.json'
import { useState } from "react";
import { usePathname } from 'next/navigation'

const SwiperNavbar = () => {
    const [selected, setSelected] = useState(usePathname());
    return (
        <div className="w-screen" id="swiper-navbar-parent">
            <div className="flex rounded-full justify-center swiper-card" id="swiper-navbar">
                <Tabs variant="underlined" radius="full" disableCursorAnimation selectedKey={selected} onSelectionChange={setSelected}>
                    <Tab title='Downloader' key={StaticData['navEndpoints']['downloader']} href={StaticData['navEndpoints']['downloader']}></Tab>
                    <Tab title='Settings'  key={StaticData['navEndpoints']['settings']} href={StaticData['navEndpoints']['settings']}></Tab>
                    <Tab title='Service Status'  key={StaticData['navEndpoints']['serviceStatus']} href={StaticData['navEndpoints']['serviceStatus']}></Tab>
                    <Tab title='About'  key={StaticData['navEndpoints']['about']} href={StaticData['navEndpoints']['about']}></Tab>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;