'use client'

import './stats.css'
import '../globals.css'
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr';
import { FETCHER, STATIC_SWIPER_ENDLPOINTS } from '../api-endpoints';
import { Spinner } from '@heroui/react';
import { filesize } from 'filesize';
import dayjs from 'dayjs';
import { useTranslations } from 'next-intl';

// One stat tile, just a big number with a label under it
const StatTile = ({ label, value }) => (
    <div className='flex flex-col gap-1'>
        <p className='text-3xl font-black'>{value}</p>
        <p className='text-sm opacity-75'>{label}</p>
    </div>
)

const UserStatsPage = () => {
    const t = useTranslations('Stats');
    const tNav = useTranslations('Navbar');
    const { data, error, isLoading } = useSWR(STATIC_SWIPER_ENDLPOINTS.statsRequest, FETCHER, { dedupingInterval: 5000, refreshWhenHidden: true, })
    const stats = data?.message

    // Last 7 days of downloadsByDay, oldest first
    const last7Days = Array.from({ length: 7 }, (_, i) => dayjs().subtract(6 - i, 'day').format('YYYY-MM-DD'))
    const dailyCounts = last7Days.map((day) => ({ day, count: stats?.downloadsByDay?.[day] ?? 0 }))

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <title>{tNav('stats')}</title>
            <meta
                name="description"
                content={t('metaDescription')} />
            <SwiperCard className={'w-full'} title={tNav('stats')} subtext={t('subtext')}>
                {isLoading && <Spinner />}
                {error && <p className='text-sm text-red-500'>{t('failedToFetch')}</p>}
                {stats &&
                    <div className='flex flex-col gap-6'>
                        <div className='grid grid-cols-2 gap-4'>
                            <StatTile label={t('totalDownloaded')} value={filesize(stats.totalBytesDownloaded ?? 0)} />
                            <StatTile label={t('currentlyOnDisk')} value={filesize(stats.currentBytesOnDisk ?? 0)} />
                            <StatTile label={t('totalDownloads')} value={stats.totalDownloads ?? 0} />
                            <StatTile label={t('averageSize')} value={filesize(stats.averageBytesPerDownload ?? 0)} />
                        </div>

                        <div className='flex flex-col gap-2'>
                            <p className='text-sm opacity-75'>{t('last7Days')}</p>
                            {dailyCounts.map(({ day, count }) => (
                                <div key={day} className='flex justify-between text-sm'>
                                    <p className='opacity-75'>{dayjs(day).format('MMM D')}</p>
                                    <p>{t('downloadsCount', { count })}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                }
            </SwiperCard>
        </div>
    );
}

export default UserStatsPage;
