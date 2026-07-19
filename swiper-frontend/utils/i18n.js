import en from '../messages/en.json'

// Add a new locale: drop messages/xx.json in, add one line below, add one entry to the settings dropdown
export const messagesByLocale = { en }
export const DEFAULT_LOCALE = 'en'

export function getMessagesForLocale(locale) {
    return messagesByLocale[locale] ?? messagesByLocale[DEFAULT_LOCALE]
}
