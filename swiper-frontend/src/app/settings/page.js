'use client'

import './settings.css'
import '../globals.css'
import { Tabs, TabList, Tab, TabPanel, Switch, Select, ListBox, ListBoxItem, NumberField } from '@heroui/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import { getSettingsValue, modifySettings } from '../../../utils/options-handler';
import { getCompatibleVideoExtensions, getCompatibleAudioExtensions } from '../../../utils/codec-compat';
import { useState, useEffect } from 'react';

const SettingsPage = () => {
    // Boolean states — initialised with defaults to match server render, then hydrated from localStorage
    const [useMetadata, setUseMetadata] = useState(true);
    const [isProcessingDisabled, setProcessingDisabled] = useState(false);
    const [isVideoUnmuted, setVideoUnmuted] = useState(true);
    const [autoDownload, setAutoDownload] = useState(true);

    // Select states
    const [titleFormat, setTitleFormat] = useState('normal');

    // Codec/extension states for compatibility filtering
    const [videoCodec, setVideoCodec] = useState('libx264');
    const [audioCodec, setAudioCodec] = useState('aac');
    const [videoExt, setVideoExt] = useState('mp4');
    const [audioExt, setAudioExt] = useState('m4a');

    // Load persisted values from localStorage after hydration
    useEffect(() => {
        setUseMetadata(getSettingsValue('embedMetadata'));
        setProcessingDisabled(getSettingsValue('disablePostProcessing'));
        setVideoUnmuted(getSettingsValue('videoUnmuted'));
        setAutoDownload(getSettingsValue('autoDownload'));
        setTitleFormat(getSettingsValue('titleFormat'));
        setVideoCodec(getSettingsValue('preferredCodec'));
        setAudioCodec(getSettingsValue('audioCodec'));
        setVideoExt(getSettingsValue('videoExtension'));
        setAudioExt(getSettingsValue('audioExtension'));
    }, []);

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
            { title: 'WAV', value: 'wav' },
            { title: 'OGG', value: 'ogg' },
            { title: 'FLAC', value: 'flac' }
        ],
    }

    // Filter extensions to only show compatible options for the selected codec
    const compatibleVideoExts = presets.video_extensions.filter(
        (ext) => getCompatibleVideoExtensions(videoCodec).includes(ext.value)
    )
    const compatibleAudioExts = presets.audio_extensions.filter(
        (ext) => getCompatibleAudioExtensions(audioCodec).includes(ext.value)
    )

    // When the video codec changes, auto-correct the extension if it's no longer compatible
    const handleVideoCodecChange = (key) => {
        const codec = String(key)
        setVideoCodec(codec)
        modifySettings('preferredCodec', codec)
        const compatible = getCompatibleVideoExtensions(codec)
        if (!compatible.includes(videoExt)) {
            const newExt = compatible[0] || 'mp4'
            setVideoExt(newExt)
            modifySettings('videoExtension', newExt)
        }
    }

    // When the audio codec changes, auto-correct the extension if it's no longer compatible
    const handleAudioCodecChange = (key) => {
        const codec = String(key)
        setAudioCodec(codec)
        modifySettings('audioCodec', codec)
        const compatible = getCompatibleAudioExtensions(codec)
        if (!compatible.includes(audioExt)) {
            const newExt = compatible[0] || 'm4a'
            setAudioExt(newExt)
            modifySettings('audioExtension', newExt)
        }
    }

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <SwiperCard className={'w-full'} title={'Settings'} subtext={'Configure the behavior of swiper'}>
                <title>Settings</title>
                <meta
                    name="description"
                    content="Configure the bahavior of swiper" />
                <Tabs variant='primary'>
                    <TabList className='swiper-style'>
                        <Tab id="general">General</Tab>
                        <Tab id="video" isDisabled={isProcessingDisabled}>Video</Tab>
                        <Tab id="audio" isDisabled={isProcessingDisabled}>Audio</Tab>
                    </TabList>
                    <TabPanel id="general">
                        <div className='flex gap-4 flex-col'>
                            <div className='flex gap-5 flex-col'>
                                <p className='text-sm opacity-75'>Global options</p>
                                <Switch isSelected={useMetadata} onChange={(v) => { setUseMetadata(v); modifySettings('embedMetadata', v); }}>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    <Switch.Content>Embed metadata</Switch.Content>
                                </Switch>
                                <Switch isSelected={isProcessingDisabled} onChange={(v) => { setProcessingDisabled(v); modifySettings('disablePostProcessing', v); }}>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    <Switch.Content>Disable post-processing (files are sent back faster)</Switch.Content>
                                </Switch>
                                <Switch isSelected={autoDownload} onChange={(v) => { setAutoDownload(v); modifySettings('autoDownload', v); }}>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    <Switch.Content>Auto download when ready</Switch.Content>
                                </Switch>
                                <p className='text-sm opacity-75'>File name format</p>
                                <Select
                                    fullWidth
                                    selectionMode='single'
                                    selectedKey={titleFormat}
                                    onSelectionChange={(key) => { const v = String(key); setTitleFormat(v); modifySettings('titleFormat', v) }}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder="Select title format" />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover >
                                        <ListBox items={presets.title_formats}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>

                                <p className='text-sm opacity-75'>Max history length</p>
                                <NumberField defaultValue={getSettingsValue('maxHistoryLength')} minValue={1} maxValue={100} onChange={(v) => { modifySettings('maxHistoryLength', Number(v)) }}>
                                    <NumberField.Group className={'swiper-style'}>
                                        <NumberField.DecrementButton />
                                        <NumberField.Input />
                                        <NumberField.IncrementButton />
                                    </NumberField.Group>
                                </NumberField>
                            </div>
                        </div>
                    </TabPanel>
                    <TabPanel id="video">
                        <div className='flex gap-4 flex-col'>
                            <p className='text-sm opacity-75'>Preferred video resolution</p>
                            <Select
                                fullWidth
                                isDisabled={isProcessingDisabled}
                                defaultSelectedKey={String(getSettingsValue('height'))}
                                onSelectionChange={(key) => { modifySettings('height', Number(key)) }}
                            >
                                <Select.Trigger className={"swiper-style"}>
                                    <Select.Value placeholder="Select video resolution" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={presets.resolutions}>
                                        {(item) => <ListBoxItem id={String(item.value)}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                            <p className='text-sm opacity-75'>Preferred video codec</p>
                            <Select
                                fullWidth
                                isDisabled={isProcessingDisabled}
                                defaultSelectedKey={getSettingsValue('preferredCodec')}
                                onSelectionChange={handleVideoCodecChange}
                            >
                                <Select.Trigger className={"swiper-style"}>
                                    <Select.Value placeholder="Select video codec" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={presets.video_codecs}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                            <p className='text-sm opacity-75'>Video file extension</p>
                            <Select
                                fullWidth
                                isDisabled={isProcessingDisabled}
                                selectedKey={videoExt}
                                onSelectionChange={(key) => { const ext = String(key); setVideoExt(ext); modifySettings('videoExtension', ext) }}
                            >
                                <Select.Trigger className={"swiper-style"}>
                                    <Select.Value placeholder="Select video extension" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={compatibleVideoExts}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                            <p className='text-sm opacity-75'>Audio channel</p>
                            <Switch isSelected={isVideoUnmuted} isDisabled={isProcessingDisabled} onChange={(v) => { setVideoUnmuted(v); modifySettings('videoUnmuted', v); }}>
                                <Switch.Control><Switch.Thumb /></Switch.Control>
                                <Switch.Content>Download video with audio</Switch.Content>
                            </Switch>
                        </div>
                    </TabPanel>
                    <TabPanel id="audio">
                        <div className='flex gap-4 flex-col'>
                            <p className='text-sm opacity-75'>Preferred audio codec</p>
                            <Select
                                fullWidth
                                isDisabled={isProcessingDisabled}
                                defaultSelectedKey={getSettingsValue('audioCodec')}
                                onSelectionChange={handleAudioCodecChange}
                            >
                                <Select.Trigger className={"swiper-style"}>
                                    <Select.Value placeholder="Select audio codec" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={presets.audio_codecs}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                            <p className='text-sm opacity-75'>Audio file extension</p>
                            <Select
                                fullWidth
                                isDisabled={isProcessingDisabled}
                                selectedKey={audioExt}
                                onSelectionChange={(key) => { const ext = String(key); setAudioExt(ext); modifySettings('audioExtension', ext) }}
                            >
                                <Select.Trigger className={"swiper-style"}>
                                    <Select.Value placeholder="Select audio extension" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={compatibleAudioExts}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                        </div>
                    </TabPanel>
                </Tabs>
            </SwiperCard>
        </div>
    );
}

export default SettingsPage;