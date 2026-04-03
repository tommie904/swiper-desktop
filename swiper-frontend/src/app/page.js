'use client'

import './globals.css'
import { Modal, ModalBackdrop, ModalBody, ModalContainer, ModalDialog, Button, Separator, InputGroup, Radio, RadioGroup, Accordion, IconChevronDown, Link, Description, ScrollShadow, Tooltip } from '@heroui/react';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDLPOINTS } from './api-endpoints';
import DLProgressPage from './dl-progress/page';
import { appendToHistory, getSettingsObject, getSettingsValue, modifySettings } from '../../utils/options-handler';
import SwiperData from './data.json'
import { useQueryState } from 'nuqs'
import { getDomainInformation } from '../../utils/swiper-utils';
import HistoryEntry from '../../components/history-entry/HistoryEntry.js';

const DownloaderPage = () => {
    // States
    const [inputURL, setInputURL] = useState('https://youtube.com/') // default 
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [faviconURL, setFaviconURL] = useState('')
    const [hostname, setHostname] = useState('')
    const [receipt, setReceipt] = useState('')
    const [downloadHistory, setDownloadHistory] = useState([])

    // Params
    const [tokenIdParam, settokenIdParam] = useQueryState(SwiperData['paramNames']['tokenId'])

    // Restore saved input URL and download history from localStorage after hydration
    useEffect(() => {
        const saved = getSettingsValue('inputUrl')
        if (saved) setInputURL(saved)
        setDownloadHistory(getSettingsValue('downloadHistory') ?? [])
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
            setHostname(resolvedDomain.name)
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
                settokenIdParam(newTokenId)
                if (newTokenId) {
                    appendToHistory(newTokenId)
                    setDownloadHistory(prev => [...prev, newTokenId])
                }
            });
    }

    // Paste from clipboard
    const pasteFromBoard = () => {
        navigator.clipboard.readText()
            .then((content) => (setInputURL(content)))
    }

    return (
        <div className="page-body justify-center self-center flex flex-row gap-4 h-screen" style={{
            flexDirection: downloadHistory.length >= 1 ? 'row' : 'column'
        }}>
            <title>Swiper</title>
            <meta
                name="description"
                content="Fetch media from your designated website" />

            {/* Progress modal */}
            <Modal isOpen={tokenIdParam != null} onOpenChange={(isOpen) => { if (!isOpen) settokenIdParam(null) }}>
                <Modal.Backdrop variant='blur'>
                    <Modal.Container size='xl' placement='bottom' >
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
            <SwiperCard className={'w-full'} title={'Downloader'} subtext={'Fetch media from your designated website'}>
                <div className='flex flex-col gap-1'>
                    <InputGroup fullWidth>
                        {faviconURL.length > 0 &&
                            <InputGroup.Prefix>
                                <Image className='rounded-full' src={faviconURL} width={18} height={18} alt='' />
                            </InputGroup.Prefix>
                        }
                        <InputGroup.Input
                            value={inputURL}
                            className={'swiper-style'}
                            aria-label='url input field'
                            onChange={(e) => {
                                setInputURL(e.target.value)
                                localStorage.setItem('swiper-input-url', e.target.value)
                            }}
                        />
                        <InputGroup.Suffix>
                            <Button variant='light' className='fg-white p-2 bg-transparent' onPress={pasteFromBoard}>Paste</Button>
                        </InputGroup.Suffix>
                    </InputGroup>
                    <p className='text-xs opacity-50'>Enter the URL to the media you want to download</p>
                </div>


                <Separator className='my-4'></Separator>

                <RadioGroup defaultValue='dl-vid' isDisabled={isProcessingDisabled} onChange={(s) => {
                    modifySettings('audioOnly', s === 'dl-audio')
                }}>
                    <Radio value='dl-vid'>
                        <Radio.Control><Radio.Indicator /></Radio.Control>
                        <Radio.Content>Video<br /><span className='text-xs opacity-50'>Prefer to fetch in video format</span></Radio.Content>
                    </Radio>
                    <Radio value='dl-audio'>
                        <Radio.Control><Radio.Indicator /></Radio.Control>
                        <Radio.Content>Audio<br /><span className='text-xs opacity-50'>Prefer to fetch in audio format</span></Radio.Content>
                    </Radio>
                </RadioGroup>

                {/* little message letting the user know that no post processing means it disables the ability to use the radio toggles */}
                {getSettingsValue('disablePostProcessing') == true &&
                    <Description className='mt-2'>Post-processing is disabled, you can't select the above options until you enable it again.</Description>
                }

                <Tooltip>
                    <Tooltip.Trigger>
                        <Button variant='outline' id='dl-button' className='mt-6 -mb-4 flex justify-center items-center flex-row-reverse w-full swiper-style bottom-0' onPress={sendRequest}>Fetch</Button>
                    </Tooltip.Trigger>
                    <Tooltip.Content>Download media from the entered URL</Tooltip.Content>
                </Tooltip>
            </SwiperCard>

            {/* logs and statuses */}
            <SwiperCard style={{
                height: downloadHistory.length >= 1 ? '30.5rem' : '12rem',
                maxHeight: downloadHistory.length >= 1 ? '30.5rem' : '12rem'
                }} className='w-full swiper-style rounded-md' title={"Download History"} subtext={"Locally saved download history"}>
                <ScrollShadow>
                    {downloadHistory.length >= 1 ?
                    <Accordion>
                        {downloadHistory.slice(0, getSettingsValue('maxHistoryLength')).map((v, i) => (
                            <HistoryEntry tokenId={v} key={i} />
                        ))}
                    </Accordion>
                    :
                    <Description>There's no download history avaliable right now. Begin downloading to populate this log.</Description>
                }
                </ScrollShadow>
            </SwiperCard>
        </div>
    );
}

export default DownloaderPage;