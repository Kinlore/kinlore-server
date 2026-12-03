import { ChevronDown, LogOut, RefreshCw } from 'lucide-react';
import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Kid } from '../api';
import { kidAgeLabel } from '../lib/date';
import { page } from '../lib/page';
import { KidAvatar } from './KidAvatar';

const MAX_AVATARS = 3;

type Props = {
    /** The children shown on the timeline, in selection order. Empty: no child row. */
    kids: Kid[];
    onOpenPicker: () => void;
    onRefresh: () => void;
    refreshing: boolean;
};

const iconButton =
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-pill px-3 text-callout text-text-secondary hover:bg-surface-subtle active:bg-surface-pressed';

/** The top of the timeline: family name, the shown children (opens the picker), Refresh and Sign out. Port of AppHeader.tsx. */
export const Header = forwardRef<HTMLButtonElement, Props>(({ kids, onOpenPicker, onRefresh, refreshing }, pickerButtonRef) => {
    const { t } = useTranslation();
    const { familyName, logoutUrl, csrfToken } = page();
    const names = kids.map((kid) => kid.name);
    const title = names.length === 1 ? names[0]! : names.length === 2 ? t('header.titleTwo', { first: names[0], second: names[1] }) : t('header.titleMany', { count: names.length });
    const subtitle = kids.map((kid) => kidAgeLabel(kid)).join(t('common.listSeparator'));

    return (
        <header className="flex items-center gap-4 border-b border-border bg-background px-4 pt-2 pb-2">
            <div className="min-w-0 flex-1">
                {familyName && <p className="truncate pt-1 text-caption text-text-secondary">{familyName}</p>}
                {kids.length > 0 && (
                    <button
                        ref={pickerButtonRef}
                        type="button"
                        onClick={onOpenPicker}
                        aria-label={t('header.switchChild', { title, subtitle })}
                        aria-haspopup="dialog"
                        aria-description={t('header.switchChildHint')}
                        className="group my-2 flex min-h-12 max-w-full items-center rounded-md text-left"
                    >
                        <span className="mr-2 flex items-center group-active:opacity-70">
                            {kids.slice(0, MAX_AVATARS).map((kid, index) => (
                                <KidAvatar
                                    key={kid.id}
                                    name={kid.name}
                                    color={kid.avatar_color}
                                    size={44}
                                    textClass="text-headline"
                                    ring="header"
                                    className={`relative ${index > 0 ? '-ml-3.5' : ''}`}
                                    style={{ zIndex: MAX_AVATARS - index }}
                                />
                            ))}
                        </span>
                        <span className="min-w-0 shrink group-active:opacity-70">
                            <span className="flex items-center gap-1">
                                <span className="truncate text-title2">{title}</span>
                                <ChevronDown size={18} className="shrink-0 text-text-secondary" />
                            </span>
                            <span className="block truncate text-subhead text-text-secondary">{subtitle}</span>
                        </span>
                    </button>
                )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={onRefresh} disabled={refreshing} aria-label={t('timeline.refresh')} title={t('timeline.refresh')} className={iconButton}>
                    <RefreshCw size={20} className={refreshing ? 'motion-safe:animate-spin' : ''} />
                </button>
                <form method="post" action={logoutUrl}>
                    <input type="hidden" name="_token" value={csrfToken} />
                    <button type="submit" className={iconButton}>
                        <LogOut size={20} />
                        <span className="max-sm:sr-only">{t('header.signOut')}</span>
                    </button>
                </form>
            </div>
        </header>
    );
});
Header.displayName = 'Header';
