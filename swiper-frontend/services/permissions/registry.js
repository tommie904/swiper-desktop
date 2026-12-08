'use client'

// One descriptor per permission. state: 'granted' | 'denied' | 'prompt' | 'unsupported'

export const permissionRegistry = [
    {
        id: 'notifications',
        check() {
            if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported'
            const p = Notification.permission
            return p === 'default' ? 'prompt' : p
        },
    },
]
