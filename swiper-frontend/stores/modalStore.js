import { create } from "zustand";

const useModalStore = create((set)=>({
    content:  null,
    title: null,
    isOpen:false,
    openModal: (c, title = null) => set({ isOpen: true, content: c, title }),
    closeModal: () => set({ isOpen: false }),
}));

export default useModalStore