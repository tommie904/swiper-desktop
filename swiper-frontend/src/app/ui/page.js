'use client'

import './ui.css'
import '../globals.css'
import { useDisclosure, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Autocomplete, Button, ButtonGroup, Checkbox, Divider, Input, Radio, RadioGroup } from '@nextui-org/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { STATIC_SWIPER_ENDLPOINTS } from '../api-endpoints';
import DLProgressPage from '../dl-progress/page';
import { getSettingsObject, getSettingsValue, modifySettings } from '../options-handler';
import { useSearchParams } from 'next/navigation'
import SwiperData from '../data.json'
import { useQueryState } from 'nuqs'

const DownloaderPage = () => {
    // States
    const [inputURL, setInputURL] = useState('https://youtube.com/')
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [faviconURL, setFaviconURL] = useState('')
    const [receipt, setReceipt] = useState('')
    const { isOpen: isProgressOpen, onOpen: onProgressOpen, onOpenChange } = useDisclosure();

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
                onProgressOpen()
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
            <Modal backdrop='blur' isOpen={tokenIdParam} onClose={() => { settokenIdParam('') }} onOpenChange={onOpenChange} size='full'>
                <ModalContent className='bg-transparent'>
                    {(onClose) => (
                        <div>
                            <ModalBody>
                                <DLProgressPage tokenId={tokenIdParam}>

                                </DLProgressPage>
                            </ModalBody>
                        </div>
                    )}
                </ModalContent>
            </Modal>

            {/* Main body */}
            <SwiperCard title={'Swiper'} subtext={'Fetch media from your designated website'}>

                <div className='flex flex-row'>
                    <Input classNames={{
                        inputWrapper: 'pr-0',
                    }} value={inputURL} onValueChange={setInputURL} labelPlacement="outside" description='Enter the URL to the media you want to download'
                        endContent={
                            <Button variant='shadow' className=' bg-white/[.075] fg-white p-2' onPress={pasteFromBoard}>Paste</Button>
                        }
                        startContent={
                            <Image className='rounded-full' src={faviconURL} width={18} height={18}></Image>
                        }></Input>
                </div>


                <Divider className='my-4'></Divider>

                <RadioGroup size='md' label="File type" defaultValue='dl-vid' isDisabled={isProcessingDisabled} onValueChange={(s) => {
                    var audioOnlyFlag = (s == 'dl-audio')
                    modifySettings('audioOnly', audioOnlyFlag)
                }}>
                    <Radio value={'dl-vid'} description='Prefer to fetch in video format'>Video
                    </Radio>
                    <Radio value={'dl-audio'} description='Prefer to fetch in audio format'>Audio</Radio>
                </RadioGroup>

                <Button id='dl-button' className='absolute bg-white/[.075] fg-white' onPress={sendRequest}>Fetch</Button>
            </SwiperCard>
        </main>
    );
}

export default DownloaderPage;