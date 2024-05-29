'use client'

import './dl-progress.css'
import '../globals.css'
import { Tabs, Tab, Snippet, Button, Tooltip } from '@nextui-org/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../api-endpoints';
import { Link } from '@nextui-org/react';

const DLProgressPage = ({ tokenId }) => {
    // Data fetching
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 1000 })

    return (
        <SwiperCard style={{ width: '48rem' }} title={'Your request is being processed'} subtext={data?.message?.status}>
            <div id='dl-url-snippet' className='flex gap-2'>
                <Snippet id='snippet-container' className='overflow-hidden' variant='flat'>
                    <div style={{ paddingRight: '2px', display: 'inline-block' }}>
                        {data?.message?.downloadURL || '[Not avaliable yet]'}
                    </div>
                </Snippet>
                <Tooltip content='Download manually'>
                    <Button href={data?.message?.downloadURL || ''} isExternal as={Link} isLoading={isLoading || !data?.message?.downloadURL} isDisabled={!data?.message?.downloadURL} id='manual-dl-button'>
                        Download
                    </Button>
                </Tooltip>
            </div>
        </SwiperCard>
    );
}

export default DLProgressPage;