"use client"

import {
    ToastProvider,
    Toast,
    ToastIndicator,
    ToastContent,
    ToastTitle,
    ToastDescription,
    ToastActionButton,
    ToastCloseButton,
    Spinner,
} from "@heroui/react"

// same 'swiper-style' look as everything else in the app
const SwiperToastProvider = () => (
    <ToastProvider placement="bottom">
        {(renderProps) => {
            const { indicator, title, description, variant, actionProps, isLoading } = renderProps.toast.content ?? {}
            return (
                <Toast toast={renderProps.toast} variant={variant} className="swiper-style">
                    {indicator === null ? null : isLoading ? (
                        <ToastIndicator variant={variant}><Spinner color="current" size="sm" /></ToastIndicator>
                    ) : (
                        <ToastIndicator variant={variant}>{indicator}</ToastIndicator>
                    )}
                    <ToastContent>
                        {!!title && <ToastTitle>{title}</ToastTitle>}
                        {!!description && <ToastDescription>{description}</ToastDescription>}
                    </ToastContent>
                    {actionProps?.children ? <ToastActionButton {...actionProps} /> : null}
                    <ToastCloseButton />
                </Toast>
            )
        }}
    </ToastProvider>
)

export default SwiperToastProvider
