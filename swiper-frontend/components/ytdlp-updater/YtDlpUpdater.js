'use client'

import { Button, Description } from '@heroui/react';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { STATIC_SWIPER_ENDPOINTS } from '../../src/app/api-endpoints';

// sites break old yt-dlp versions quickly, so let users pull the latest without waiting for an app release
const YtDlpUpdater = () => {
    const t = useTranslations('Settings')
    const [version, setVersion] = useState(null)
    const [state, setState] = useState('idle') // idle | checking | updated | current | error
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()
        fetch(STATIC_SWIPER_ENDPOINTS.toolVersions, { signal: controller.signal })
            .then((res) => res.json())
            .then((data) => setVersion(data?.message?.ytdlp ?? null))
            .catch((ex) => {
                if (ex?.name !== 'AbortError') setVersion(null)
            })
        return () => controller.abort()
    }, [])

    const update = async () => {
        setState('checking')
        try {
            const res = await fetch(STATIC_SWIPER_ENDPOINTS.updateYtDlp, { method: 'POST' })
            const data = await res.json()
            if (!res.ok) throw new Error(data?.message)
            setVersion(data.message.version)
            setState(data.message.updated ? 'updated' : 'current')
        } catch (ex) {
            setError(ex?.message || '')
            setState('error')
        }
    }

    return (
        <div className='flex flex-col gap-2 mt-2'>
            <div className='flex gap-4 items-center justify-between'>
                <p className='text-sm opacity-75'>{t('ytDlpVersion', { version: version ?? t('ytDlpVersionUnknown') })}</p>
                <Button variant='outline' className='swiper-style shrink-0' isDisabled={state === 'checking'} onPress={update}>
                    {state === 'checking' ? t('ytDlpChecking') : t('ytDlpCheckForUpdate')}
                </Button>
            </div>
            {/* only shown once a check has finished */}
            {state !== 'idle' && state !== 'checking' &&
                <Description>
                    {state === 'updated' && t('ytDlpUpdated', { version })}
                    {state === 'current' && t('ytDlpUpToDate')}
                    {state === 'error' && t('ytDlpUpdateFailed', { error })}
                </Description>
            }
        </div>
    )
}

export default YtDlpUpdater
