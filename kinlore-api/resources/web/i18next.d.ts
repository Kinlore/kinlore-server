import 'i18next';
import type { defaultNS, resources } from './i18n';

// Typed keys: t('unknown.key') fails the type check.
declare module 'i18next' {
    interface CustomTypeOptions {
        defaultNS: typeof defaultNS;
        resources: (typeof resources)['en'];
    }
}
