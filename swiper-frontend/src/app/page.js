'use client'

import { Modal, Button, Separator, InputGroup, Radio, RadioGroup, Accordion, Description, ScrollShadow, Tooltip, Switch, Popover, ListBox, ListBoxItem, SearchField, Dropdown } from '@heroui/react';
import { EllipsisVerticalIcon, FunnelIcon as FunnelIconSolid } from '@heroicons/react/24/solid';
import { FunnelIcon } from '@heroicons/react/24/outline';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import { STATIC_SWIPER_ENDPOINTS, deleteRemoteFile } from './api-endpoints';
import DlProgress from '../../components/dl-progress/DlProgress';
import SiteIcon from '../../components/site-icon/SiteIcon';
import { appendManyToHistory, getSettingsObject, getSettingsValue, modifySettings, removeFromHistory, removeManyFromHistory, clearHistory, normalizeHistoryEntry, setBatchColor, assignBatchLabel } from '../../utils/options-handler';
import SwiperData from './programdata.json'
import { useQueryState } from 'nuqs'
import { getDomainInformation, randomBatchColor, generateJobId, normalizeUrlForCompare } from '../../utils/swiper-utils';
import HistoryEntry from '../../components/history-entry/HistoryEntry.js';
import { confirmDialog } from '../../components/confirm-dialog/ConfirmDialog';
import { notify } from '../../services/notifications';
import { useTranslations } from 'next-intl';

