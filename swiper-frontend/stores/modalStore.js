import { create } from "zustand";

const useModalStore = create((set)=>({
    content:  null,
    title: null,
    isOpen:false,
    toggleModal: (c) => set((state)=>({isOpen: !state.isOpen, content: c, title: null})),
    // explicit open/close, unlike toggleModal these won't accidentally close an already-open modal
    openModal: (c, title = null) => set({ isOpen: true, content: c, title }),
    closeModal: () => set({ isOpen: false }),
}));

export default useModalStore