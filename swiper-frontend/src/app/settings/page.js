'use client'

import './settings.css'
import '../globals.css'
import { Tabs, Tab, Slider, Checkbox, Divider, Switch } from '@nextui-org/react';
import { Select, SelectSection, SelectItem } from "@nextui-org/select";
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import { getSettingsObject, getSettingsValue, modifySettings } from '../options-handler';
import { useState } from 'react';

const SettingsPage = () => {
    // Boolean states
    const [useMetadata, setUseMetadata] = useState(getSettingsValue('embedMetadata'));
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [isVideoUnmuted, setVideoUnmuted] = useState(getSettingsValue('videoUnmuted'));

    // Preset data
    var presets = {
        resolutions: [
            { title: '240p', value: 240 },
            { title: '360p', value: 360 },
            { title: '480p', value: 480 },
            { title: '720p', value: 720 },
            { title: '1080p', value: 1080 },
            { title: '1440p', value: 1440 },
            { title: '2160p', value: 2160 },
            { title: '4320p', value: 4320 },
        ],
        video_codecs: [
            { title: 'H.264', value: 'libx264' },
            { title: 'H.265', value: 'libx265' },
            { title: 'VP8', value: 'libvpx-vp8' },
            { title: 'VP9', value: 'libvpx-vp9' }
        ],
        audio_codecs: [
            { title: 'Opus', value: 'opus' },
            { title: 'FLAC', value: 'flac' },
            { title: 'AAC', value: 'aac' },
            { title: 'Vorbis', value: 'vorbis' },
        ],
        title_formats: [
            { title: 'Normal', value: 'normal' },
            { title: 'Nerdy', value: 'nerdy' },
            { title: 'Pretty', value: 'pretty' },
            { title: 'Shortened', value: 'shortened' },
        ],
        video_extensions: [
            { title: 'MP4', value: 'mp4' },
            { title: 'WEBM', value: 'webm' },
            { title: 'MPEG', value: 'mpeg' }
        ],
        audio_extensions: [
            { title: 'MP3', value: 'mp3' },
            { title: 'M4A', value: 'm4a' },
            { title: 'WEBM', value: 'webm' },
            { title: 'WAV', value: 'wav' }
        ],
    }

    return (
        <main className="page-body">
            <SwiperCard title={'Settings'} subtext={'Configure the behavior of swiper'}>
                <Tabs variant='underlined'>
                    <Tab title='General'>
                        <div className='flex gap-4 flex-col'>
                            <div className='flex gap-5 flex-col'>
                                <p className='text-sm opacity-75'>Global options</p>
                                {/* Embed metadata switch */}
                                <Switch isSelected={useMetadata} onValueChange={(v) => {setUseMetadata(v); modifySettings('embedMetadata', v); }} radius='full'>Embed metadata</Switch>
                                {/* Disable post processing switch */}
                                <Switch isSelected={isProcessingDisabled} onValueChange={(v) => {setProcessingDisabled(v); modifySettings('disablePostProcessing', v); }} radius='full'>Disable post-processing (files are sent back faster)</Switch>
                                {/* Resolution selector */}
                                <Select
                                    variant='flat'
                                    labelPlacement='outside'
                                    fullWidth
                                    label="File name format"
                                    placeholder="Select title format"
                                    description='The format the file will be named in'
                                    items={presets.title_formats}
                                    defaultSelectedKeys={[getSettingsValue('titleFormat')]}
                                >
                                    {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('titleFormat', item.value) }}>{item.title}</SelectItem>}
                                </Select>
                            </div>
                        </div>
                    </Tab>
                    <Tab title='Video' isDisabled={isProcessingDisabled}>
                        <div className='flex gap-4 flex-col'>
                            {/* Resolution selector */}
                            <Select
                                variant='flat'
                                labelPlacement='outside'
                                fullWidth
                                label="Preferred video resolution"
                                placeholder="Select video resolution"
                                description='The closest resolution that will be downloaded.'
                                items={presets.resolutions}
                                defaultSelectedKeys={[getSettingsValue('height')]}
                                isDisabled={isProcessingDisabled}
                            >
                                {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('height', item.value) }}>{item.title}</SelectItem>}
                            </Select>

                            {/* Video codec selector */}
                            <Select
                                variant='flat'
                                labelPlacement='outside'
                                fullWidth
                                label="Preferred video codec"
                                placeholder="Select video codec"
                                description='The preferred video codec.'
                                items={presets.video_codecs}
                                defaultSelectedKeys={[getSettingsValue('preferredCodec')]}
                                isDisabled={isProcessingDisabled}
                            >
                                {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('preferredCodec', item.value) }}>{item.title}</SelectItem>}

                            </Select>

                            {/* Video extension selector */}
                            <Select
                                variant='flat'
                                labelPlacement='outside'
                                fullWidth
                                label="Video file extension"
                                placeholder="Select video extension name"
                                description='The preferred video extension for the file.'
                                items={presets.video_extensions}
                                defaultSelectedKeys={[getSettingsValue('videoExtension')]}
                                isDisabled={isProcessingDisabled}
                            >
                                {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('videoExtension', item.value) }}>{item.title}</SelectItem>}
                            </Select>

                            {/* Is video muted */}
                            <p className='text-sm opacity-75'>Audio channel</p>
                            <Switch isSelected={isVideoUnmuted} isDisabled={isProcessingDisabled} onValueChange={(v) => {setVideoUnmuted(v); modifySettings('videoUnmuted', v); }} radius='full'>Download video with audio</Switch>
                        </div>
                    </Tab>
                    <Tab title='Audio' isDisabled={isProcessingDisabled}>
                        <div className='flex gap-4 flex-col'>
                            {/* Audio codec selector */}
                            <Select
                                variant='flat'
                                labelPlacement='outside'
                                fullWidth
                                label="Preferred audio codec"
                                placeholder="Select audio codec"
                                description='The preferred audio codec.'
                                items={presets.audio_codecs}
                                selectionMode='single'
                                defaultSelectedKeys={[getSettingsValue('audioCodec')]}
                                isDisabled={isProcessingDisabled}
                            >
                                {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('audioCodec', item.value) }}>{item.title}</SelectItem>}

                            </Select>

                            {/* Audio extension selector */}
                            <Select
                                variant='flat'
                                labelPlacement='outside'
                                fullWidth
                                label="Audio file extension"
                                placeholder="Select audio extension name"
                                description='The preferred audio extension for the file.'
                                items={presets.audio_extensions}
                                defaultSelectedKeys={[getSettingsValue('audioExtension')]}
                                isDisabled={isProcessingDisabled}
                            >
                                {(item) => <SelectItem key={item.value} onPress={() => { modifySettings('audioExtension', item.value) }}>{item.title}</SelectItem>}

                            </Select>
                        </div>
                    </Tab>
                </Tabs>
            </SwiperCard>
        </main>
    );
}

export default SettingsPage;