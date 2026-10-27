'use client'

import { Tabs, TabList, Tab, TabPanel, Switch, Select, ListBox, ListBoxItem, NumberField, Button, Description, InputGroup } from '@heroui/react';
import SwiperCard from '../../../components/swiper-card/SwiperCard';
import { confirmDialog } from '../../../components/confirm-dialog/ConfirmDialog';
import { getSettingsValue, modifySettings, clearHistory } from '../../../utils/options-handler';
import { getCompatibleVideoExtensions, getCompatibleAudioExtensions } from '../../../utils/codec-compat';
import { titleFormatPreview } from '../../../utils/title-format-preview';
import YtDlpUpdater from '../../../components/ytdlp-updater/YtDlpUpdater';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import useLocaleStore from '../../../stores/localeStore';

const SettingsPage = () => {
    const t = useTranslations();
    // Boolean states — initialised with defaults to match server render, then hydrated from localStorage
    const [useMetadata, setUseMetadata] = useState(true);
    const [isProcessingDisabled, setProcessingDisabled] = useState(false);
    const [fallbackOnFailure, setFallbackOnFailure] = useState(false);
    const [isVideoUnmuted, setVideoUnmuted] = useState(true);
    const [autoDownload, setAutoDownload] = useState(true);
    const [showNotifications, setShowNotifications] = useState(true);
    const [hideHistoryPane, setHideHistoryPane] = useState(false);
    const [creatorMode, setCreatorMode] = useState(false);
    const [skipSplashScreen, setSkipSplashScreen] = useState(false);

    // Desktop settings
    const [downloadDirectory, setDownloadDirectory] = useState('');

    // yt-dlp options
    const [downloadSubtitles, setDownloadSubtitles] = useState(false);
    const [subtitleLanguage, setSubtitleLanguage] = useState('en');
    const [embedChapters, setEmbedChapters] = useState(false);
    const [sponsorblockRemove, setSponsorblockRemove] = useState(false);
    const [rateLimit, setRateLimit] = useState('');
    const [extraArgs, setExtraArgs] = useState('');

    // Select states
    const [titleFormat, setTitleFormat] = useState('normal');
    const [language, setLanguage] = useState('en');

    // Codec/extension states for compatibility filtering
    const [videoCodec, setVideoCodec] = useState('libx264');
    const [audioCodec, setAudioCodec] = useState('aac');
    const [videoExt, setVideoExt] = useState('mp4');
    const [audioExt, setAudioExt] = useState('m4a');

    // one-time hydration of persisted settings from localStorage after mount
    useEffect(() => {
        /* eslint-disable react-hooks/set-state-in-effect -- loading client-only persisted state, not derivable during render */
        setUseMetadata(getSettingsValue('embedMetadata'));
        setProcessingDisabled(getSettingsValue('disablePostProcessing'));
        setFallbackOnFailure(getSettingsValue('fallbackOnProcessingFailure'));
        setCreatorMode(getSettingsValue('creatorMode'));
        setVideoUnmuted(getSettingsValue('videoUnmuted'));
        setAutoDownload(getSettingsValue('autoDownload'));
        setTitleFormat(getSettingsValue('titleFormat'));
        setLanguage(getSettingsValue('language'));
        setVideoCodec(getSettingsValue('preferredCodec'));
        setAudioCodec(getSettingsValue('audioCodec'));
        setVideoExt(getSettingsValue('videoExtension'));
        setAudioExt(getSettingsValue('audioExtension'));
        setShowNotifications(getSettingsValue('showNotifications'));
        setHideHistoryPane(getSettingsValue('hideHistoryPane'));
        setSkipSplashScreen(getSettingsValue('skipSplashScreen'));
        setDownloadDirectory(getSettingsValue('downloadDirectory'));
        setDownloadSubtitles(getSettingsValue('downloadSubtitles'));
        setSubtitleLanguage(getSettingsValue('subtitleLanguage'));
        setEmbedChapters(getSettingsValue('embedChapters'));
        setSponsorblockRemove(getSettingsValue('sponsorblockRemove'));
        setRateLimit(getSettingsValue('rateLimit'));
        setExtraArgs(getSettingsValue('extraArgs'));
        /* eslint-enable react-hooks/set-state-in-effect */
    }, []);

    // Open the native folder picker and save the pick
    const browseForDownloadDirectory = async () => {
        const picked = await window.electronAPI?.selectDownloadDirectory?.()
        if (picked) {
            setDownloadDirectory(picked)
            modifySettings('downloadDirectory', picked)
        }
    }

    // dropdown options. "auto" keeps yt-dlp's own output for that dimension unless another choice needs ffmpeg
    const presets = {
        resolutions: [
            { title: t('Settings.autoOption'), value: 'auto' },
            { title: '240p', value: 240 },
            { title: '360p', value: 360 },
            { title: '480p', value: 480 },
            { title: '720p', value: 720 },
            { title: '1080p', value: 1080 },
            { title: '1440p', value: 1440 },
            { title: '2160p', value: 2160 },
            { title: '4320p', value: 4320 },
        ],
        videoCodecs: [
            { title: t('Settings.autoOption'), value: 'auto' },
            { title: 'H.264', value: 'libx264' },
            { title: 'H.265 / HEVC', value: 'libx265' },
            { title: 'VP8', value: 'libvpx' },
            { title: 'VP9', value: 'libvpx-vp9' },
            { title: 'AV1', value: 'libaom-av1' },
        ],
        audioCodecs: [
            { title: t('Settings.autoOption'), value: 'auto' },
            { title: 'Opus', value: 'opus' },
            { title: 'FLAC', value: 'flac' },
            { title: 'AAC', value: 'aac' },
            { title: 'Vorbis', value: 'vorbis' },
            { title: 'MP3', value: 'mp3' },
            { title: 'ALAC', value: 'alac' },
            { title: 'PCM / WAV', value: 'pcm_s16le' },
        ],
        titleFormats: [
            { title: t('Settings.titleFormatNormal'), value: 'normal' },
            { title: t('Settings.titleFormatNerdy'), value: 'nerdy' },
            { title: t('Settings.titleFormatPretty'), value: 'pretty' },
            { title: t('Settings.titleFormatShortened'), value: 'shortened' },
        ],
        languages: [
            { title: t('Settings.languageEnglish'), value: 'en' }, // add more as locales ship
        ],
        videoExtensions: [
            { title: t('Settings.autoOption'), value: 'auto' },
            { title: 'MP4', value: 'mp4' },
            { title: 'WEBM', value: 'webm' },
            { title: 'MKV', value: 'mkv' },
            { title: 'MOV', value: 'mov' },
            { title: 'MPEG', value: 'mpeg' },
        ],
        audioExtensions: [
            { title: t('Settings.autoOption'), value: 'auto' },
            { title: 'MP3', value: 'mp3' },
            { title: 'M4A', value: 'm4a' },
            { title: 'AAC', value: 'aac' },
            { title: 'OPUS', value: 'opus' },
            { title: 'WEBM', value: 'webm' },
            { title: 'WAV', value: 'wav' },
            { title: 'OGG', value: 'ogg' },
            { title: 'FLAC', value: 'flac' },
        ],
    }

    // filter extensions to what the codec supports. "auto" always stays available
    const compatibleVideoExts = presets.videoExtensions.filter(
        (ext) => ext.value === 'auto' || getCompatibleVideoExtensions(videoCodec).includes(ext.value)
    )
    const compatibleAudioExts = presets.audioExtensions.filter(
        (ext) => ext.value === 'auto' || getCompatibleAudioExtensions(audioCodec).includes(ext.value)
    )

    // When the video codec changes, auto-correct the extension if it's no longer compatible
    const handleVideoCodecChange = (key) => {
        const codec = String(key)
        setVideoCodec(codec)
        modifySettings('preferredCodec', codec)
        const compatible = getCompatibleVideoExtensions(codec)
        if (videoExt !== 'auto' && !compatible.includes(videoExt)) {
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
        if (audioExt !== 'auto' && !compatible.includes(audioExt)) {
            const newExt = compatible[0] || 'm4a'
            setAudioExt(newExt)
            modifySettings('audioExtension', newExt)
        }
    }

    return (
        <div className="page-body justify-center self-center flex flex-col gap-4 h-screen">
            <SwiperCard className={'w-full'} title={t('Navbar.settings')} subtext={t('Settings.metaDescription')}>
                <title>{t('Navbar.settings')}</title>
                <meta
                    name="description"
                    content={t('Settings.metaDescription')} />
                <Tabs variant='primary'>
                    <TabList className='swiper-style'>
                        <Tab id="general">{t('Settings.tabGeneral')}</Tab>
                        <Tab id="downloads">{t('Settings.tabDownloads')}</Tab>
                        <Tab id="format" isDisabled={isProcessingDisabled}>{t('Settings.tabFormat')}</Tab>
                        <Tab id="advanced">{t('Settings.tabAdvanced')}</Tab>
                    </TabList>
                    <TabPanel id="general">
                        <div className='flex gap-4 flex-col'>
                            <div className='flex gap-5 flex-col'>
                                <p className='text-sm opacity-75'>{t('Settings.interfaceOptions')}</p>

                                <Switch isSelected={hideHistoryPane} onChange={(v) => { setHideHistoryPane(v); modifySettings('hideHistoryPane', v); }}>
                                    <Switch.Content>
                                        <Switch.Control><Switch.Thumb /></Switch.Control>
                                        {t('Settings.hideHistoryPane')}
                                    </Switch.Content>
                                </Switch>

                                <Switch isSelected={skipSplashScreen} onChange={(v) => { setSkipSplashScreen(v); modifySettings('skipSplashScreen', v); }}>
                                    <Switch.Content>
                                        <Switch.Control><Switch.Thumb /></Switch.Control>
                                        {t('Settings.skipSplashScreen')}
                                    </Switch.Content>
                                </Switch>

                                <div className='flex flex-col gap-2'>
                                    <p className='text-sm opacity-75'>{t('Settings.fileNameFormat')}</p>
                                    <Select
                                        fullWidth
                                        selectionMode='single'
                                        selectedKey={titleFormat}
                                        onSelectionChange={(key) => { const v = String(key); setTitleFormat(v); modifySettings('titleFormat', v) }}
                                    >
                                        <Select.Trigger className={"swiper-style"}>
                                            <Select.Value placeholder={t('Settings.selectTitleFormat')} />
                                            <Select.Indicator />
                                        </Select.Trigger>
                                        <Select.Popover >
                                            <ListBox items={presets.titleFormats}>
                                                {(item) => {
                                                    const preview = titleFormatPreview(item.value, videoExt)
                                                    return (
                                                        <ListBoxItem id={item.value} textValue={`${item.title} (${preview})`}>
                                                            {item.title} <span className='opacity-60'>({preview})</span>
                                                        </ListBoxItem>
                                                    )
                                                }}
                                            </ListBox>
                                        </Select.Popover>
                                    </Select>
                                </div>

                                <div className='flex flex-col gap-2'>
                                    <p className='text-sm opacity-75'>{t('Settings.maxHistoryLength')}</p>
                                    <NumberField defaultValue={getSettingsValue('maxHistoryLength')} minValue={1} maxValue={100} onChange={(v) => { modifySettings('maxHistoryLength', Number(v)) }}>
                                        <NumberField.Group className={'swiper-style'}>
                                            <NumberField.DecrementButton />
                                            <NumberField.Input />
                                            <NumberField.IncrementButton />
                                        </NumberField.Group>
                                    </NumberField>
                                </div>

                                <div className='flex flex-col gap-2'>
                                    <p className='text-sm opacity-75'>{t('Settings.language')}</p>
                                    <Select
                                        fullWidth
                                        selectionMode='single'
                                        selectedKey={language}
                                        onSelectionChange={(key) => {
                                            const v = String(key)
                                            setLanguage(v)
                                            modifySettings('language', v)
                                            useLocaleStore.getState().setLocale(v)
                                        }}
                                    >
                                        <Select.Trigger className={"swiper-style"}>
                                            <Select.Value placeholder={t('Settings.selectLanguage')} />
                                            <Select.Indicator />
                                        </Select.Trigger>
                                        <Select.Popover>
                                            <ListBox items={presets.languages}>
                                                {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                            </ListBox>
                                        </Select.Popover>
                                    </Select>
                                </div>

                                <div className='flex justify-end'>
                                    <Button variant='outline' className='swiper-style flex-row' onPress={() => confirmDialog({
                                        title: t('Settings.clearHistoryTitle'),
                                        message: t('Settings.clearHistoryMessage'),
                                        actions: [
                                            { label: t('Settings.clearHistoryOnly'), onAction: () => clearHistory(false) },
                                            { label: t('Settings.clearHistoryAndFiles'), onAction: () => clearHistory(true) },
                                        ],
                                    })}>{t('Settings.clearHistoryButton')}</Button>
                                </div>
                            </div>
                        </div>
                    </TabPanel>
                    <TabPanel id="downloads">
                        <div className='flex gap-4 flex-col'>
                            <p className='text-sm opacity-75'>{t('Settings.downloadDirectory')}</p>
                            <div className='flex gap-2 items-center'>
                                <p className='flex-1 text-sm opacity-75 truncate'>{downloadDirectory || t('Settings.defaultDownloadDirectory')}</p>
                                <Button variant='outline' className='swiper-style' onPress={browseForDownloadDirectory}>{t('Common.browse')}</Button>
                                {downloadDirectory &&
                                    <Button variant='light' onPress={() => { setDownloadDirectory(''); modifySettings('downloadDirectory', '') }}>{t('Common.reset')}</Button>
                                }
                            </div>
                            <Description>{t('Settings.whereDownloadsSaved')}</Description>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.autoDeleteDays')}</p>
                                <NumberField defaultValue={getSettingsValue('autoDeleteDays') ?? 0} minValue={0} maxValue={3650} onChange={(v) => { modifySettings('autoDeleteDays', Number(v) || 0) }}>
                                    <NumberField.Group className={'swiper-style'}>
                                        <NumberField.DecrementButton />
                                        <NumberField.Input />
                                        <NumberField.IncrementButton />
                                    </NumberField.Group>
                                </NumberField>
                                <Description>{t('Settings.autoDeleteDaysHelp')}</Description>
                            </div>

                            <p className='text-sm opacity-75 mt-2'>{t('Settings.downloadBehavior')}</p>

                            <Switch isSelected={autoDownload} onChange={(v) => { setAutoDownload(v); modifySettings('autoDownload', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.autoDownload')}
                                </Switch.Content>
                            </Switch>

                            <Switch isSelected={showNotifications} onChange={(v) => { setShowNotifications(v); modifySettings('showNotifications', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.showNotificationOnFinish')}
                                </Switch.Content>
                            </Switch>

                            <p className='text-sm opacity-75 mt-2'>{t('Settings.mediaOptions')}</p>

                            <Switch isSelected={downloadSubtitles} onChange={(v) => { setDownloadSubtitles(v); modifySettings('downloadSubtitles', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.downloadSubtitles')}
                                </Switch.Content>
                            </Switch>
                            {downloadSubtitles &&
                                <InputGroup fullWidth>
                                    <InputGroup.Input
                                        className='swiper-style'
                                        aria-label={t('Settings.subtitleLanguageAria')}
                                        value={subtitleLanguage}
                                        onChange={(e) => { setSubtitleLanguage(e.target.value); modifySettings('subtitleLanguage', e.target.value) }}
                                    />
                                </InputGroup>
                            }

                            <Switch isSelected={useMetadata} onChange={(v) => { setUseMetadata(v); modifySettings('embedMetadata', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.embedMetadata')}
                                </Switch.Content>
                            </Switch>

                            <Switch isSelected={embedChapters} onChange={(v) => { setEmbedChapters(v); modifySettings('embedChapters', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.embedChapters')}
                                </Switch.Content>
                            </Switch>

                            <Switch isSelected={sponsorblockRemove} onChange={(v) => { setSponsorblockRemove(v); modifySettings('sponsorblockRemove', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.removeSponsorSegments')}
                                </Switch.Content>
                            </Switch>
                        </div>
                    </TabPanel>
                    <TabPanel id="format">
                        <div className='flex gap-4 flex-col'>
                            <p className='text-sm opacity-75'>{t('Common.video')}</p>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.preferredVideoResolution')}</p>
                                <Select
                                    fullWidth
                                    isDisabled={isProcessingDisabled}
                                    defaultSelectedKey={String(getSettingsValue('height'))}
                                    onSelectionChange={(key) => { modifySettings('height', key === 'auto' ? key : Number(key)) }}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder={t('Settings.selectVideoResolution')} />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox items={presets.resolutions}>
                                            {(item) => <ListBoxItem id={String(item.value)}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            </div>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.preferredVideoCodec')}</p>
                                <Select
                                    fullWidth
                                    isDisabled={isProcessingDisabled}
                                    defaultSelectedKey={getSettingsValue('preferredCodec')}
                                    onSelectionChange={handleVideoCodecChange}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder={t('Settings.selectVideoCodec')} />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox items={presets.videoCodecs}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            </div>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.videoFileExtension')}</p>
                                <Select
                                    fullWidth
                                    isDisabled={isProcessingDisabled}
                                    selectedKey={videoExt}
                                    onSelectionChange={(key) => { const ext = String(key); setVideoExt(ext); modifySettings('videoExtension', ext) }}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder={t('Settings.selectVideoExtension')} />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox items={compatibleVideoExts}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            </div>

                            <p className='text-sm opacity-75 mt-2'>{t('Common.audio')}</p>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.preferredAudioCodec')}</p>
                                <Select
                                    fullWidth
                                    isDisabled={isProcessingDisabled}
                                    defaultSelectedKey={getSettingsValue('audioCodec')}
                                    onSelectionChange={handleAudioCodecChange}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder={t('Settings.selectAudioCodec')} />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox items={presets.audioCodecs}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            </div>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.audioFileExtension')}</p>
                                <Select
                                    fullWidth
                                    isDisabled={isProcessingDisabled}
                                    selectedKey={audioExt}
                                    onSelectionChange={(key) => { const ext = String(key); setAudioExt(ext); modifySettings('audioExtension', ext) }}
                                >
                                    <Select.Trigger className={"swiper-style"}>
                                        <Select.Value placeholder={t('Settings.selectAudioExtension')} />
                                        <Select.Indicator />
                                    </Select.Trigger>
                                    <Select.Popover>
                                        <ListBox items={compatibleAudioExts}>
                                            {(item) => <ListBoxItem id={item.value}>{item.title}</ListBoxItem>}
                                        </ListBox>
                                    </Select.Popover>
                                </Select>
                            </div>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.audioChannel')}</p>
                                <Switch isSelected={isVideoUnmuted} isDisabled={isProcessingDisabled} onChange={(v) => { setVideoUnmuted(v); modifySettings('videoUnmuted', v); }}>
                                    <Switch.Content>
                                        <Switch.Control><Switch.Thumb /></Switch.Control>
                                        {t('Settings.downloadVideoWithAudio')}
                                    </Switch.Content>
                                </Switch>
                            </div>
                        </div>
                    </TabPanel>
                    <TabPanel id="advanced">
                        <div className='flex gap-4 flex-col'>
                            <p className='text-sm opacity-75'>{t('Settings.processingOptions')}</p>

                            <Switch isSelected={isProcessingDisabled} onChange={(v) => { setProcessingDisabled(v); modifySettings('disablePostProcessing', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.disablePostProcessing')}
                                </Switch.Content>
                            </Switch>

                            <Switch isDisabled={isProcessingDisabled} isSelected={fallbackOnFailure} onChange={(v) => { setFallbackOnFailure(v); modifySettings('fallbackOnProcessingFailure', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.fallbackOnFailure')}
                                </Switch.Content>
                                <Description>{t('Settings.fallbackOnFailureHelp')}</Description>
                            </Switch>

                            <Switch isDisabled={isProcessingDisabled} isSelected={creatorMode} onChange={(v) => { setCreatorMode(v); modifySettings('creatorMode', v); }}>
                                <Switch.Content>
                                    <Switch.Control><Switch.Thumb /></Switch.Control>
                                    {t('Settings.creatorMode')}
                                </Switch.Content>
                                <Description>{t('Settings.creatorModeHelp')}</Description>
                            </Switch>

                            <p className='text-sm opacity-75 mt-2'>{t('Settings.ytDlpOptions')}</p>

                            <YtDlpUpdater />

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.rateLimit')}</p>
                                <InputGroup fullWidth>
                                    <InputGroup.Input
                                        className='swiper-style'
                                        aria-label={t('Settings.rateLimitAria')}
                                        placeholder={t('Settings.rateLimitPlaceholder')}
                                        value={rateLimit}
                                        onChange={(e) => { setRateLimit(e.target.value); modifySettings('rateLimit', e.target.value) }}
                                    />
                                </InputGroup>
                            </div>

                            <div className='flex flex-col gap-2'>
                                <p className='text-sm opacity-75'>{t('Settings.extraArgs')}</p>
                                <InputGroup fullWidth>
                                    <InputGroup.Input
                                        className='swiper-style'
                                        aria-label={t('Settings.extraArgsAria')}
                                        placeholder={t('Settings.extraArgsPlaceholder')}
                                        value={extraArgs}
                                        onChange={(e) => { setExtraArgs(e.target.value); modifySettings('extraArgs', e.target.value) }}
                                    />
                                </InputGroup>
                                <Description>{t('Settings.extraArgsDescription')}</Description>
                            </div>
                        </div>
                    </TabPanel>
                </Tabs>
            </SwiperCard>
        </div>
    );
}

export default SettingsPage;