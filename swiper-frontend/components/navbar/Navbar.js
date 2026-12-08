'use client'

import { Tabs, TabList, Tab, TabIndicator } from "@heroui/react";
import './Navbar.css'
import SwiperData from '../../src/app/programdata.json'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl';

const SwiperNavbar = () => {
    // tabs are links, so the url is the selection. a trailing slash (old cached redirect) shouldn't break the match
    const selected = usePathname()?.replace(/\/+$/, '') || '/'
    const t = useTranslations('Navbar');
    return (
        <div className="w-screen absolute" id="swiper-navbar-parent">

            <div className="flex justify-center items-center gap-2 h-16" id="swiper-navbar">
                {/* app name lives in the titlebar now. needs Link + tCommon back if re-enabled
                <Link variant='outline' className={'no-underline px-8 py-2 h-full'} href="/">{tCommon('appName')}</Link>
                */}
                {/* no swiper-style on purpose: transparent bar, just the tabs and the selected pill */}
                <Tabs className="h-full px-4 flex items-center justify-center" aria-label={t('navTabsLabel')} variant="primary" selectedKey={selected}>
                    <TabList aria-label={t('navTabListLabel')} className=" bg-transparent flex flex-row items-center justify-center">
                        {/* heroui only draws the selected pill through an explicit indicator */}
                        <Tab role="tab" aria-label={t('downloaderTabAria')} id={SwiperData.navEndpoints.downloader} href={SwiperData.navEndpoints.downloader}>{t('downloader')}<TabIndicator /></Tab>
                        <Tab role="tab" aria-label={t('settingsTabAria')} id={SwiperData.navEndpoints.settings} href={SwiperData.navEndpoints.settings}>{t('settings')}<TabIndicator /></Tab>
                        <Tab role="tab" aria-label={t('statsTabAria')} id={SwiperData.navEndpoints.serviceStatus} href={SwiperData.navEndpoints.serviceStatus}>{t('stats')}<TabIndicator /></Tab>
                        <Tab role="tab" aria-label={t('aboutTabAria')} id={SwiperData.navEndpoints.about} href={SwiperData.navEndpoints.about}>{t('about')}<TabIndicator /></Tab>
                    </TabList>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;
