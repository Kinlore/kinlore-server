/**
 * Translations (D16): every visible text comes from locales/<lng>.json, through i18next.
 * Use useTranslation() in components and `i18n.t` in plain modules. Keys are typed (see i18next.d.ts).
 * Dates and numbers follow the same language: Luxon's default locale is kept in step with i18next.
 */
import i18next from 'i18next';
import { Settings } from 'luxon';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import { page } from './lib/page';

export const defaultNS = 'translation';
export const resources = { en: { translation: en } } as const;

/** The shared i18next instance, ready on import (the resources are bundled, so init is synchronous). */
export const i18n = i18next.createInstance();

i18n.on('languageChanged', (lng) => {
    Settings.defaultLocale = lng;
});

void i18n.use(initReactI18next).init({
    lng: page().locale,
    fallbackLng: 'en',
    defaultNS,
    resources,
    initAsync: false,
    // React escapes text itself.
    interpolation: { escapeValue: false },
});
