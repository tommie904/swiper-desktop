import { create } from "zustand";

const useModalStore = create((set)=>({
    content:  null,
    isOpen:false,
    toggleModal: (c) => set((state)=>({isOpen: !state.isOpen, content: c})),
}));

export default useModalStore