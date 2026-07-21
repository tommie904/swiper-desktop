'use client'

import { Tabs, TabList, Tab, Link, Button, Tooltip } from "@heroui/react";
import './Navbar.css'
import '../../src/app/globals.css'
import SwiperData from '../../src/app/programdata.json'
import { useState } from "react";
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl';

const SwiperNavbar = () => {
    const [selected, setSelected] = useState(usePathname());
    const t = useTranslations('Navbar');
    const tCommon = useTranslations('Common');
    return (
        <div className="w-screen absolute" id="swiper-navbar-parent">

            <div className="flex justify-center items-center gap-2 h-16" id="swiper-navbar">
                <Link variant='outline' className={'no-underline swiper-style px-8 py-2 h-full'} href="/">{tCommon('appName')}</Link>
                <Tabs className="swiper-style h-full px-4 flex items-center justify-center" aria-label={t('navTabsLabel')} variant="primary" selectedKey={selected} onSelectionChange={setSelected}>
                    <TabList aria-label={t('navTabListLabel')} className=" bg-transparent flex flex-row items-center justify-center">
                        <Tab role="tab" aria-label={t('downloaderTabAria')} id={SwiperData.navEndpoints.downloader} href={SwiperData.navEndpoints.downloader}><Tooltip delay={SwiperData.tooltipDelay}>
                            <Tooltip.Trigger>{t('downloader')}</Tooltip.Trigger>
                            <Tooltip.Content>{t('downloaderTooltip')}</Tooltip.Content>
                            </Tooltip>
                            </Tab>
                        <Tab role="tab" aria-label={t('settingsTabAria')} id={SwiperData.navEndpoints.settings} href={SwiperData.navEndpoints.settings}>
                            <Tooltip delay={SwiperData.tooltipDelay}>
                                <Tooltip.Trigger>{t('settings')}</Tooltip.Trigger>
                                <Tooltip.Content>{t('settingsTooltip')}</Tooltip.Content>
                                </Tooltip>
                                </Tab>
                        <Tab role="tab" aria-label={t('statsTabAria')} id={SwiperData.navEndpoints.serviceStatus} href={SwiperData.navEndpoints.serviceStatus}><Tooltip delay={SwiperData.tooltipDelay}>
                            <Tooltip.Trigger>{t('stats')}</Tooltip.Trigger>
                            <Tooltip.Content>{t('statsTooltip')}</Tooltip.Content>
                            </Tooltip>
                            </Tab>
                        <Tab role="tab" aria-label={t('aboutTabAria')} id={SwiperData.navEndpoints.about} href={SwiperData.navEndpoints.about}><Tooltip delay={SwiperData.tooltipDelay}>
                            <Tooltip.Trigger>{t('about')}</Tooltip.Trigger>
                            <Tooltip.Content>{t('aboutTooltip')}</Tooltip.Content>
                            </Tooltip>
                            </Tab>
                    </TabList>
                </Tabs>
            </div>
        </div>
    );
}

export default SwiperNavbar;
