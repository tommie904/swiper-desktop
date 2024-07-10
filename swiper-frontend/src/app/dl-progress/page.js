'use client'

import './dl-progress.css'
import '../globals.css'
import { Tabs, Tab, Snippet, Button, Tooltip, Accordion, AccordionItem, Spinner } from '@nextui-org/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../api-endpoints';
import { Link } from '@nextui-org/react';
import { filesize } from "filesize";
import humanizeDuration from 'humanize-duration';
import { useEffect } from 'react';

const DLProgressPage = ({ tokenId = 'fc14c90f-5005-49fd-946c-048ae6bc84a7' }) => {
    // Data fetching
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 1000 })

    // Download function
    const downloadURI = (uri) => {
        if (uri) {
            var link = document.createElement("a");
            link.href = uri;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            link.remove()
        }
    }

    // Automatic downloading feature
    useEffect(() => {
        downloadURI(data?.message?.downloadURL)
    }, [data?.message?.downloadURL])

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
                                <p>File name: {data?.message?.fileName || 'N/A'}</p>
                                <p>Upload date: {data?.message?.uploadDate || 'N/A'}</p>
                                <p>Thumbnail: {data?.message?.thumbnailUrl || 'N/A'}</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem key="file-info" aria-label="File Information" title={"File Information"}>
                            <div id='dl-subtext-container'>
                                <p>Format: {String(data?.message?.fileFormat).toUpperCase() || 'N/A'}</p>
                                <p>Codec: {String(data?.message?.fileCodec).toUpperCase() || 'N/A'}</p>
                                <p>File size: {filesize(data?.message?.fileSize || 0) || 'N/A'}</p>
                                <p>File type: {String(data?.message?.fileType).toUpperCase() || 'N/A'}</p>
                                <p>Length: {humanizeDuration(data?.message?.mediaLength) || 'N/A'}</p>
                            </div>
                        </AccordionItem>
                    </Accordion>
                </div>
                <div id='dl-url-snippet' className='flex gap-2'>
                    <Snippet id='snippet-container' className='overflow-hidden' variant='flat'>
                        <div style={{ paddingRight: '2px', display: 'inline-block' }}>
                            {data?.message?.downloadURL || <Spinner className='m-2 flex align-middle' size='sm' color='white'></Spinner>}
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