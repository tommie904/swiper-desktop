'use client'

import './globals.css'
import { Modal, ModalBackdrop, ModalBody, ModalContainer, ModalDialog, Button, Separator, InputGroup, Radio, RadioGroup, Accordion, IconChevronDown, Link, Description, ScrollShadow, Tooltip, Switch, toast } from '@heroui/react';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDLPOINTS, deleteRemoteFile } from './api-endpoints';
import DLProgressPage from './dl-progress/page';
import { appendToHistory, getSettingsObject, getSettingsValue, modifySettings, removeFromHistory } from '../../utils/options-handler';
import SwiperData from './programdata.json'
import { useQueryState } from 'nuqs'
import { getDomainInformation } from '../../utils/swiper-utils';
import HistoryEntry from '../../components/history-entry/HistoryEntry.js';
import { useTranslations } from 'next-intl';

const DownloaderPageContent = () => {
    const t = useTranslations('Downloader');
    const tCommon = useTranslations('Common');
    const tNav = useTranslations('Navbar');
    // States
    const [inputURL, setInputURL] = useState('https://youtube.com/') // default 
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [faviconURL, setFaviconURL] = useState('')
    const [hostname, setHostname] = useState('')
    const [receipt, setReceipt] = useState('')
    const [downloadHistory, setDownloadHistory] = useState([])
    const [expandedHistoryKeys, setExpandedHistoryKeys] = useState(new Set())
    const [privateMode, setPrivateMode] = useState(false)
    const [hideHistoryPane, setHideHistoryPane] = useState(false)
    const [downloadMode, setDownloadMode] = useState('dl-vid')

    // Params
    const [tokenIdParam, settokenIdParam] = useQueryState(SwiperData['paramNames']['tokenId'])

    // History pane is hidden in private mode too, not just when the user's turned it off in settings
    const showHistory = !privateMode && !hideHistoryPane

    // Restore saved input URL and download history from localStorage after hydration
    useEffect(() => {
        const saved = getSettingsValue('inputUrl')
        if (saved) setInputURL(saved)
        setDownloadHistory(getSettingsValue('downloadHistory') ?? [])
        setPrivateMode(getSettingsValue('privateMode'))
        setHideHistoryPane(getSettingsValue('hideHistoryPane'))
        setDownloadMode(getSettingsValue('audioOnly') ? 'dl-audio' : 'dl-vid') // restore the video/audio pick like every other setting
    }, [tokenIdParam])

    // Use the duckduckgo trick for fetching favicons and auto-resolve URL
    useEffect(() => {
        try {
            // Prepare URL
            if (!/^https?:\/\//i.test(inputURL)) {
                setInputURL('http://' + inputURL);
            }

            // Fetch favicon and set the state
            const resolvedDomain = getDomainInformation(inputURL)
            setFaviconURL(resolvedDomain.favicon)
            setHostname(resolvedDomain.hostname)
            modifySettings('inputUrl', inputURL)
        } catch (ex) {
            setFaviconURL('')
        }
    }, [inputURL]);

    // Send request
    const sendRequest = async () => {
        // Compile request
        const requestBody = {
            inputURL: inputURL,
            downloadOptions: await getSettingsObject(),
        };

        const fetchOptions = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            // cache: 'force-cache',
            body: JSON.stringify(requestBody),
        };

        fetch(STATIC_SWIPER_ENDLPOINTS.processRequest, fetchOptions)
            .then(response => response.json())
            .then(data => {
                //console.log(data)
                setReceipt(data?.message)
                const newTokenId = data?.message?.tokenId
                if (!newTokenId) return

                if (showHistory) {
                    // queue box handles it, just toast that the download started
                    appendToHistory(newTokenId)
                    setDownloadHistory(prev => [newTokenId, ...prev])
                    setExpandedHistoryKeys(prev => new Set(prev).add(newTokenId))
                    toast(t('downloadStarted'))
                } else {
                    // no queue box visible, fall back to the modal
                    settokenIdParam(newTokenId)
                }
            });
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
                    <InputGroup fullWidth className={"bg-transparent swiper-style"}>
                        {faviconURL.length > 0 &&
                            <InputGroup.Prefix className='bg-transparent'>
                                <Image className='rounded-full bg-transparent' src={faviconURL} width={18} height={18} alt='' />
                            </InputGroup.Prefix>
                        }
                        <InputGroup.Input
                            value={inputURL}
                            className={'bg-transparent'}
                            aria-label={t('urlInputLabel')}
                            onChange={(e) => {
                                setInputURL(e.target.value)
                                localStorage.setItem('swiper-input-url', e.target.value)
                            }}
                        />
                        <InputGroup.Suffix className='bg-transparent'>
                            <Button variant='light' className='fg-white p-2 bg-transparent' onPress={pasteFromBoard}>{t('paste')}</Button>
                        </InputGroup.Suffix>
                    </InputGroup>
                    <p className='text-xs opacity-50'>{t('helperText')}</p>
                </div>


                <Separator className='my-4'></Separator>

                <RadioGroup value={downloadMode} isDisabled={isProcessingDisabled} onChange={(s) => {
                    setDownloadMode(s)
                    modifySettings('audioOnly', s === 'dl-audio')
                }}>
                    <Radio value='dl-vid'>
                        <Radio.Control><Radio.Indicator /></Radio.Control>
                        <Radio.Content>{tCommon('video')}<br /><span className='text-xs opacity-50'>{t('videoHelp')}</span></Radio.Content>
                    </Radio>
                    <Radio value='dl-audio'>
                        <Radio.Control><Radio.Indicator /></Radio.Control>
                        <Radio.Content>{tCommon('audio')}<br /><span className='text-xs opacity-50'>{t('audioHelp')}</span></Radio.Content>
                    </Radio>
                </RadioGroup>

                {/* little message letting the user know that no post processing means it disables the ability to use the radio toggles */}
                {getSettingsValue('disablePostProcessing') == true &&
                    <Description className='mt-2'>{t('postProcessingDisabledNotice')}</Description>
                }

                <Switch className='mt-4' isSelected={privateMode} onChange={(v) => { setPrivateMode(v); modifySettings('privateMode', v); }}>
                    <Switch.Control><Switch.Thumb /></Switch.Control>
                    <Switch.Content>{t('privateMode')}<br /><span className='text-xs opacity-50'>{t('privateModeHelp')}</span></Switch.Content>
                </Switch>

                <Tooltip delay={SwiperData.tooltipDelay}>
                    <Tooltip.Trigger>
                        <Button variant='outline' id='dl-button' className='mt-6 -mb-4 flex justify-center items-center flex-row-reverse w-full swiper-style bottom-0' onPress={sendRequest}>{t('fetch')}</Button>
                    </Tooltip.Trigger>
                    <Tooltip.Content>{t('fetchTooltip')}</Tooltip.Content>
                </Tooltip>
            </SwiperCard>

            {/* logs and statuses */}
            {showHistory &&
                <SwiperCard style={{
                    height: downloadHistory.length >= 1 ? '30.5rem' : '12rem',
                    maxHeight: downloadHistory.length >= 1 ? '30.5rem' : '12rem'
                    }} className='w-full swiper-style' title={t('historyTitle')} subtext={t('historySubtext')}>
                    <ScrollShadow>
                        {downloadHistory.length >= 1 ?
                        <Accordion expandedKeys={expandedHistoryKeys} onExpandedChange={setExpandedHistoryKeys}>
                            {downloadHistory.slice(0, getSettingsValue('maxHistoryLength')).map((v) => (
                                <HistoryEntry tokenId={v} key={v} onDelete={deleteHistoryEntry} onDeleteWithFile={deleteHistoryEntryAndFile} onShowDetails={settokenIdParam} />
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