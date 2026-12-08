'use client'

import { FETCHER, resolveProcessStatusRequest } from "../../src/app/api-endpoints"
import { Accordion, Checkbox, IconChevronDown, Link, Spinner, toast } from "@heroui/react"
import { memo, useEffect } from "react"
import { QueueListIcon } from "@heroicons/react/24/solid"
import useSWR from "swr"
import { useTranslations } from "next-intl"
import { confirmDialog } from "../confirm-dialog/ConfirmDialog"

const POLL_INTERVAL_MS = 5000
const POLL_DEDUPE_MS = 4500
const FINAL_CODES = new Set(['COMPLETED', 'FAILED', 'CANCELLED'])

// finished entries stop polling, swr still revalidates on focus
const pollInterval = (data) => FINAL_CODES.has(data?.message?.statusCode) || data?.message?.expired ? 0 : POLL_INTERVAL_MS

const HistoryEntry = ({ tokenId, jobId, batchId, color, batchName, isSelected, onSelectedChange, onMeta, onDelete, onDeleteWithFile, onShowDetails }) => {
    const t = useTranslations('History')
    const tCommon = useTranslations('Common')

    // poll the status endpoint for this download; everything below is derived from the payload
    const { data } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: pollInterval, dedupingInterval: POLL_DEDUPE_MS, refreshWhenHidden: true })
    const entry = data?.message
    const filename = entry?.fileName ?? tokenId
    const filePath = entry?.localFilePath ?? null
    const status = entry?.status ?? null
    const statusCode = entry?.statusCode ?? null
    const expired = entry?.expired ?? false
    const originalURL = entry?.originalURL ?? null
    const fallback = entry?.fallback ?? false
    // still queued / downloading / converting, or the first poll hasn't come back yet
    const inProgress = !data || (data.responseCode === 200 && !expired && !FINAL_CODES.has(statusCode))

    // the parent searches and bulk copies off these, it doesn't fetch statuses itself
    const rawFileName = entry?.fileName ?? null
    useEffect(() => {
        onMeta?.(tokenId, { fileName: rawFileName, status, originalURL })
    }, [onMeta, tokenId, rawFileName, status, originalURL])

    // same coloring as the fetching modal, now covers fallback too
    const statusClass = expired ? 'text-yellow-700'
        : fallback ? 'text-yellow-700'
        : statusCode === 'COMPLETED' ? 'text-green-700'
        : statusCode === 'FAILED' ? 'text-red-800'
        : 'opacity-75'

    return (
        <Accordion.Item id={jobId ?? tokenId}>
            <Accordion.Heading className='flex flex-row items-center gap-2'>
                {/* outside the trigger so ticking it doesn't expand the entry */}
                <Checkbox className='shrink-0 pl-2' aria-label={t('selectEntryAria', { name: filename })} isSelected={!!isSelected} onChange={(v) => onSelectedChange?.(tokenId, v)}>
                    <Checkbox.Content>
                        <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                    </Checkbox.Content>
                </Checkbox>
                <Accordion.Trigger className='flex-1'>
                    <div className='flex flex-col gap-1'>
                        <p className='font-bold flex flex-row items-center gap-2' style={batchId ? { color } : undefined}>
                            {batchId && <QueueListIcon className='w-4 h-4 shrink-0' />}
                            {[filename, tokenId, batchId ? batchName : null].filter(Boolean).join(' • ')}
                        </p>
                        <div className='flex flex-row items-center gap-2'>
                            {inProgress && <Spinner size='sm' className='shrink-0' />}
                            <p className={`${statusClass} line-clamp-3`}>{status}</p>
                        </div>
                    </div>
                    <Accordion.Indicator>
                        <IconChevronDown />
                    </Accordion.Indicator>
                </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
                <Accordion.Body className='flex flex-row justify-start gap-4'>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap' onPress={() => onShowDetails?.(tokenId)}>{tCommon('moreInfo')}</Link>
                    <Link className='cursor-pointer shrink-0 whitespace-nowrap' isDisabled={!filePath} onPress={() => window.electronAPI?.revealFile?.(tokenId)}>{t('folder')}</Link>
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

export default memo(HistoryEntry)
