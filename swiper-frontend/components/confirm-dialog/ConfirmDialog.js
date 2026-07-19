'use client'

import { Button } from '@heroui/react'
import { useTranslations } from 'next-intl'
import useModalStore from '../../stores/modalStore'

// Message + buttons, drops into the shared SwiperModal
const ConfirmDialogContent = ({ message, cancelLabel, actions }) => {
    const closeModal = useModalStore((s) => s.closeModal)
    const tCommon = useTranslations('Common')
    return (
        <div className='flex flex-col gap-4'>
            <p className='text-sm opacity-75'>{message}</p>
            <div className='flex justify-end gap-2 flex-wrap'>
                <Button variant='light' onPress={closeModal}>{cancelLabel ?? tCommon('cancel')}</Button>
                {actions.map((action, i) => (
                    <Button key={i} variant='outline' className='swiper-style' onPress={() => { action.onAction(); closeModal(); }}>{action.label ?? tCommon('confirm')}</Button>
                ))}
            </div>
        </div>
    )
}

// Pop a yes/no (or multi-option) prompt from anywhere
export const confirmDialog = ({ title, message, cancelLabel, confirmLabel, onConfirm, actions }) => {
    const resolvedActions = actions ?? [{ label: confirmLabel, onAction: onConfirm }]
    useModalStore.getState().openModal(
        <ConfirmDialogContent message={message} cancelLabel={cancelLabel} actions={resolvedActions} />,
        title
    )
}
