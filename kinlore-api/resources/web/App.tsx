import { useTranslation } from 'react-i18next';

/** The web timeline. A placeholder until the screens of phases 3 and 4 arrive. */
export const App = () => {
    const { t } = useTranslation();
    return (
        <main className="flex min-h-dvh items-center justify-center text-text-secondary" aria-busy="true">
            {t('app.loading')}
        </main>
    );
};
