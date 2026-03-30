'use client'

import './settings.css'
import '../globals.css'
import { Tabs, TabList, Tab, TabPanel, Switch, Select, ListBox, ListBoxItem } from '@heroui/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import { getSettingsValue, modifySettings } from '../options-handler';
import { useState } from 'react';

const SettingsPage = () => {
    // Boolean states
    const [useMetadata, setUseMetadata] = useState(getSettingsValue('embedMetadata'));
    const [isProcessingDisabled, setProcessingDisabled] = useState(getSettingsValue('disablePostProcessing'));
    const [isVideoUnmuted, setVideoUnmuted] = useState(getSettingsValue('videoUnmuted'));
    const [autoDownload, setAutoDownload] = useState(getSettingsValue('autoDownload'));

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
                <Tabs variant='primary'>
                    <TabList className='swpr-div-style'>
                        <Tab id="general">General</Tab>
                        <Tab id="video" isDisabled={isProcessingDisabled}>Video</Tab>
                        <Tab id="audio" isDisabled={isProcessingDisabled}>Audio</Tab>
                    </TabList>
                    <TabPanel id="general">
                        <div className='flex gap-4 flex-col'>
                            <div className='flex gap-5 flex-col'>
                                <p className='text-sm opacity-75'>Global options</p>
                                <Switch isSelected={useMetadata} onChange={(v) => {setUseMetadata(v); modifySettings('embedMetadata', v); }}>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    <Switch.Content>Embed metadata</Switch.Content>
                                </Switch>
                                <Switch isSelected={isProcessingDisabled} onChange={(v) => {setProcessingDisabled(v); modifySettings('disablePostProcessing', v); }}>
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
                                    defaultSelectedKey={getSettingsValue('titleFormat')}
                                    onSelectionChange={(key) => { modifySettings('titleFormat', String(key)) }}
                                >
                                    <Select.Trigger className={"swpr-div-style"}>
                                        <Select.Value placeholder="Select title format" />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover >
                                        <ListBox items={presets.title_formats}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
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
                                <Select.Trigger className={"swpr-div-style"}>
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
                                onSelectionChange={(key) => { modifySettings('preferredCodec', String(key)) }}
                            >
                                <Select.Trigger className={"swpr-div-style"}>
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
                                defaultSelectedKey={getSettingsValue('videoExtension')}
                                onSelectionChange={(key) => { modifySettings('videoExtension', String(key)) }}
                            >
                                <Select.Trigger className={"swpr-div-style"}>
                                    <Select.Value placeholder="Select video extension" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={presets.video_extensions}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                            <p className='text-sm opacity-75'>Audio channel</p>
                            <Switch isSelected={isVideoUnmuted} isDisabled={isProcessingDisabled} onChange={(v) => {setVideoUnmuted(v); modifySettings('videoUnmuted', v); }}>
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
                                onSelectionChange={(key) => { modifySettings('audioCodec', String(key)) }}
                            >
                                <Select.Trigger className={"swpr-div-style"}>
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
                                defaultSelectedKey={getSettingsValue('audioExtension')}
                                onSelectionChange={(key) => { modifySettings('audioExtension', String(key)) }}
                            >
                                <Select.Trigger className={"swpr-div-style"}>
                                    <Select.Value placeholder="Select audio extension" />
                                    <Select.Indicator />
                                </Select.Trigger>
                                <Select.Popover>
                                    <ListBox items={presets.audio_extensions}>
                                        {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                    </ListBox>
                                </Select.Popover>
                            </Select>
                        </div>
                    </TabPanel>
                </Tabs>
            </SwiperCard>
        </main>
    );
}

export default SettingsPage;