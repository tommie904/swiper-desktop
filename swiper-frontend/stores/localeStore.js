import { create } from "zustand";

// Locale for next-intl, lives outside localStorage so switching it updates the UI everywhere instantly
const useLocaleStore = create((set) => ({
    locale: 'en',
    setLocale: (locale) => set({ locale }),
}));

export default useLocaleStore
