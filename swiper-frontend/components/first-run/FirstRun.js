'use client'

import React, { useState } from "react"
import { Button, Separator } from "@heroui/react"
import { useTranslations } from "next-intl"
import { getSettingsValue, modifySettings } from "../../utils/options-handler"
import { getPermissionStates, requestPermission } from "../../services/permissions"
import { useHydrated } from "../../utils/use-hydrated"

// shown once on first launch, tracked by the firstRunCompleted setting. rows come from services/permissions/registry.js
const FirstRun = () => {
    const t = useTranslations('FirstRun')
    const hydrated = useHydrated()
    const [dismissed, setDismissed] = useState(false)
    // null until a permission is requested, then holds the fresh snapshot
    const [granted, setGranted] = useState(null)

    const firstRunDone = hydrated ? !!getSettingsValue('firstRunCompleted') : true
    const states = granted ?? (hydrated ? getPermissionStates() : [])

    if (firstRunDone || dismissed) return null

    const handleRequest = async (id) => {
        await requestPermission(id)
        setGranted(getPermissionStates())
    }

    const dismiss = () => {
        modifySettings('firstRunCompleted', true)
        setDismissed(true)
    }

    const buttonLabel = (state) => {
        if (state === 'granted') return t('granted')
        if (state === 'denied') return t('denied')
        return t('allow')
    }

    return (
        <div className="fixed top-0 left-0 z-[100] flex w-screen h-screen items-center justify-center select-none bg-black/90 backdrop-blur-md">
            <div className="swiper-card flex flex-col gap-6 max-w-md w-full mx-4">
                <div className="flex flex-col gap-1">
                    <p className="font-black text-2xl">{t('title')}</p>
                    <p className="text-sm opacity-55">{t('subtitle')}</p>
                </div>

                <Separator />

                <div className="flex flex-col gap-5">
                    {states.map(({ id, nameKey, descriptionKey, state }) => (
                        <div key={id} className="flex items-center gap-4">
                            <div className="flex flex-col flex-1 gap-0.5">
                                <p className="text-sm">{t(nameKey)}</p>
                                <p className="text-xs opacity-50">{t(descriptionKey)}</p>
                            </div>
                            <Button
                                variant="outline"
                                className="swiper-style shrink-0"
                                isDisabled={state === 'granted' || state === 'denied' || state === 'unsupported'}
                                onPress={() => handleRequest(id)}
                            >
                                {buttonLabel(state)}
                            </Button>
                        </div>
                    ))}
                </div>

                <Separator />

                <Button variant="outline" className="swiper-style w-full" onPress={dismiss}>
                    {t('continue')}
                </Button>
            </div>
        </div>
    )
}

export default React.memo(FirstRun, () => true)
