'use client'

import Image from "next/image";
import { Link, Separator } from "@heroui/react";
import SwiperCard from "../../../components/swiper-card/SwiperCard";
import SwiperData from "../programdata.json"
import { useTranslations } from 'next-intl';
import { showChangelog } from "../../../components/changelog-dialog/ChangelogDialog";

const AboutPage = () => {
    const t = useTranslations('About');
    const tNav = useTranslations('Navbar');
    const tCommon = useTranslations('Common');
    const version = t('version', { version: process.env.NEXT_PUBLIC_APP_VERSION });

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <title>{tNav('about')}</title>
            <meta
                name="description"
                content={t('metaDescription')} />
            <div className="flex flex-col items-center gap-2">
                <Image
                    src="/icon.png"
                    alt={tCommon('appName')}
                    width={96}
                    height={96}
                    className="object-cover"
                    priority
                />
                <p className="text-lg font-bold tracking-widest">{tCommon('appName')}</p>
            </div>
            <SwiperCard className={'w-full'} title={tNav('about')} subtext={t('metaDescription')}>
                <div className="flex flex-col gap-4">
                    <Link variant="ghost" href={SwiperData.githubUrl} target="_blank" rel="noopener noreferrer" className="swiper-style">{t('sourceCode')}</Link>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <p className="text-sm opacity-75">{t('credits')}</p>
                        <Link href={SwiperData.ytDlpUrl} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline w-fit">{t('ytDlpCredit')}</Link>
                        <Link href={SwiperData.ffmpegUrl} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline w-fit">{t('ffmpegCredit')}</Link>
                    </div>
                    <Separator></Separator>
                    <div className="flex flex-col gap-1">
                        <Link href={SwiperData.portfolioUrl} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline w-fit">{tCommon('madeBy')}</Link>
                        {/* the footer used to be the only way into the changelog */}
                        <Link onPress={() => showChangelog(version)} className="no-underline hover:underline w-fit opacity-60">{version}</Link>
                    </div>
                </div>
            </SwiperCard>
        </div>
    );
}

export default AboutPage;
