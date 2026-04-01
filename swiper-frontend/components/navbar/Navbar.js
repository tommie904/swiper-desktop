'use client'

import { Tabs, TabList, Tab } from "@heroui/react";
import './Navbar.css'
import '../../src/app/globals.css'
import SwiperData from '../../src/app/data.json'
import { useState } from "react";
import { usePathname } from 'next/navigation'

const SwiperNavbar = () => {
    const [selected, setSelected] = useState(usePathname());
    return (
        <div className="w-screen absolute" id="swiper-navbar-parent">
            <div className="flex rounded-full justify-center swiper-card" id="swiper-navbar">
                <Tabs variant="primary" selectedKey={selected} onSelectionChange={setSelected}>
                    <TabList className=" bg-transparent">
                        <Tab id={SwiperData.navEndpoints.downloader} href={SwiperData.navEndpoints.downloader}>Downloader</Tab>
                        <Tab id={SwiperData.navEndpoints.settings} href={SwiperData.navEndpoints.settings}>Settings</Tab>
                        <Tab id={SwiperData.navEndpoints.serviceStatus} href={SwiperData.navEndpoints.serviceStatus}>Status</Tab>
                        <Tab id={SwiperData.navEndpoints.about} href={SwiperData.navEndpoints.about}>About</Tab>
                    </TabList>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;