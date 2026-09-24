'use client'

import { Link, Tooltip } from "@heroui/react";
import { useTranslations } from 'next-intl';
import SwiperData from "../../src/app/programdata.json"
import { showChangelog } from "../changelog-dialog/ChangelogDialog";

const version = process.env.NEXT_PUBLIC_APP_VERSION

const Footer = () => {
    const tCommon = useTranslations('Common')
    const tLayout = useTranslations('Layout')

    return (
        // pointer-events-none so the empty middle doesn't eat clicks; -auto on the links
        <footer className="absolute w-full z-50 px-8 py-4 flex justify-between items-center bottom-0 pointer-events-none">
            <Tooltip>
                <Tooltip.Trigger className='pointer-events-auto'>
                    <Link href={SwiperData.portfolioUrl} target="_blank" rel="noopener noreferrer" className={"no-underline hover:underline"}>{tCommon('madeBy')}</Link>
                </Tooltip.Trigger>
                <Tooltip.Content>{tLayout('visitPortfolio')}</Tooltip.Content>
            </Tooltip>
            <div className='flex flex-row gap-4 items-center pointer-events-auto'>
                <Tooltip delay={SwiperData.tooltipDelay}>
                    <Tooltip.Trigger>
                        <Link onPress={() => {
                            showChangelog(tLayout('version', { version }))
                        }} className={"no-underline hover:underline opacity-90"}>{tLayout('version', { version })}</Link>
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
