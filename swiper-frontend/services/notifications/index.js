'use client'

import { toast } from '@heroui/react'
import { getSettingsValue } from '../../utils/options-handler'
import { getPermissionState } from '../permissions'

// toast() is in-app feedback, event() prefers an os notification and respects showNotifications

// is the native OS notification channel usable right now (env + granted permission)
function canUseNativeNotifications() {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return false
    return getPermissionState('notifications') === 'granted'
}

// In-app toast. `opts` is passed straight through to HeroUI's toast() (message -> title).
function showToast(message, opts) {
    if (typeof window === 'undefined' || !message) return
    try {
        toast(message, opts)
    } catch {
        // provider not mounted yet this early in boot
    }
}

function notifyEvent({ title, body, onClick } = {}) {
    if (typeof window === 'undefined' || !title) return
    // off means stay quiet on every channel
    if (getSettingsValue('showNotifications') === false) return

    if (canUseNativeNotifications()) {
        try {
            const n = new Notification(title, { body })
            if (onClick) n.onclick = () => onClick()
            return
        } catch {
            // fall through to the in-app fallback below
        }
    }

    // native channel unavailable, surface it in-app instead
    showToast(body ? `${title}: ${body}` : title)
}

export const notify = {
    toast: showToast,
    event: notifyEvent,
}

export default notify
