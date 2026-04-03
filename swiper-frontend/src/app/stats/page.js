'use client'

import './server-status.css'
import '../globals.css'
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr';
import { FETCHER, STATIC_SWIPER_ENDLPOINTS } from '../api-endpoints';
import { Label, Spinner } from '@heroui/react';
import * as changeCase from "change-case";

const ServerStatusPage = () => {
    const { data, error, isLoading } = useSWR(STATIC_SWIPER_ENDLPOINTS.statsRequest, FETCHER, { dedupingInterval: 5000, refreshWhenHidden: true, })
    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <title>Stats</title>
            <meta
                name="description"
                content="Check swiper's live stats" />
            <SwiperCard className={'w-full'} title={'Stats'} subtext={"Check swiper's live stats"}>
                {isLoading && <Spinner />}
                {error && <p className='text-sm text-red-500'>Failed to fetch status.</p>}
                {data?.message && Object.entries(data.message).map(([key, value], i) => (
                    (key.toLowerCase().includes('download') || key.toLowerCase().includes('update')) &&
                    <Label key={i}>{changeCase.capitalCase(key)}: {typeof(value) != "object" ? String(value) : Object.values(value)[0]}</Label>
                ))}
            </SwiperCard>
        </div>
    );
}

export default ServerStatusPage;