'use client'

import './dl-progress.css'
import '../globals.css'
import { Tabs, Tab, Snippet, Button, Tooltip, Accordion, AccordionItem } from '@nextui-org/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../api-endpoints';
import { Link } from '@nextui-org/react';

const DLProgressPage = ({ tokenId = 'fc14c90f-5005-49fd-946c-048ae6bc84a7' }) => {
    // Data fetching
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 1000 })

    return (
        <SwiperCard style={{ width: '48rem' }} title={data?.message?.mediaTitle || 'Your request is being processed'} subtext={data?.message?.status}>
            <div id='dl-parent' className='flex flex-col relative gap-4'>
                <div className='flex gap-2 py-1'>
                    <Accordion selectedKeys={
                        [data?.message?.downloadURL ? 'file-info' : '',
                        data?.message?.downloadURL ? 'metadata' : ''
                        ]} variant='shadow' showDivider={false} selectionMode='multiple' isCompact isDisabled={!data?.message?.downloadURL}>
                        <AccordionItem key="metadata" aria-label="Metadata" title={"Metadata"}>
                            <div id='dl-subtext-container'>
                                <p>Length: {data?.message?.uploadDate || 'N/A'}</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem key="file-info" aria-label="File Information" title={"File Information"}>
                            <div id='dl-subtext-container'>
                                <p>Format: {data?.message?.fileFormat || 'N/A'}</p>
                                <p>Codec: {data?.message?.fileCodec || 'N/A'}</p>
                                <p>File size: {data?.message?.fileSize || 'N/A'}</p>
                                <p>File type: {data?.message?.fileType || 'N/A'}</p>
                                <p>Length: {data?.message?.mediaLength || 'N/A'}</p>
                            </div>
                        </AccordionItem>
                    </Accordion>
                </div>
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
            </div>
        </SwiperCard>
    );
}

export default DLProgressPage;