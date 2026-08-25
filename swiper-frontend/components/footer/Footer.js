'use client'

import { Link, Tooltip } from "@heroui/react";
import { useTranslations } from 'next-intl';
import SwiperData from "../../src/app/programdata.json"
import useModalStore from "../../stores/modalStore";
import { showChangelog } from "../changelog-dialog/ChangelogDialog";

const SHOW_PRIVACY_LINK = false

// Pulled out of layout.js since a component can't useTranslations() for JSX it renders inside its own provider
const Footer = () => {
    const toggleModal = useModalStore((s) => s.toggleModal)
    const tCommon = useTranslations('Common')
    const tLayout = useTranslations('Layout')

    return (
        // pointer-events-none here + auto on the links below, otherwise the empty middle of the footer eats clicks meant for stuff underneath it
        <footer className="absolute w-full z-50 px-8 py-4 flex justify-between items-center bottom-0 pointer-events-none">
            <Tooltip>
                <Tooltip.Trigger className='pointer-events-auto'>
                    <Link href={SwiperData.portfolioUrl} target="_blank" rel="noopener noreferrer" className={"no-underline hover:underline"}>{tCommon('madeBy')}</Link>
                </Tooltip.Trigger>
                <Tooltip.Content>{tLayout('visitPortfolio')}</Tooltip.Content>
            </Tooltip>
            <div className='flex flex-row gap-4 items-center pointer-events-auto'>
                {SHOW_PRIVACY_LINK && (
                    <Tooltip>
                        <Tooltip.Trigger>
                            <Link onPress={() => {
                                toggleModal(tLayout('privacyModalBody'))
                            }} className={"no-underline hover:underline opacity-90"}>{tLayout('privacy')}</Link>
                        </Tooltip.Trigger>
                        <Tooltip.Content>
                            <p>{tLayout('privacyTooltip')}</p>
                        </Tooltip.Content>
                    </Tooltip>
                )}

                <Tooltip delay={SwiperData.tooltipDelay}>
                    <Tooltip.Trigger>
                        <Link onPress={() => {
                            showChangelog(tLayout('version', { version: SwiperData.frontendVersion }))
                        }} className={"no-underline hover:underline opacity-90"}>{tLayout('version', { version: SwiperData.frontendVersion })}</Link>
                    </Tooltip.Trigger>
                    <Tooltip.Content>
                        <p>{tLayout('changelogTooltip')}</p>
                    </Tooltip.Content>
                </Tooltip>
            </div>
        </footer>
    )
}

export default Footer
