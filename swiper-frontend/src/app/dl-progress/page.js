'use client'

import './dl-progress.css'
import '../globals.css'
import { Button, Tooltip, Accordion, AccordionItem, Spinner, Input, Link, Separator, ProgressBar, Dropdown, Label, Kbd, IconChevronDown } from '@heroui/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../api-endpoints';
import { getSettingsValue } from '../options-handler';
import { filesize } from "filesize";
import humanizeDuration from 'humanize-duration';
import { useEffect, useState } from 'react';
import { MeshGradient } from '@mesh-gradient/react'
import Image from 'next/image';
import CliEntry from '../../../components/cli-entry/CliEntry';
import { CliPrefixes } from '../swiper-utils';

const DLProgressPage = ({ tokenId = 'fc14c90f-5005-49fd-946c-048ae6bc84a7', favicon = '', hostname = '' }) => {
    // Data fetching
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 1000 })

    // States
    const [cliLogs, setCliLogs] = useState([])
    const [autoDownload] = useState(getSettingsValue('autoDownload'));

    // Flags
    let hasSentFinalLogs = false

    // Add to the cli window
    const appendToCli = ({ prefix, className, content }) => {
        let arr = cliLogs
        let cliData = { prefix: prefix, className: className, content: content }
        arr.push(cliData)
        //setCliLogs([...cliData])
        setCliLogs([...arr])
    }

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
        const run = async () => {
            const dlRequest = await fetch(data?.message?.downloadURL)
            if (!dlRequest?.ok || hasSentFinalLogs == true) {
                return
            }

            // Send an auto download request
            if (autoDownload) downloadURI(data?.message?.downloadURL)

            // Create logs for all key value pairs in the response
            for (const [k, v] in Object.entries(data).sort((a, b) => a - b)) {
                if (v != null && !k.includes('download') && !k.includes('__')) {
                    appendToCli({ prefix: CliPrefixes.info, content: `${k} => ${v}` })
                }
            }

            // Highlight the download url
            appendToCli({
                prefix: '',
                content: <a>
                    <Link href={data?.message?.downloadURL}>
                        Download
                    </Link>
                </a>
            })

            hasSentFinalLogs = true
        }

        // run
        run()
    }, [data?.message?.downloadURL])

    // Send logs
    useEffect(() => {
        // appendToCli({prefix: CliPrefixes.info, content: `Looking for ${hostname}...`})
    }, [])

    return (
        <div className='flex flex-col gap-4 pb-6 px-6 h-full'>
            {/*<MeshGradient options={{
                appearance: "smooth",
                animationSpeed: "2",
                transitionDuration: "750",
            }} className='transition-all z-0 absolute w-full h-full opacity-20 blur-md scale-125'></MeshGradient>
*/}

            {/* image bg */}
            <img className='transition-all absolute h-full object-cover bg-cover scale-125 blur-2xl opacity-15' src='https://i1.sndcdn.com/artworks-Lr3VhUzpxVsG377S-NXy3Vg-t500x500.jpg' alt='thumbnail for media.'>

            </img>

            <div className='z-10 flex flex-row gap-4 justify-center items-center w-full h-18'>
                {favicon.length > 0 &&
                    <Image className='rounded-full' src={favicon} width={18} height={18} alt='' />
                }
                <p>Fetching from {hostname}</p>
            </div>

            <div className='z-10 flex flex-col-reverse gap-6 h-full'>
                {/* footer */}

                {/* cli */}
                <div className='flex flex-col opacity-85'>
                    {/* static header */}
                    <p className='font-black text-xl mb-4'>Media Title</p>

                    {/* logs */}
                    <div className='mt-4'></div>

                    {data?.downloadURL == null &&
                        <CliEntry prefix={<Spinner />}>Fetching media ; {data?.originalURL}</CliEntry>
                    }
                    {cliLogs.map((v, i) => <CliEntry key={i} className={v?.className} prefix={v?.hostname} >{v?.content}</CliEntry>)}
                </div>
            </div>

            {/*
            <SwiperCard style={{ width: '48rem' }} title={data?.message?.mediaTitle || 'Your request is being processed'} subtext={data?.message?.status}>
                <div id='dl-parent' className='flex flex-col relative gap-4'>
                    <div className='flex gap-2 py-1'>
                        <Accordion selectedKeys={
                            [data?.message?.downloadURL ? 'file-info' : '',
                            data?.message?.downloadURL ? 'metadata' : ''
                            ]} variant='shadow' showDivider={false} selectionMode='multiple' isCompact isDisabled={!data?.message?.downloadURL}>
                            <Accordion.Item key="metadata" aria-label="Metadata" title={"Metadata"}>
                                <div id='dl-subtext-container'>
                                    <p>File name: {data?.message?.fileName || 'N/A'}</p>
                                    <p>Upload date: {data?.message?.uploadDate || 'N/A'}</p>
                                    <p>Thumbnail: {data?.message?.thumbnailUrl || 'N/A'}</p>
                                </div>
                            </Accordion.Item>

                            <Accordion.Item key="file-info" aria-label="File Information" title={"File Information"}>
                                <div id='dl-subtext-container'>
                                    <p>Format: {String(data?.message?.fileFormat).toUpperCase() || 'N/A'}</p>
                                    <p>Codec: {String(data?.message?.fileCodec).toUpperCase() || 'N/A'}</p>
                                    <p>File size: {filesize(data?.message?.fileSize || 0) || 'N/A'}</p>
                                    <p>File type: {String(data?.message?.fileType).toUpperCase() || 'N/A'}</p>
                                    <p>Length: {humanizeDuration(data?.message?.mediaLength) || 'N/A'}</p>
                                </div>
                            </Accordion.Item>
                        </Accordion>
                    </div>
                    <div id='dl-url-snippet' className='flex gap-2'>
                        <div id='snippet-container' className='overflow-hidden bg-white/[.075] rounded-medium px-3 py-2'>
                            <div style={{ paddingRight: '2px', display: 'inline-block' }}>
                                {data?.message?.downloadURL || <Spinner className='m-2 flex align-middle' size='sm' color='white'></Spinner>}
                            </div>
                        </div>
                        <Tooltip content='Download manually'>
                            <Button variant='secondary' onPress={() => downloadURI(data?.message?.downloadURL)} isLoading={isLoading || !data?.message?.downloadURL} isDisabled={!data?.message?.downloadURL} id='manual-dl-button'>
                                Download
                            </Button>
                        </Tooltip>
                    </div>
                </div>
            </SwiperCard>
             */}
        </div>

    );
}

export default DLProgressPage;