const DownloaderPageContent = () => {
    const t = useTranslations('Downloader');
    const tHistory = useTranslations('History');
    const tSettings = useTranslations('Settings');
    const tCommon = useTranslations('Common');
    const tNav = useTranslations('Navbar');
    // inputURL starts empty and gets hydrated from the saved setting on mount
    const [inputURL, setInputURL] = useState('')
    const [isProcessingDisabled, setIsProcessingDisabled] = useState(false)
    const [maxHistoryLength, setMaxHistoryLength] = useState(12)
    const [downloadHistory, setDownloadHistory] = useState([])
    const [expandedHistoryKeys, setExpandedHistoryKeys] = useState(new Set())
    const [privateMode, setPrivateMode] = useState(false)
    const [hideHistoryPane, setHideHistoryPane] = useState(false)
    const [downloadMode, setDownloadMode] = useState('dl-vid')
    const [batchColors, setBatchColors] = useState({})
    const [batchLabels, setBatchLabels] = useState({})
    // batches start unchecked here (nothing hidden), i.e. all visible by default
    const [hiddenBatchFilters, setHiddenBatchFilters] = useState(new Set())
    const [selectedTokens, setSelectedTokens] = useState(new Set())
    const [searchQuery, setSearchQuery] = useState('')
    // fileName/status/originalURL per tokenId, reported up by each HistoryEntry
    const [entryMeta, setEntryMeta] = useState({})
    const hasHydratedInput = useRef(false)
    // Params
    const [tokenIdParam, settokenIdParam] = useQueryState(SwiperData['paramNames']['tokenId'])

    // History pane is hidden in private mode too, not just when the user's turned it off in settings
    const showHistory = !privateMode && !hideHistoryPane

    const { distinctBatches, batchCounts } = useMemo(() => {
        const counts = {}
        const batches = []
        for (const entry of downloadHistory) {
            if (!entry.batchId) continue
            if (!(entry.batchId in counts)) {
                counts[entry.batchId] = 0
                batches.push(entry.batchId)
            }
            counts[entry.batchId]++
        }
        return { distinctBatches: batches, batchCounts: counts }
    }, [downloadHistory])

    const visibleBatchKeys = useMemo(
        () => new Set(distinctBatches.filter((batchId) => !hiddenBatchFilters.has(batchId))),
        [distinctBatches, hiddenBatchFilters]
    )

    // #N (Element), older batches without a stored label fall back to their size
    const batchLabel = useCallback((batchId) => batchLabels[batchId]
        ? t('batchLabel', batchLabels[batchId])
        : t('batchSourceCount', { count: batchCounts[batchId] ?? 0 }), [batchLabels, batchCounts, t])

    const visibleHistory = useMemo(() => {
        // entries outside any batch aren't part of the checklist, so they're never hidden by it
        const filtered = downloadHistory.filter((entry) => !entry.batchId || !hiddenBatchFilters.has(entry.batchId))
        const query = searchQuery.trim().toLowerCase()
        return filtered
            .filter((entry) => !query || [entryMeta[entry.tokenId]?.fileName, entry.batchId && batchLabel(entry.batchId), entryMeta[entry.tokenId]?.status]
                .some((field) => field && String(field).toLowerCase().includes(query)))
            .slice(0, maxHistoryLength)
    }, [downloadHistory, hiddenBatchFilters, searchQuery, entryMeta, batchLabel, maxHistoryLength])

    // bulk actions only touch what's on screen, so a search can't hide what gets deleted
    const visibleSelected = useMemo(
        () => visibleHistory.filter((entry) => selectedTokens.has(entry.tokenId)),
        [visibleHistory, selectedTokens]
    )

    // more than one non-blank line means a batch
    const urlLines = inputURL.split('\n').map((line) => line.trim()).filter(Boolean)
    const isBatch = urlLines.length > 1
    // grows the box vertically the moment a newline exists, even before a second real URL is typed
    const hasMultipleLines = inputURL.includes('\n')

    // hostname for the favicon, derived straight from the typed url
    const hostname = (!isBatch && getDomainInformation(inputURL)?.hostname) || ''

    // one-time hydration of persisted state from localStorage after mount
    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect -- loading client-only persisted state, not derivable during render */
        const saved = getSettingsValue('inputUrl')
        if (saved) setInputURL(saved)
        hasHydratedInput.current = true
        setIsProcessingDisabled(getSettingsValue('disablePostProcessing'))
        setMaxHistoryLength(getSettingsValue('maxHistoryLength'))
        setDownloadHistory((getSettingsValue('downloadHistory') ?? []).map(normalizeHistoryEntry))
        setBatchColors(getSettingsValue('batchColors') ?? {})
        setBatchLabels(getSettingsValue('batchLabels') ?? {})
        setPrivateMode(getSettingsValue('privateMode'))
        setHideHistoryPane(getSettingsValue('hideHistoryPane'))
        setDownloadMode(getSettingsValue('audioOnly') ? 'dl-audio' : 'dl-vid')
        /* eslint-enable react-hooks/set-state-in-effect */
    }, [])

    // remember the typed url, unless private mode or mid-batch (debounced to avoid writing every keystroke)
    useEffect(() => {
        if (!hasHydratedInput.current || isBatch || privateMode) return
        const timer = setTimeout(() => modifySettings('inputUrl', inputURL), 250)
        return () => clearTimeout(timer)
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
        const results = await Promise.all(urls.map(async (url) => ({ url, tokenId: await postSingleUrl(url) })))
        const newEntries = results.filter((r) => r.tokenId)
        if (newEntries.length === 0) return

        await setBatchColor(batchId, color)
        setBatchColors(prev => ({ ...prev, [batchId]: color }))
        const takenElements = distinctBatches.map((id) => batchLabels[id]?.element).filter(Boolean)
        const label = await assignBatchLabel(batchId, takenElements)
        setBatchLabels(prev => ({ ...prev, [batchId]: label }))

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

    // stable so HistoryEntry's effect doesn't refire every render
    const reportEntryMeta = useCallback((tokenId, meta) => {
        setEntryMeta((prev) => {
            const old = prev[tokenId]
            if (old && old.fileName === meta.fileName && old.status === meta.status && old.originalURL === meta.originalURL) return prev
            return { ...prev, [tokenId]: meta }
        })
    }, [])

    const setEntrySelected = useCallback((tokenId, isSelected) => {
        setSelectedTokens((prev) => {
            const next = new Set(prev)
            if (isSelected) next.add(tokenId)
            else next.delete(tokenId)
            return next
        })
    }, [])

    const dropEntriesState = useCallback((tokenIds) => {
        const dropped = new Set(tokenIds)
        setSelectedTokens((prev) => new Set([...prev].filter((t) => !dropped.has(t))))
        setEntryMeta((prev) => {
            let changed = false
            const next = { ...prev }
            for (const id of tokenIds) {
                if (id in next) {
                    delete next[id]
                    changed = true
                }
            }
            return changed ? next : prev
        })
    }, [])

    // Drops one entry from history
    const deleteHistoryEntry = useCallback(async (tokenId) => {
        const updated = await removeFromHistory(tokenId)
        setDownloadHistory(updated)
        dropEntriesState([tokenId])
    }, [dropEntriesState])

    // Same but also wipes the file off disk
    const deleteHistoryEntryAndFile = useCallback(async (tokenId) => {
        await deleteRemoteFile(tokenId)
        const updated = await removeFromHistory(tokenId)
        setDownloadHistory(updated)
        dropEntriesState([tokenId])
    }, [dropEntriesState])

    // bulk versions of the above, files are deleted in parallel and failures don't block the rest
    const deleteSelected = async (withFiles) => {
        const entries = visibleSelected
        const tokenIds = entries.map((entry) => entry.tokenId)
        if (withFiles) await Promise.allSettled(tokenIds.map((tokenId) => deleteRemoteFile(tokenId)))
        const updated = await removeManyFromHistory(tokenIds)
        setDownloadHistory(updated)
        dropEntriesState(tokenIds)
        const jobIds = new Set(entries.map((entry) => entry.jobId))
        setExpandedHistoryKeys((prev) => new Set([...prev].filter((key) => !jobIds.has(key))))
    }

    const confirmDeleteSelected = () => confirmDialog({
        title: tHistory('deleteSelectedTitle'),
        message: tHistory('deleteSelectedMessage', { count: visibleSelected.length }),
        actions: [
            { label: tHistory('deleteFromHistoryOnly'), onAction: () => deleteSelected(false) },
            { label: tHistory('deleteFileAndFromHistory'), onAction: () => deleteSelected(true) },
        ],
    })

    // same prompt as settings > clear history, then reset everything the page holds about entries
    const confirmClearAll = () => {
        const clearAll = async (withFiles) => {
            await clearHistory(withFiles)
            setDownloadHistory([])
            setSelectedTokens(new Set())
            setExpandedHistoryKeys(new Set())
            setHiddenBatchFilters(new Set())
            setEntryMeta({})
        }
        confirmDialog({
            title: tSettings('clearHistoryTitle'),
            message: tSettings('clearHistoryMessage'),
            actions: [
                { label: tSettings('clearHistoryOnly'), onAction: () => clearAll(false) },
                { label: tSettings('clearHistoryAndFiles'), onAction: () => clearAll(true) },
            ],
        })
    }

    const copySelectedUrls = async () => {
        const urls = visibleSelected.map((entry) => entryMeta[entry.tokenId]?.originalURL ?? entry.url).filter(Boolean)
        if (urls.length === 0) return
        await navigator.clipboard.writeText(urls.join('\n'))
        notify.toast(tHistory('urlsCopied', { count: urls.length }))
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
                                <DlProgress tokenId={tokenIdParam} hostname={hostname} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>

            {/* Main body */}
            <SwiperCard className={'w-full'} title={tNav('downloader')} subtext={t('metaDescription')}>
                <div className='flex flex-col gap-1 bg-transparent' >
                    <InputGroup fullWidth className={"bg-transparent swiper-style overflow-x-hidden items-center!"}>
                        {hostname &&
                            <InputGroup.Prefix className={`bg-transparent transition-opacity duration-300 items-center! pt-0! ${hasMultipleLines ? 'opacity-0' : 'opacity-100'}`}>
                                <SiteIcon className='rounded-full bg-transparent' hostname={hostname} privateMode={privateMode} />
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
                {isProcessingDisabled &&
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
                    headerEnd={downloadHistory.length >= 1 &&
                        <Dropdown>
                            <Button isIconOnly variant='ghost' aria-label={tHistory('moreOptionsAria')}>
                                <EllipsisVerticalIcon className='w-5 h-5' />
                            </Button>
                            <Dropdown.Popover placement='bottom end'>
                                <Dropdown.Menu aria-label={tHistory('moreOptionsAria')} onAction={(key) => { if (key === 'clear-all') confirmClearAll() }}>
                                    <Dropdown.Item id='clear-all' textValue={tHistory('clearAll')} className='text-danger'>{tHistory('clearAll')}</Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown.Popover>
                        </Dropdown>
                    }>
                    {downloadHistory.length >= 1 &&
                        <div className='flex flex-col gap-2'>
                            <div className='flex flex-row gap-2 items-center'>
                                <SearchField aria-label={tHistory('searchAria')} value={searchQuery} onChange={setSearchQuery} fullWidth className='flex-1'>
                                    <SearchField.Group className='swiper-style'>
                                        <SearchField.SearchIcon />
                                        <SearchField.Input placeholder={tHistory('searchPlaceholder')} />
                                        <SearchField.ClearButton />
                                    </SearchField.Group>
                                </SearchField>

                                {/* batch filter, only once there's a batch to filter by */}
                                {distinctBatches.length > 0 &&
                                    <Popover>
                                        <Popover.Trigger>
                                            {/* bordered like the search box, filled icon while some batches are hidden */}
                                            <Button isIconOnly variant='outline' className='swiper-style shrink-0' aria-label={t('batchFilterMenuAria')}>
                                                {hiddenBatchFilters.size > 0 ? <FunnelIconSolid className='w-5 h-5' /> : <FunnelIcon className='w-5 h-5' />}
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
                                                                textValue={batchLabel(batchId)}
                                                                className={({ isSelected }) => `transition-all duration-200 ${isSelected ? 'opacity-100 grayscale-0' : 'opacity-50 grayscale-50'}`}
                                                            >
                                                                <span className='w-3 h-3 rounded-full inline-block mr-2' style={{ backgroundColor: batchColors[batchId] }} />
                                                                {batchLabel(batchId)}
                                                            </ListBoxItem>
                                                        ))}
                                                    </ListBox>
                                                </div>
                                            </Popover.Dialog>
                                        </Popover.Content>
                                    </Popover>
                                }
                            </div>

                            {/* bulk toolbar, only while something on screen is ticked */}
                            {visibleSelected.length > 0 &&
                                <div className='flex flex-row flex-wrap items-center gap-2'>
                                    <Button size='sm' variant='ghost' onPress={() => setSelectedTokens((prev) => new Set([...prev, ...visibleHistory.map((entry) => entry.tokenId)]))}>{tHistory('selectAll')}</Button>
                                    <Button size='sm' variant='ghost' onPress={() => setSelectedTokens(new Set())}>{tHistory('clearSelection')}</Button>
                                    <p className='text-sm opacity-75 flex-1'>{tHistory('selectedCount', { count: visibleSelected.length })}</p>
                                    <Button size='sm' variant='outline' className='swiper-style' onPress={copySelectedUrls}>{tHistory('copyUrls')}</Button>
                                    <Button size='sm' variant='outline' className='swiper-style text-red-800' onPress={confirmDeleteSelected}>{tHistory('deleteSelected')}</Button>
                                </div>
                            }
                        </div>
                    }
                    <ScrollShadow>
                        {downloadHistory.length === 0 ?
                            <Description>{t('historyEmpty')}</Description>
                        : visibleHistory.length === 0 ?
                            <Description>{tHistory('noSearchResults')}</Description>
                        :
                        <Accordion expandedKeys={expandedHistoryKeys} onExpandedChange={setExpandedHistoryKeys}>
                            {visibleHistory.map((entry) => (
                                <HistoryEntry tokenId={entry.tokenId} jobId={entry.jobId} batchId={entry.batchId} color={batchColors[entry.batchId]} batchName={entry.batchId ? batchLabel(entry.batchId) : null} key={entry.jobId}
                                    isSelected={selectedTokens.has(entry.tokenId)} onSelectedChange={setEntrySelected} onMeta={reportEntryMeta}
                                    onDelete={deleteHistoryEntry} onDeleteWithFile={deleteHistoryEntryAndFile} onShowDetails={settokenIdParam} />
                            ))}
                        </Accordion>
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