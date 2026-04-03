'use client'

import './dl-progress.css'
import '../globals.css'
import { Button, Tooltip, Accordion, AccordionItem, Spinner, Input, Link, Separator, ProgressBar, Dropdown, Label, Kbd, IconChevronDown } from '@heroui/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../api-endpoints';
import { getSettingsValue } from '../../../utils/options-handler';
import { filesize } from "filesize";
import humanizeDuration from 'humanize-duration';
import { useRef } from 'react';
import { useEffect, useState } from 'react';
import { MeshGradient } from '@mesh-gradient/react'
import Image from 'next/image';
import CliEntry from '../../../components/cli-entry/CliEntry';
import { CliPrefixes, getDomainInformation } from '../../../utils/swiper-utils';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import * as changeCase from "change-case";
import dayjs from 'dayjs';

const DLProgressPage = ({ tokenId = '', favicon = '', hostname }) => {
    const isDone = (d) => d?.message?.status?.toLowerCase()?.includes('processed') || d?.message?.expired
    const { data, error, isLoading } = useSWR(
        resolveProcessStatusRequest(tokenId),
        FETCHER,
        { refreshInterval: (d) => isDone(d) ? 0 : 1000, refreshWhenHidden: false }
    )

    // States
    const [domainInfo, setDomainInfo] = useState()
    const [isValidUrl, setIsValidUrl] = useState(false)
    const [cliLogs, setCliLogs] = useState([])
    const [autoDownload] = useState(getSettingsValue('autoDownload'));

    // Flags
    const hasSentFinalLogs = useRef(false)
    const hasAutoDownloaded = useRef(false)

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

    // Expired download message
    const getExpiredMessage = () => {
        return data?.message?.expirationDate ?
            `This download has expired on ${dayjs(data?.message?.expirationDate).format('MMMM D, YYYY')}, you need to send a new request.`
            :
            `This download has expired already, you need to send a new request.`
    }

    // Automatic downloading feature
    useEffect(() => {
        const run = async () => {
            if (!data?.message?.downloadURL) return // make sure the download url exists

            // set domain info
            setDomainInfo(getDomainInformation(data?.message?.originalURL))

            // check if the download url is valid
            const dlRequest = await fetch(data?.message?.downloadURL)
            if (!dlRequest?.ok || hasSentFinalLogs.current == true) {
                if (data?.message?.downloadURL) {
                    appendToCli({ // notify that the url has expired
                        prefix: CliPrefixes.warning,
                        className: 'mt-4 tracking-widest font-bold text-yellow-700',
                        content: getExpiredMessage()
                    })
                }
                return
            }

            // Send an auto download request
            if (autoDownload && hasAutoDownloaded.current == false) {
                downloadURI(data?.message?.downloadURL)
                hasAutoDownloaded.current = true
            } 

            // Create logs for all key value pairs in the response
            for (const [key, value] of Object.entries(data?.message).toSorted()) {
                if ((value != null && String(value).length > 0) && !key.includes('download') && !key.includes('_')) {
                    appendToCli({ prefix: CliPrefixes.info, content: `${changeCase.capitalCase(key)} - ${value}` })
                }
            }

            // Highlight the download url
            appendToCli({
                prefix: CliPrefixes.success,
                className: 'mt-4 tracking-widest font-bold text-green-700',
                content:
                    <Link href={data?.message?.downloadURL}>
                        Download media
                    </Link>

            })

            hasSentFinalLogs.current = true
            setIsValidUrl(true)
        }

        // run
        run()
    }, [data?.message?.downloadURL])

    useEffect(()=>{
        //alert(JSON.stringify(data))
        const run = async () => {
            //const dlRequest = await fetch(data?.message?.downloadURL)
            //setIsValidUrl(dlRequest?.ok)
        }
        run()
    }, [data])

    return (
        <div className=' bg-black flex flex-col gap-4 pb-6 px-6 h-full'>
            <MeshGradient options={{
                appearance: "smooth",
                animationSpeed: "1.5",
                transitionDuration: "500",
                colors: [
                    "#0f0f0f",
                    "#000000",
                ]
            }} className='transition-all z-0 absolute w-full h-full opacity-5 blur-md scale-125'></MeshGradient>

            {/* image bg */}
            <img className='transition-all flex justify-center items-center absolute w-full h-full object-cover bg-cover scale-125 rounded-full blur-3xl opacity-1'
                src={domainInfo?.favicon}
                alt='favicon background.' />

            <div className='z-10 flex flex-row gap-4 justify-center items-center w-full h-18'>
                {domainInfo?.favicon?.length > 0 &&
                    <Image className='rounded-full' src={domainInfo?.favicon} width={18} height={18} alt='' />
                }
                <p>Fetching from {(hostname || domainInfo?.hostname) || "an invalid origin"}</p>
            </div>

            <div className='z-10 flex flex-col-reverse gap-6 h-full'>
                {/* footer */}

                {/* cli */}
                <div className='flex flex-col opacity-85'>
                    {/* static header */}
                    {data?.message?.mediaTitle &&
                        <p className='font-black text-xl mb-4'>Download summary for {data?.message?.mediaTitle}</p> 
                    }

                    {isLoading &&
                        <p className='font-black text-xl mb-4'>Working...</p> 
                    }

                    {/* Normal fetching status (good statuscode) */}
                    {data?.responseCode == StatusCodes.OK && data?.message ?
                        <CliEntry className={data?.message?.downloadURL ? 'text-green-700' : 'text-white'} prefix={data?.message?.downloadURL && !isLoading && isValidUrl ? CliPrefixes.success : <Spinner />}> {[(data?.message?.downloadURL || isValidUrl)  ? 'Fetched media' : 'Fetching media', data?.message?.originalURL || null].filter((v,i)=>v).join(' - ')}</CliEntry>
                        :
                        <CliEntry className={'text-red-800'} prefix={CliPrefixes.error}>{['Error fetching media', data?.message?.status].filter((v,i)=>v).join(' - ')}</CliEntry>
                    }

                    {/* logs */}
                    <div className='mt-4'></div>
                    {cliLogs.map((v, i) => <CliEntry key={i} className={v?.className} prefix={v?.prefix} >{v?.content}</CliEntry>)}
                </div>
            </div>
        </div>

    );
}

export default DLProgressPage;