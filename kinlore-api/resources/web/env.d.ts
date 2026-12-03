/// <reference types="vite/client" />

/** How the family time zone is chosen: the browser's zone now; a zone sent by the server or set by the admin later (D15). */
type KinloreTimeMode = 'browser' | 'server' | 'admin';

/** The page contract: timeline.blade.php sets it before the bundle loads. Read it only through lib/page.ts. */
interface KinlorePage {
    csrfToken: string;
    familyName: string;
    locale: 'en';
    time: { mode: KinloreTimeMode; zone: string | null };
    apiBase: string;
    logoutUrl: string;
    loginUrl: string;
}

interface Window {
    __KINLORE__?: KinlorePage;
}
