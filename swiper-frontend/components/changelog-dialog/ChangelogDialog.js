'use client'

import { useTranslations } from 'next-intl'
import useModalStore from '../../stores/modalStore'

// Placeholder body, drops into the shared SwiperModal
const ChangelogContent = () => {
    const t = useTranslations('Layout')
    return (
        <p className='text-sm opacity-75'>{t('changelogModalBody')}</p>
    )
}

// Pop the changelog from anywhere, e.g. an "updated" prompt on launch later
export const showChangelog = (title) => {
    useModalStore.getState().openModal(<ChangelogContent />, title)
}
