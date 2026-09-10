'use client'

// One descriptor per permission. state: 'granted' | 'denied' | 'prompt' | 'unsupported'

export const permissionRegistry = [
    {
        id: 'notifications',
        // keys are under the `FirstRun` i18n namespace
        nameKey: 'permissions.notificationsName',
        descriptionKey: 'permissions.notificationsDescription',
        required: false,
        check() {
            if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported'
            const p = Notification.permission
            return p === 'default' ? 'prompt' : p
        },
        async request() {
            if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported'
            try {
                const p = await Notification.requestPermission()
                return p === 'default' ? 'prompt' : p
            } catch {
                return 'denied'
            }
        },
    },
]
