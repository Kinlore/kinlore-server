/** The values the server puts in the page (window.__KINLORE__). The only module that reads it. */
export type PageConfig = KinlorePage;
export type TimeMode = KinloreTimeMode;

// Used when the page has no contract: in tests, and so a broken page shell still gets the right URLs.
const DEFAULTS: PageConfig = {
    csrfToken: '',
    familyName: '',
    locale: 'en',
    time: { mode: 'browser', zone: null },
    apiBase: '/web/api/v1',
    logoutUrl: '/logout',
    loginUrl: '/login',
};

/** The page contract set by the server, or the defaults when there is none. */
export const page = (): PageConfig => (typeof window !== 'undefined' && window.__KINLORE__) || DEFAULTS;
