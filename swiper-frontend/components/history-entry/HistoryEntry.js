'use client'

import { FETCHER, resolveProcessStatusRequest } from "../../src/app/api-endpoints"
import { Accordion, IconChevronDown, Link, Spinner, toast } from "@heroui/react"
import { QueueListIcon } from "@heroicons/react/24/solid"
import { useEffect, useState } from "react"
import useSWR from "swr"
import { useTranslations } from "next-intl"
import { confirmDialog } from "../confirm-dialog/ConfirmDialog"

const HistoryEntry = ({ tokenId, jobId, batchId, color, batchName, onDelete, onDeleteWithFile, onShowDetails }) => {
    const t = useTranslations('History')
    const tCommon = useTranslations('Common')

    // States
    const [sessionId, setSessionid] = useState(null)
    const [filename, setFilename] = useState(null)
    const [filePath, setFilePath] = useState(null)
    const [status, setStatus] = useState(null)
    const [statusCode, setStatusCode] = useState(null)
    const [expired, setExpired] = useState(false)
    const [originalURL, setOriginalURL] = useState(null)
    const [fallback, setFallback] = useState(false)

    // Polling
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 5000, dedupingInterval: 4500, refreshWhenHidden: true, })

    // Fetch
    useEffect(()=> {
        if (!tokenId) return
        async function run() {
            try {
                const entry = data?.message
                setSessionid(tokenId)
                setFilename(entry?.fileName ?? tokenId)
                setFilePath(entry?.localFilePath ?? null)
                setStatus(entry?.status ?? null)
                setStatusCode(entry?.statusCode ?? null)
                setExpired(entry?.expired ?? false)
                setOriginalURL(entry?.originalURL ?? null)
                setFallback(entry?.fallback ?? false)
            }catch(ex){
            }
        }
        run()
    }, [data])

    // same coloring as the fetching modal, now covers fallback too
    const statusClass = expired ? 'text-yellow-700'
        : fallback ? 'text-yellow-700'
        : statusCode === 'COMPLETED' ? 'text-green-700'
        : statusCode === 'FAILED' ? 'text-red-800'
        : 'opacity-75'

    return (
        <Accordion.Item id={jobId ?? tokenId}>
            <Accordion.Heading>
                <Accordion.Trigger>
                    <div className='flex flex-col gap-1'>
                        <p className='font-bold flex flex-row items-center gap-2' style={batchId ? { color } : undefined}>
                            {batchId && <QueueListIcon className='w-4 h-4 shrink-0' />}
                            {[filename, sessionId, batchId ? batchName : null].filter(Boolean).join(' • ')}
                        </p>
                        <p className={`${statusClass} line-clamp-3`}>{status ?? <Spinner width={18} height={18}/>}</p>
                    </div>
                    <Accordion.Indicator>
                        <IconChevronDown />
                    </Accordion.Indicator>
                </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
                <Accordion.Body className='flex flex-row justify-start gap-4'>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap' onPress={() => onShowDetails?.(tokenId)}>{tCommon('moreInfo')}</Link>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap' isDisabled={!filePath} onPress={() => window.electronAPI?.revealFile?.(filePath)}>{t('folder')}</Link>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap' isDisabled={!originalURL} onPress={() => {
                        navigator.clipboard.writeText(originalURL)
                        toast(t('urlCopied'))
                    }}>{t('copySourceUrl')}</Link>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap text-red-800' onPress={() => confirmDialog({
                        title: t('deleteEntryTitle'),
                        message: t('deleteEntryMessage', { name: filename ?? tokenId }),
                        actions: [
                            { label: t('deleteFromHistoryOnly'), onAction: () => onDelete?.(tokenId) },
                            { label: t('deleteFileAndFromHistory'), onAction: () => onDeleteWithFile?.(tokenId) },
                        ],
                    })}>{tCommon('delete')}</Link>
                </Accordion.Body>
            </Accordion.Panel>
        </Accordion.Item>
    )
}

export default HistoryEntry
