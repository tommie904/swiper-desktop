'use client'

import './ui/ui.css'
import './globals.css'
import { Modal, ModalBackdrop, ModalBody, ModalContainer, ModalDialog, Button, Separator, InputGroup, Radio, RadioGroup } from '@heroui/react';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDLPOINTS } from './api-endpoints';
import DLProgressPage from './dl-progress/page';
import { getSettingsObject, getSettingsValue, modifySettings } from './options-handler';
import SwiperData from './data.json'
import { useQueryState } from 'nuqs'

const DownloaderPage = () => {
    // States
    const [inputURL, setInputURL] = useState('https://youtube.com/')
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [faviconURL, setFaviconURL] = useState('')
    const [receipt, setReceipt] = useState('')

    // Params
    const [tokenIdParam, settokenIdParam] = useQueryState(SwiperData['paramNames']['tokenId'])

    // Use the duckduckgo trick for fetching favicons and auto-resolve URL
    useEffect(() => {
        try {
            // Prepare URL
            if (!/^https?:\/\//i.test(inputURL)) {
                setInputURL('http://' + inputURL);
            }

            // Fetch favicon and set the state
            const url_obj = new URL(inputURL)
            const resolved_url = `https://icons.duckduckgo.com/ip3/${url_obj.hostname}.ico`
            setFaviconURL(resolved_url)
        } catch (ex) {
            console.warn(ex)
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
            cache: 'force-cache',
            body: JSON.stringify(requestBody),
        };

        fetch(STATIC_SWIPER_ENDLPOINTS.processRequest, fetchOptions)
            .then(response => response.json())
            .then(data => {
                console.log(data)
                setReceipt(data?.message)
                settokenIdParam(data?.message?.tokenId)
            });
    }

    // Paste from clipboard
    const pasteFromBoard = () => {
        navigator.clipboard.readText()
        .then((content)=> (setInputURL(content)))
    }

    return (
        <main className="page-body">
            {/* Progress modal */}
            <Modal isOpen={Boolean(tokenIdParam)} onOpenChange={(isOpen) => { if (!isOpen) settokenIdParam('') }}>
                <ModalBackdrop variant='blur' />
                <ModalContainer size='full'>
                    <ModalDialog className='bg-transparent'>
                        <ModalBody>
                            <DLProgressPage tokenId={tokenIdParam}>

                            </DLProgressPage>
                        </ModalBody>
                    </ModalDialog>
                </ModalContainer>
            </Modal>

            {/* Main body */}
            <SwiperCard title={'Downloader'} subtext={'Fetch media from your designated website'}>
                <div className='flex flex-col gap-1'>
                    <InputGroup fullWidth>
                        <InputGroup.Prefix>
                            <Image className='rounded-full' src={faviconURL} width={18} height={18} alt='' />
                        </InputGroup.Prefix>
                        <InputGroup.Input
                            value={inputURL}
                            onChange={(e) => setInputURL(e.target.value)}
                        />
                        <InputGroup.Suffix>
                            <Button variant='light' className='fg-white p-2' onPress={pasteFromBoard}>Paste</Button>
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

                <Button id='dl-button' className='absolute bg-white/[.075] fg-white' onPress={sendRequest}>Fetch</Button>
            </SwiperCard>
        </main>
    );
}

export default DownloaderPage;