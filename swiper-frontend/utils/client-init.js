'use client'
import { useEffect } from 'react'
import { verifyExistence, getSettingsValue } from './options-handler'
import useLocaleStore from '../stores/localeStore'

export default function ClientInit() {
    useEffect(() => {
        try {
            verifyExistence()
            useLocaleStore.getState().setLocale(getSettingsValue('language') ?? 'en')
        } catch (ex) {
            console.warn(ex)
        }
    }, []);
    return null;
}
