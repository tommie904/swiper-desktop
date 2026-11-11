'use client'

import { Label, Link, Separator } from "@heroui/react";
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
                    <Link variant="ghost" href={`${SwiperData.githubUrl}/blob/main/THIRD_PARTY_NOTICES.md`} target="_blank" rel="noopener noreferrer" className="swiper-style">{t('thirdPartyNotices')}</Link>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <Label>{tCommon('madeBy')}</Label>
                        <Label isDisabled>{t('version', { version: process.env.NEXT_PUBLIC_APP_VERSION })}</Label>
                    </div>
                </div>
            </SwiperCard>
        </div>
    );
}

export default AboutPage;
