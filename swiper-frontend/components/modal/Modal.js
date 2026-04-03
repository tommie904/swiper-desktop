"use client"

import { Modal } from "@heroui/react"
import useModalStore from "../../stores/modalStore"

const SwiperModal = () => {
    const { isOpen, toggleModal, content } = useModalStore()
    return (
        <Modal isOpen={isOpen} onOpenChange={toggleModal}>
            <Modal.Backdrop variant="blur">
                <Modal.Container size="xl">
                    <Modal.Dialog className="swiper-style">
                        <Modal.CloseTrigger className="bg-transparent" />
                        <Modal.Header>
                            <Modal.Heading>
                                Swiper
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