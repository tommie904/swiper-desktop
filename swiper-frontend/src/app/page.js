'use client'

import { Modal, Button, Separator, InputGroup, Radio, RadioGroup, Accordion, Description, ScrollShadow, Tooltip, Switch, Popover, ListBox, ListBoxItem } from '@heroui/react';
import { EllipsisVerticalIcon } from '@heroicons/react/24/solid';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDPOINTS, deleteRemoteFile } from './api-endpoints';
import DLProgressPage from './dl-progress/page';
import { appendManyToHistory, getSettingsObject, getSettingsValue, modifySettings, removeFromHistory, normalizeHistoryEntry, setBatchColor, setBatchName } from '../../utils/options-handler';
import SwiperData from './programdata.json'
import { useQueryState } from 'nuqs'
import { getDomainInformation, randomBatchColor, generateJobId, generateBatchName, normalizeUrlForCompare } from '../../utils/swiper-utils';
import HistoryEntry from '../../components/history-entry/HistoryEntry.js';
import { confirmDialog } from '../../components/confirm-dialog/ConfirmDialog';
import { notify } from '../../services/notifications';
import { useTranslations } from 'next-intl';

const DownloaderPageContent = () => {
    const t = useTranslations('Downloader');
    const tCommon = useTranslations('Common');
    const tNav = useTranslations('Navbar');
    // inputURL starts empty and gets hydrated from the saved setting on mount
    const [inputURL, setInputURL] = useState('')
    const [isProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [downloadHistory, setDownloadHistory] = useState([])
    const [expandedHistoryKeys, setExpandedHistoryKeys] = useState(new Set())
    const [privateMode, setPrivateMode] = useState(false)
    const [hideHistoryPane, setHideHistoryPane] = useState(false)
    const [downloadMode, setDownloadMode] = useState('dl-vid')
    const [batchColors, setBatchColors] = useState({})
    const [batchNames, setBatchNames] = useState({})
    // batches start unchecked here (nothing hidden), i.e. all visible by default
    const [hiddenBatchFilters, setHiddenBatchFilters] = useState(new Set())
    // Params
    const [tokenIdParam, settokenIdParam] = useQueryState(SwiperData['paramNames']['tokenId'])

    // History pane is hidden in private mode too, not just when the user's turned it off in settings
    const showHistory = !privateMode && !hideHistoryPane

    const distinctBatches = [...new Set(downloadHistory.map((entry) => entry.batchId).filter(Boolean))]
    const batchCounts = Object.fromEntries(distinctBatches.map((batchId) => [batchId, downloadHistory.filter((entry) => entry.batchId === batchId).length]))
    const visibleBatchKeys = new Set(distinctBatches.filter((batchId) => !hiddenBatchFilters.has(batchId)))
    // entries outside any batch aren't part of the checklist, so they're never hidden by it
    const filteredHistory = downloadHistory.filter((entry) => !entry.batchId || !hiddenBatchFilters.has(entry.batchId))

    // more than one non-blank line means a batch
    const urlLines = inputURL.split('\n').map((line) => line.trim()).filter(Boolean)
    const isBatch = urlLines.length > 1
    // grows the box vertically the moment a newline exists, even before a second real URL is typed
    const hasMultipleLines = inputURL.includes('\n')

    // favicon + hostname are derived straight from the typed url (duckduckgo icon service), no state needed
    const domainInfo = !isBatch ? getDomainInformation(inputURL) : null
    const faviconURL = domainInfo?.favicon ?? ''
    const hostname = domainInfo?.hostname ?? ''

    // one-time hydration of persisted state from localStorage after mount
    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect -- loading client-only persisted state, not derivable during render */
        const saved = getSettingsValue('inputUrl')
        if (saved) setInputURL(saved)
        setDownloadHistory((getSettingsValue('downloadHistory') ?? []).map(normalizeHistoryEntry))
        setBatchColors(getSettingsValue('batchColors') ?? {})
        setBatchNames(getSettingsValue('batchNames') ?? {})
        setPrivateMode(getSettingsValue('privateMode'))
        setHideHistoryPane(getSettingsValue('hideHistoryPane'))
        setDownloadMode(getSettingsValue('audioOnly') ? 'dl-audio' : 'dl-vid')
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [tokenIdParam])

    // remember the typed url, unless private mode or mid-batch
    useEffect(() => {
        if (!isBatch && !privateMode) modifySettings('inputUrl', inputURL)
    }, [inputURL, isBatch, privateMode]);

    const postSingleUrl = async (url) => {
        const requestBody = {
            inputURL: url,
            downloadOptions: await getSettingsObject(),
        };

        try {
            const response = await fetch(STATIC_SWIPER_ENDPOINTS.processRequest, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            })
            const data = await response.json()
            if (!response.ok) {
                notify.toast(t('requestFailed'))
                return null
            }
            return data?.message?.tokenId ?? null
        } catch {
            notify.toast(t('requestFailed'))
            return null
        }
    }

    // Fires postSingleUrl once per URL; more than one gets tagged with a shared batchId/color
    const doSend = async (urls) => {
        if (urls.length === 1) {
            const url = urls[0]
            const newTokenId = await postSingleUrl(url)
            if (!newTokenId) return

            if (showHistory) {
                const jobId = generateJobId()
                await appendManyToHistory([{ tokenId: newTokenId, batchId: null, jobId, url }])
                setDownloadHistory(prev => [{ tokenId: newTokenId, batchId: null, jobId, url }, ...prev])
                setExpandedHistoryKeys(prev => new Set(prev).add(jobId))
                notify.toast(t('downloadStarted'))
            } else {
                settokenIdParam(newTokenId)
            }
            return
        }

        const batchId = crypto.randomUUID()
        const color = randomBatchColor()
        const name = generateBatchName()
        const results = await Promise.all(urls.map(async (url) => ({ url, tokenId: await postSingleUrl(url) })))
        const newEntries = results.filter((r) => r.tokenId)
        if (newEntries.length === 0) return

        await setBatchColor(batchId, color)
        setBatchColors(prev => ({ ...prev, [batchId]: color }))
        await setBatchName(batchId, name)
        setBatchNames(prev => ({ ...prev, [batchId]: name }))

        if (showHistory) {
            const newHistoryEntries = newEntries.map(({ tokenId, url }) => ({ tokenId, batchId, jobId: generateJobId(), url }))
            await appendManyToHistory(newHistoryEntries)
            setDownloadHistory(prev => [...newHistoryEntries, ...prev])
            notify.toast(t('downloadStartedBatch', { count: newEntries.length }))
        } else {
            settokenIdParam(newEntries[0].tokenId)
        }
    }

    // Warns when the batch just typed/pasted repeats a URL against itself, offers to drop the repeats
    const sendRequest = async () => {
        if (!isBatch) return doSend([urlLines[0] ?? inputURL])

        const seen = new Set()
        let duplicateCount = 0
        for (const url of urlLines) {
            const normalized = normalizeUrlForCompare(url)
            if (seen.has(normalized)) duplicateCount++
            seen.add(normalized)
        }

        if (duplicateCount === 0) return doSend(urlLines)

        confirmDialog({
            title: t('duplicateSourcesTitle'),
            message: t('duplicateSourcesMessage', { count: duplicateCount }),
            actions: [
                { label: t('continueAnyway'), onAction: () => doSend(urlLines) },
                {
                    label: t('deleteDuplicatesAndContinue'),
                    onAction: () => {
                        const dedupeSeen = new Set()
                        const deduped = urlLines.filter((url) => {
                            const normalized = normalizeUrlForCompare(url)
                            if (dedupeSeen.has(normalized)) return false
                            dedupeSeen.add(normalized)
                            return true
                        })
                        doSend(deduped)
                    },
                },
            ],
        })
    }

    // Paste from clipboard
    const pasteFromBoard = () => {
        navigator.clipboard.readText()
            .then((content) => (setInputURL(content)))
    }

    // Drops one entry from history
    const deleteHistoryEntry = async (tokenId) => {
        const updated = await removeFromHistory(tokenId)
        setDownloadHistory(updated)
    }

    // Same but also wipes the file off disk
    const deleteHistoryEntryAndFile = async (tokenId) => {
        await deleteRemoteFile(tokenId)
        const updated = await removeFromHistory(tokenId)
        setDownloadHistory(updated)
    }

    return (
        <div className="page-body justify-center self-center flex flex-row gap-4 h-screen" style={{
            flexDirection: showHistory && downloadHistory.length >= 1 ? 'row' : 'column'
        }}>
            <title>{tCommon('appName')}</title>
            <meta
                name="description"
                content={t('metaDescription')} />

            {/* Progress modal */}
            <Modal isOpen={tokenIdParam != null} onOpenChange={(isOpen) => { if (!isOpen) settokenIdParam(null) }}>
                <Modal.Backdrop variant='blur'>
                    <Modal.Container size='xl' placement='center' >
                        <Modal.Dialog className='transition-all p-0 w-188 swiper-style'>
                            <Modal.CloseTrigger slot="close" className='z-50 bg-transparent' />
                            <Modal.Body className='p-0 m-0'>
                                <DLProgressPage tokenId={tokenIdParam} hostname={hostname} favicon={faviconURL} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>

            {/* Main body */}
            <SwiperCard className={'w-full'} title={tNav('downloader')} subtext={t('metaDescription')}>
                <div className='flex flex-col gap-1 bg-transparent' >
                    <InputGroup fullWidth className={"bg-transparent swiper-style overflow-x-hidden items-center!"}>
                        {faviconURL.length > 0 &&
                            <InputGroup.Prefix className={`bg-transparent transition-opacity duration-300 items-center! pt-0! ${hasMultipleLines ? 'opacity-0' : 'opacity-100'}`}>
                                <Image className='rounded-full bg-transparent' src={faviconURL} width={18} height={18} alt='' />
                            </InputGroup.Prefix>
                        }
                        <InputGroup.TextArea
                            value={inputURL}
                            rows={Math.min(8, Math.max(1, inputURL.split('\n').length))}
                            style={{ fieldSizing: 'content' }}
                            className={'bg-transparent resize-none'}
                            aria-label={t('urlInputLabel')}
                            onChange={(e) => setInputURL(e.target.value)}
                        />
                        <InputGroup.Suffix className='bg-transparent items-center! pt-0!'>
                            <Button variant='light' className='fg-white p-2 bg-transparent' onPress={pasteFromBoard}>{t('paste')}</Button>
                        </InputGroup.Suffix>
                    </InputGroup>
                    <p className='text-xs opacity-50'>{isBatch ? t('helperTextBatch', { count: urlLines.length }) : t('helperText')}</p>
                </div>


                <Separator className='my-4'></Separator>

                <RadioGroup value={downloadMode} isDisabled={isProcessingDisabled} onChange={(s) => {
                    setDownloadMode(s)
                    modifySettings('audioOnly', s === 'dl-audio')
                }}>
                    <Radio value='dl-vid'>
                        <Radio.Content>
                            <Radio.Control><Radio.Indicator /></Radio.Control>
                            {tCommon('video')}
                        </Radio.Content>
                        <Description>{t('videoHelp')}</Description>
                    </Radio>
                    <Radio value='dl-audio'>
                        <Radio.Content>
                            <Radio.Control><Radio.Indicator /></Radio.Control>
                            {tCommon('audio')}
                        </Radio.Content>
                        <Description>{t('audioHelp')}</Description>
                    </Radio>
                </RadioGroup>

                {/* little message letting the user know that no post processing means it disables the ability to use the radio toggles */}
                {getSettingsValue('disablePostProcessing') == true &&
                    <Description className='mt-2'>{t('postProcessingDisabledNotice')}</Description>
                }

                <Switch className='mt-4' isSelected={privateMode} onChange={(v) => { setPrivateMode(v); modifySettings('privateMode', v); }}>
                    <Switch.Content>
                        <Switch.Control><Switch.Thumb /></Switch.Control>
                        {t('privateMode')}
                    </Switch.Content>
                    <Description>{t('privateModeHelp')}</Description>
                </Switch>

                <Tooltip>
                    <Tooltip.Trigger>
                        <Button variant='outline' className='mt-6 -mb-4 flex justify-center items-center flex-row-reverse w-full swiper-style bottom-0' onPress={sendRequest}>{t('fetch')}</Button>
                    </Tooltip.Trigger>
                    <Tooltip.Content>{t('fetchTooltip')}</Tooltip.Content>
                </Tooltip>
            </SwiperCard>

            {/* logs and statuses */}
            {showHistory &&
                <SwiperCard style={{
                    height: downloadHistory.length >= 1 ? '30.5rem' : '12rem',
                    maxHeight: downloadHistory.length >= 1 ? '30.5rem' : '12rem'
                    }} className='w-full swiper-style' title={t('historyTitle')} subtext={t('historySubtext')}
                    headerEnd={distinctBatches.length > 0 &&
                        <Popover>
                            <Popover.Trigger>
                                <Button isIconOnly variant='ghost' aria-label={t('batchFilterMenuAria')}>
                                    <EllipsisVerticalIcon className='w-5 h-5' />
                                </Button>
                            </Popover.Trigger>
                            <Popover.Content placement='bottom end'>
                                <Popover.Dialog className='p-2 min-w-48'>
                                    <div className='flex flex-col gap-2'>
                                        <button type='button' onClick={() => setHiddenBatchFilters(new Set())} className='text-xs opacity-60 hover:opacity-100 text-left mb-1 cursor-pointer'>
                                                {t('clearBatchFilters')}
                                        </button>
                                        <ListBox
                                            aria-label={t('batchFilterMenuAria')}
                                            selectionMode='multiple'
                                            selectionBehavior='toggle'
                                            selectedKeys={visibleBatchKeys}
                                            onSelectionChange={(keys) => {
                                                const visible = keys === 'all' ? new Set(distinctBatches) : keys
                                                setHiddenBatchFilters(new Set(distinctBatches.filter((batchId) => !visible.has(batchId))))
                                            }}
                                        >
                                            {distinctBatches.map((batchId) => (
                                                <ListBoxItem
                                                    key={batchId}
                                                    id={batchId}
                                                    textValue={batchId}
                                                    className={({ isSelected }) => `transition-all duration-200 ${isSelected ? 'opacity-100 grayscale-0' : 'opacity-50 grayscale-50'}`}
                                                >
                                                    <span className='w-3 h-3 rounded-full inline-block mr-2' style={{ backgroundColor: batchColors[batchId] }} />
                                                    {batchNames[batchId] ?? t('batchSourceCount', { count: batchCounts[batchId] })}
                                                </ListBoxItem>
                                            ))}
                                        </ListBox>
                                    </div>
                                </Popover.Dialog>
                            </Popover.Content>
                        </Popover>
                    }>
                    <ScrollShadow>
                        {downloadHistory.length >= 1 ?
                        <Accordion expandedKeys={expandedHistoryKeys} onExpandedChange={setExpandedHistoryKeys}>
                            {filteredHistory.slice(0, getSettingsValue('maxHistoryLength')).map((entry) => (
                                <HistoryEntry tokenId={entry.tokenId} jobId={entry.jobId} batchId={entry.batchId} color={batchColors[entry.batchId]} batchName={batchNames[entry.batchId]} key={entry.jobId} onDelete={deleteHistoryEntry} onDeleteWithFile={deleteHistoryEntryAndFile} onShowDetails={settokenIdParam} />
                            ))}
                        </Accordion>
                        :
                        <Description>{t('historyEmpty')}</Description>
                    }
                    </ScrollShadow>
                </SwiperCard>
            }
        </div>
    );
}

// nuqs needs to be wrapped in Suspense or the static build fails
const DownloaderPage = () => (
    <Suspense fallback={null}>
        <DownloaderPageContent />
    </Suspense>
)

export default DownloaderPage;