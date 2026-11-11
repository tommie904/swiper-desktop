'use client'

import { Spinner, Link, ProgressBar } from '@heroui/react';
import useSWR from 'swr'
import { FETCHER, resolveProcessStatusRequest } from '../../src/app/api-endpoints';
import { getSettingsValue } from '../../utils/options-handler';
import { notify } from '../../services/notifications';
import { useRef, useEffect, useState, useCallback } from 'react';
import { MeshGradient } from '@mesh-gradient/react'
import CliEntry from '../cli-entry/CliEntry';
import SiteIcon from '../site-icon/SiteIcon';
import { CliPrefixes, getDomainInformation } from '../../utils/swiper-utils';
import { getFaviconCandidates } from '../../utils/favicon';
import { StatusCodes } from 'http-status-codes';
import * as changeCase from "change-case";
import dayjs from 'dayjs';
import { useTranslations } from 'next-intl';

const MESH_TRANSITION_MS = 800
const MESH_ANIMATION_SPEED = "1.5" // the lib wants this as a string

const DlProgress = ({ tokenId = '', hostname }) => {
    const t = useTranslations('DLProgress')
    const tCommon = useTranslations('Common')
    const isDone = (d) => d?.message?.statusCode === 'COMPLETED' || d?.message?.expired
    const { data, isLoading } = useSWR(
        resolveProcessStatusRequest(tokenId),
        FETCHER,
        { refreshInterval: (d) => isDone(d) ? 0 : 1000, refreshWhenHidden: false }
    )

    const [domainInfo, setDomainInfo] = useState()
    const [isValidUrl, setIsValidUrl] = useState(false)
    const [cliLogs, setCliLogs] = useState([])
    const [autoDownload] = useState(getSettingsValue('autoDownload'));
    const [privateMode] = useState(getSettingsValue('privateMode'));
    const shownHostname = hostname || domainInfo?.hostname

    const hasSentFinalLogs = useRef(false)
    const hasAutoRevealed = useRef(false)
    const hasSeenIncomplete = useRef(false)

    // true only if we watched this finish, not just reopened a done entry
    useEffect(() => {
        if (data?.message && !data.message.downloadURL && !data.message.expired) {
            hasSeenIncomplete.current = true
        }
    }, [data])

    // append a line to the cli window
    const appendToCli = useCallback(({ prefix, className, content }) => {
        setCliLogs((prev) => [...prev, { prefix, className, content }])
    }, [])

    // opens the file's folder in the OS file explorer
    const revealInFolder = () => {
        window.electronAPI?.revealFile?.(tokenId)
    }

    // message shown once a finished download has been cleaned up
    const getExpiredMessage = useCallback(() => {
        return data?.message?.expirationDate ?
            t('deletedWithDate', { date: dayjs(data?.message?.expirationDate).format('MMMM D, YYYY') })
            :
            t('deletedNoDate')
    }, [data?.message?.expirationDate, t])

    // once the download url is live: validate it, dump the summary to the cli log, and notify
    useEffect(() => {
        const run = async () => {
            if (!data?.message?.downloadURL) return

            setDomainInfo(getDomainInformation(data?.message?.originalURL))

            // a network error here is treated the same as a non-ok response
            let dlRequest = null
            try {
                dlRequest = await fetch(data?.message?.downloadURL, { method: 'HEAD' })
            } catch {}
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
                    revealInFolder()
                    hasAutoRevealed.current = true
                }
                notify.event({
                    title: data?.message?.mediaTitle || t('downloadComplete'),
                    body: t('clickToShowInFolder'),
                    onClick: () => revealInFolder(),
                })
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
                    <Link className='cursor-pointer' onPress={() => revealInFolder()}>
                        {tCommon('showInFolder')}
                    </Link>

            })

            hasSentFinalLogs.current = true
            setIsValidUrl(true)
        }

        run()
        // intentionally keyed only on downloadURL: this should fire once, when the url first appears
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data?.message?.downloadURL])

    // turn the backend statusCode into something short to show next to the spinner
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
    const isFailed = statusCode === 'FAILED'
    const meshColors = data?.message?.expired
        ? ["#2f2510", "#000000", "#1f1a0a", "#000000"]
        : statusCode === 'COMPLETED' ? ["#0f2f1a", "#000000", "#0a1f10", "#000000"]
        : isFailed ? ["#2f0f0f", "#000000", "#1f0a0a", "#000000"]
        : ["#0f0f0f", "#000000", "#0f0f0f", "#000000"]

    return (
        <div className=' bg-black flex flex-col gap-4 pb-6 px-6 min-h-full'>
            <MeshGradient options={{
                appearance: "smooth",
                animationSpeed: MESH_ANIMATION_SPEED,
                transitionDuration: MESH_TRANSITION_MS,
                transition: true,
                colors: meshColors,
            }} className='transition-all z-0 absolute w-full h-full opacity-70 blur-md scale-125'></MeshGradient>

            {/* decorative blurred favicon behind the content */}
            <div className='transition-all absolute w-full h-full bg-cover bg-center scale-125 rounded-full blur-3xl opacity-1'
                style={{ backgroundImage: shownHostname ? `url(${getFaviconCandidates(shownHostname, { privateMode })[0]})` : undefined }} />

            <div className='z-10 flex flex-row gap-4 justify-center items-center w-full h-18'>
                {shownHostname && <SiteIcon className='rounded-full' hostname={shownHostname} privateMode={privateMode} />}
                <p>{t('fetchingFrom', { hostname: shownHostname || t('invalidOrigin') })}</p>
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

                        {/* Only show a bar while ffmpeg is actually converting, percentages aren't available during the yt-dlp download step */}
                        {isConverting && typeof progress === 'number' &&
                            <ProgressBar value={progress} minValue={0} maxValue={100} className='mt-2'>
                                <ProgressBar.Track>
                                    <ProgressBar.Fill />
                                </ProgressBar.Track>
                            </ProgressBar>
                        }

                        {/* logs */}
                        <div className='mt-4'></div>
                        {cliLogs.map((v, i) => <CliEntry key={i} className={v?.className} prefix={v?.prefix} >{v?.content}</CliEntry>)}
                    </div>
                </div>
            </div>
        </div>

    );
}

export default DlProgress;