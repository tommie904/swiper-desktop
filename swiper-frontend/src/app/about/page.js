'use client'

import { Button, ButtonGroup, Label, Link, Separator } from "@heroui/react";
import './about.css'
import '../globals.css'
import SwiperCard from "../../../components/swiper-card/SwiperCard";
import SwiperData from "../programdata.json"
import { useTranslations } from 'next-intl';

const AboutPage = () => {
    const t = useTranslations('About');
    const tNav = useTranslations('Navbar');
    const tCommon = useTranslations('Common');

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <title>{tNav('about')}</title>
            <meta
                name="description"
                content={t('metaDescription')} />
            <SwiperCard className={'w-full'} title={tNav('about')} subtext={t('metaDescription')}>
                <div className="flex flex-col gap-4">
                    <Link variant="ghost" href={SwiperData.githubUrl} target="_blank" rel="noopener noreferrer" className="swiper-style">{t('sourceCode')}</Link>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <Label>{tCommon('madeBy')}</Label>
                        <Label isDisabled>{t('serverVersion', { version: SwiperData.backendVersion })}</Label>
                        <Label isDisabled>{t('uiVersion', { version: SwiperData.frontendVersion })}</Label>
                    </div>
                </div>
            </SwiperCard>
        </div>
    );
}

export default AboutPage;
