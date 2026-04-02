'use client'
import { useEffect } from 'react'
import { verifyExistance } from './options-handler'

export default function ClientInit() {
    useEffect(() => {
        try {
            verifyExistance()
        } catch (ex) {
            console.warn(ex)
        }
    }, []);
    return null;
}
