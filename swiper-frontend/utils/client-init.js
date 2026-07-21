'use client'
import { useEffect } from 'react'
import { verifyExistance, getSettingsValue } from './options-handler'
import useLocaleStore from '../stores/localeStore'

export default function ClientInit() {
    useEffect(() => {
        try {
            verifyExistance()
            useLocaleStore.getState().setLocale(getSettingsValue('language') ?? 'en')
        } catch (ex) {
            console.warn(ex)
        }
    }, []);
    return null;
}
