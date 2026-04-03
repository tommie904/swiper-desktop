'use client'

import { Tabs, TabList, Tab, Link, Button, Tooltip } from "@heroui/react";
import './Navbar.css'
import '../../src/app/globals.css'
import SwiperData from '../../src/app/data.json'
import { useState } from "react";
import { usePathname } from 'next/navigation'

const SwiperNavbar = () => {
    const [selected, setSelected] = useState(usePathname());
    return (
        <div className="w-screen absolute" id="swiper-navbar-parent">
            
            <div className="flex rounded-full justify-center items-center gap-2 h-16" id="swiper-navbar">
                <Link variant='outline' className={'no-underline swiper-style rounded-full px-8 py-2 h-full'} href="/">Swiper</Link>
                <Tabs className="swiper-style rounded-full h-full px-4 flex items-center justify-center" aria-label="swiper navigation tabs" variant="primary" selectedKey={selected} onSelectionChange={setSelected}>
                    <TabList aria-label="swiper navigation tab list" className=" bg-transparent flex flex-row items-center justify-center">
                        <Tab role="tab" aria-label="home page navigation tab" id={SwiperData.navEndpoints.downloader} href={SwiperData.navEndpoints.downloader}><Tooltip><Tooltip.Trigger>Downloader</Tooltip.Trigger><Tooltip.Content>Go to the downloader</Tooltip.Content></Tooltip></Tab>
                        <Tab role="tab" aria-label="settings page navigation tab" id={SwiperData.navEndpoints.settings} href={SwiperData.navEndpoints.settings}><Tooltip><Tooltip.Trigger>Settings</Tooltip.Trigger><Tooltip.Content>Manage your download settings</Tooltip.Content></Tooltip></Tab>
                        <Tab role="tab" aria-label="stats page navigation tab" id={SwiperData.navEndpoints.serviceStatus} href={SwiperData.navEndpoints.serviceStatus}><Tooltip><Tooltip.Trigger>Stats</Tooltip.Trigger><Tooltip.Content>View server stats and status</Tooltip.Content></Tooltip></Tab>
                        <Tab role="tab" aria-label="about page navigation tab" id={SwiperData.navEndpoints.about} href={SwiperData.navEndpoints.about}><Tooltip><Tooltip.Trigger>About</Tooltip.Trigger><Tooltip.Content>Learn about Swiper</Tooltip.Content></Tooltip></Tab>
                    </TabList>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;