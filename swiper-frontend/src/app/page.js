'use client'

import './globals.css'
import { Modal, ModalBackdrop, ModalBody, ModalContainer, ModalDialog, Button, Separator, InputGroup, Radio, RadioGroup, Accordion, IconChevronDown, Link } from '@heroui/react';
import SwiperCard from '../../components/swiper-card/SwiperCard';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDLPOINTS } from './api-endpoints';
import DLProgressPage from './dl-progress/page';
import { getSettingsObject, getSettingsValue, modifySettings } from '../../utils/options-handler';
import SwiperData from './data.json'
import { useQueryState } from 'nuqs'
import { getDomainInformation } from '../../utils/swiper-utils';

const DownloaderPage = () => {
    // States
    const [inputURL, setInputURL] = useState('https://youtube.com/')
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [faviconURL, setFaviconURL] = useState('')
    const [hostname, setHostname] = useState('')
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
            const resolvedDomain = getDomainInformation(inputURL)
            setFaviconURL(resolvedDomain.favicon)
            setHostname(resolvedDomain.name)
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
                console.log(data)
                setReceipt(data?.message)
                settokenIdParam(data?.message?.tokenId)
            });
    }

    // Paste from clipboard
    const pasteFromBoard = () => {
        navigator.clipboard.readText()
            .then((content) => (setInputURL(content)))
    }

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen px-28">
            {/* Progress modal */}
            <Modal isOpen={tokenIdParam != null} onOpenChange={(isOpen) => { if (!isOpen) settokenIdParam(null) }}>
                <Modal.Backdrop variant='blur'>
                    <Modal.Container size='xl' placement='bottom' >
                        <Modal.Dialog className='transition-all p-0 w-188 swpr-div-style'>
                            <Modal.CloseTrigger slot="close" className='z-50 bg-transparent' />
                            <Modal.Body className='p-0 m-0'>
                                <DLProgressPage tokenId={tokenIdParam} hostname={hostname} favicon={faviconURL} />
                            </Modal.Body>
                        </Modal.Dialog>
                    </Modal.Container>
                </Modal.Backdrop>
            </Modal>

            {/* Main body */}
            <SwiperCard title={'Downloader'} subtext={'Fetch media from your designated website'}>
                <div className='flex flex-col gap-1'>
                    <InputGroup fullWidth>
                        {faviconURL.length > 0 &&
                            <InputGroup.Prefix>
                                <Image className='rounded-full' src={faviconURL} width={18} height={18} alt='' />
                            </InputGroup.Prefix>
                        }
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
                <Button variant='secondary' id='dl-button' className='mt-6 -mb-4 flex justify-center items-center flex-row-reverse w-full' onPress={sendRequest}>Fetch</Button>
            </SwiperCard>

            {/* logs and statuses */}
            <SwiperCard className='w-full max-h-128 swpr-div-style rounded-md' title={"Download History"} subtext={"Locally saved download history"}>
                <Accordion>
                    <Accordion.Item key={0} className={"rounded-md"}>
                        <Accordion.Heading>
                            <Accordion.Trigger>
                                {false ? (
                                    <span className="mr-3 size-4 shrink-0 text-muted">{/* ICON */}</span>
                                ) : null}
                                <div className='flex flex-col gap-1'>
                                    <p className=' font-bold'>File name.mp4 • session-id-blah-blah-blah</p>
                                    <p className='opacity-35 text-red-500'>Status, Expired 2 days ago.</p>
                                </div>
                                <Accordion.Indicator>
                                    <IconChevronDown />
                                </Accordion.Indicator>
                            </Accordion.Trigger>
                        </Accordion.Heading>
                        <Accordion.Panel>
                            <Accordion.Body className='flex flex-col gap-2'>
                                <Link>Download url</Link>
                            </Accordion.Body>
                        </Accordion.Panel>
                    </Accordion.Item>
                </Accordion>
            </SwiperCard>
        </div>
    );
}

export default DownloaderPage;