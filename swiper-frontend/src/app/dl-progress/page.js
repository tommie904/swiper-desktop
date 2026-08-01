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
import { useTranslations } from 'next-intl';

const DLProgressPage = ({ tokenId = '', favicon = '', hostname }) => {
    const t = useTranslations('DLProgress')
    const tCommon = useTranslations('Common')
    const isDone = (d) => d?.message?.statusCode === 'COMPLETED' || d?.message?.expired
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
    const [showNotifications] = useState(getSettingsValue('showNotifications'));

    // Flags
    const hasSentFinalLogs = useRef(false)
    const hasAutoRevealed = useRef(false)
    const hasSeenIncomplete = useRef(false)

    // true only if we watched this finish, not just reopened a done entry
    useEffect(() => {
        if (data?.message && !data.message.downloadURL && !data.message.expired) {
            hasSeenIncomplete.current = true
        }
    }, [data])

    // Add to the cli window
    const appendToCli = ({ prefix, className, content }) => {
        let arr = cliLogs
        let cliData = { prefix: prefix, className: className, content: content }
        arr.push(cliData)
        //setCliLogs([...cliData])
        setCliLogs([...arr])
    }

    // Opens the file's folder in the OS file explorer, the file's already saved by the time we're here
    const revealInFolder = (filePath) => {
        window.electronAPI?.revealFile?.(filePath)
    }

    // Pops a native OS notification when a download finishes, clicking it reveals the file
    const notifyDone = (title, filePath) => {
        if (!showNotifications || typeof Notification === 'undefined') return
        const notification = new Notification(title || t('downloadComplete'), { body: t('clickToShowInFolder') })
        notification.onclick = () => revealInFolder(filePath)
    }

    // Expired download message
    const getExpiredMessage = () => {
        return data?.message?.expirationDate ?
            t('deletedWithDate', { date: dayjs(data?.message?.expirationDate).format('MMMM D, YYYY') })
            :
            t('deletedNoDate')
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

            // File's already saved by now, just reveal it / notify about it (skip on reopen)
            if (hasSeenIncomplete.current) {
                if (autoDownload && hasAutoRevealed.current == false) {
                    revealInFolder(data?.message?.localFilePath)
                    hasAutoRevealed.current = true
                }
                notifyDone(data?.message?.mediaTitle, data?.message?.localFilePath)
            }

            // Create logs for all key value pairs in the response
            for (const [key, value] of Object.entries(data?.message).toSorted()) {
                if ((value != null && String(value).length > 0) && !key.includes('download') && !key.includes('_')) {
                    appendToCli({ prefix: CliPrefixes.info, content: `${changeCase.capitalCase(key)} - ${value}` })
                }
            }

            // Highlight the finished file, click to reveal it in its folder
            appendToCli({
                prefix: CliPrefixes.success,
                className: 'mt-4 tracking-widest font-bold text-green-700',
                content:
                    <Link className='cursor-pointer' onPress={() => revealInFolder(data?.message?.localFilePath)}>
                        {tCommon('showInFolder')}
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

    // Turn the backend statusCode into something short to show next to the spinner
    const getStatusLabel = () => {
        if (data?.message?.downloadURL) return t('statusFetchedMedia')
        switch (data?.message?.statusCode) {
            case 'DOWNLOADING': return t('statusDownloadingMedia')
            case 'CONVERTING': return t('statusConvertingMedia')
            case 'QUEUED': return t('statusQueued')
            default: return t('statusFetchingMedia')
        }
    }
    const progress = data?.message?.progress
    const isConverting = data?.message?.statusCode === 'CONVERTING'

    // Mesh gradient colors per status, the component fades between these on its own when they change
    const statusCode = data?.message?.statusCode
<<<<<<< Updated upstream
    const meshColors = data?.message?.expired
        ? ["#2f2510", "#000000", "#1f1a0a", "#000000"]
        : statusCode === 'COMPLETED' ? ["#0f2f1a", "#000000", "#0a1f10", "#000000"]
=======
    const isFailed = statusCode === 'FAILED'
    const meshColors = statusCode === 'COMPLETED' ? ["#0f2f1a", "#000000", "#0a1f10", "#000000"]
>>>>>>> Stashed changes
        : statusCode === 'FAILED' ? ["#2f0f0f", "#000000", "#1f0a0a", "#000000"]
        : ["#0f0f0f", "#000000", "#0f0f0f", "#000000"]

    return (
        <div className=' bg-black flex flex-col gap-4 pb-6 px-6 min-h-full'>
            <MeshGradient options={{
                appearance: "smooth",
                animationSpeed: "1.5",
                transitionDuration: 800,
                transition: true,
                colors: meshColors,
            }} className='transition-all z-0 absolute w-full h-full opacity-70 blur-md scale-125'></MeshGradient>

            {/* image bg */}
            <img className='transition-all flex justify-center items-center absolute w-full h-full object-cover bg-cover scale-125 rounded-full blur-3xl opacity-1'
                src={domainInfo?.favicon}
                alt={t('faviconAlt')} />

            <div className='z-10 flex flex-row gap-4 justify-center items-center w-full h-18'>
                {domainInfo?.favicon?.length > 0 &&
                    <Image className='rounded-full' src={domainInfo?.favicon} width={18} height={18} alt='' />
                }
                <p>{t('fetchingFrom', { hostname: (hostname || domainInfo?.hostname) || t('invalidOrigin') })}</p>
            </div>

            <div className='z-10 flex flex-col-reverse gap-6 min-h-full'>
                {/* footer */}

                {/* cli */}
                <div className='flex flex-col opacity-85'>
                    {/* static header */}
                    {data?.message?.mediaTitle &&
                        <p className='font-black text-xl mb-4'>{t('downloadSummaryFor', { title: data?.message?.mediaTitle })}</p>
                    }

                    {isLoading &&
                        <p className='font-black text-xl mb-4'>{t('working')}</p>
                    }

                    {/* scrolls on its own so a long error/log doesn't blow out the modal's height */}
                    <div className='flex flex-col gap-1 max-h-64 overflow-y-auto pr-1'>
                        {/* Normal fetching status (good statuscode), but a FAILED job still needs its own indicator instead of spinning forever */}
                        {data?.responseCode == StatusCodes.OK && data?.message ?
                            isFailed ?
                                <CliEntry className='text-red-800' prefix={CliPrefixes.error}>{[t('errorFetchingMedia'), data?.message?.status].filter((v,i)=>v).join(' - ')}</CliEntry>
                            :
                                <CliEntry className={data?.message?.downloadURL ? 'text-green-700' : 'text-white'} prefix={data?.message?.downloadURL && !isLoading && isValidUrl ? CliPrefixes.success : <Spinner />}> {[(data?.message?.downloadURL || isValidUrl)  ? t('statusFetchedMedia') : getStatusLabel(), data?.message?.originalURL || null].filter((v,i)=>v).join(' - ')}</CliEntry>
                            :
                            <CliEntry className={'text-red-800'} prefix={CliPrefixes.error}>{[t('errorFetchingMedia'), data?.message?.status].filter((v,i)=>v).join(' - ')}</CliEntry>
                        }

<<<<<<< Updated upstream
                    {/* Only show a bar while ffmpeg is actually converting, we don't get percentages during the yt-dlp download step */}
                    {isConverting && typeof progress === 'number' &&
                        <ProgressBar value={progress} minValue={0} maxValue={100} className='mt-2'>
                            <ProgressBar.Track>
                                <ProgressBar.Fill />
                            </ProgressBar.Track>
                        </ProgressBar>
                    }
=======
                        {/* Only show a bar while ffmpeg is actually converting, percentages aren't available during the yt-dlp download step */}
                        {isConverting && typeof progress === 'number' &&
                            <ProgressBar value={progress} minValue={0} maxValue={100} className='mt-2'>
                                <ProgressBar.Track>
                                    <ProgressBar.Fill />
                                </ProgressBar.Track>
                            </ProgressBar>
                        }
>>>>>>> Stashed changes

                        {/* logs */}
                        <div className='mt-4'></div>
                        {cliLogs.map((v, i) => <CliEntry key={i} className={v?.className} prefix={v?.prefix} >{v?.content}</CliEntry>)}
                    </div>
                </div>
            </div>
        </div>

    );
}

export default DLProgressPage;