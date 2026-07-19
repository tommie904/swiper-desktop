"use client"

import { Modal } from "@heroui/react"
import { useTranslations } from "next-intl"
import useModalStore from "../../stores/modalStore"

const SwiperModal = () => {
    const { isOpen, closeModal, content, title } = useModalStore()
    const tCommon = useTranslations('Common')
    return (
        <Modal isOpen={isOpen} onOpenChange={(open) => { if (!open) closeModal() }}>
            <Modal.Backdrop variant="blur">
                <Modal.Container size="xl">
                    <Modal.Dialog className="swiper-style">
                        <Modal.CloseTrigger className="bg-transparent" />
                        <Modal.Header>
                            <Modal.Heading>
                                {title ?? tCommon('appName')}
                            </Modal.Heading>
                        </Modal.Header>
                        <Modal.Body>
                            {content}
                        </Modal.Body>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    )
}

export default SwiperModal