import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Kid } from '../api';
import { avatarTextColor } from '../lib/color';
import { kidAgeLabel } from '../lib/date';
import {
    clearSelection,
    isKidChosen,
    selectAll,
    setMultiSelect,
    switchKid,
    toggleKid,
    type KidSelection,
} from '../lib/kidSelection';
import { page } from '../lib/page';
import { Button } from './Button';
import { KidAvatar } from './KidAvatar';

type Props = {
    open: boolean;
    kids: Kid[];
    selection: KidSelection;
    onChange: (selection: KidSelection) => void;
    onClose: () => void;
};

/**
 * The child picker: a modal dialog with single mode (radio) and "Select several" mode (checkboxes).
 * Port of kinlore-mobile KidSwitcherModal.tsx and KidRow.tsx. Changes apply at once, as in the app.
 * The browser keeps the focus inside the open dialog; Esc and a click on the backdrop close it.
 */
export const KidPicker = ({ open, kids, selection, onChange, onClose }: Props) => {
    const { t } = useTranslation();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const multi = selection.multiSelect;
    const familyName = page().familyName;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    const pick = (kid: Kid) => {
        if (multi) {
            onChange(toggleKid(selection, kid.id));
            return;
        }
        onChange(switchKid(selection, kid.id));
        onClose();
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="kid-picker-title"
            onClose={onClose}
            // A click on the backdrop lands on the dialog element itself.
            onClick={(event) => event.target === event.currentTarget && onClose()}
            className="m-auto max-h-[80dvh] overflow-y-auto w-[min(28rem,calc(100%-2rem))] rounded-sheet bg-surface p-0 text-text-primary shadow-lg backdrop:bg-overlay-scrim"
        >
            <div className="flex flex-col gap-1 px-6 pt-6 pb-4">
                <div className="mb-2 flex flex-col gap-1">
                    <h2 id="kid-picker-title" className="text-title3">
                        {multi ? t('kidPicker.titleMultiple') : t('kidPicker.titleSingle')}
                    </h2>
                    {multi && <p className="text-subhead text-text-secondary">{t('kidPicker.multipleHint')}</p>}
                    {familyName && <p className="truncate text-subhead text-text-secondary">{familyName}</p>}
                </div>

                <div role={multi ? 'group' : 'radiogroup'} aria-labelledby="kid-picker-title" className="flex flex-col gap-1">
                    {kids.map((kid) => {
                        const chosen = isKidChosen(selection, kid.id);
                        const age = kidAgeLabel(kid);
                        return (
                            <button
                                key={kid.id}
                                type="button"
                                role={multi ? 'checkbox' : 'radio'}
                                aria-checked={chosen}
                                aria-label={t('kidPicker.kidLabel', { name: kid.name, age })}
                                onClick={() => pick(kid)}
                                className="flex min-h-16 items-center gap-4 rounded-md px-4 py-2 text-left active:bg-surface-pressed"
                                // The kid colour at 10 % marks the chosen row.
                                style={chosen ? { backgroundColor: `color-mix(in srgb, ${kid.avatar_color} 10%, transparent)` } : undefined}
                            >
                                <KidAvatar name={kid.name} color={kid.avatar_color} size={44} textClass="text-headline" />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-body-medium">{kid.name}</span>
                                    <span className="block truncate text-subhead text-text-secondary">{age}</span>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={`flex size-6 shrink-0 items-center justify-center border-2 border-border ${multi ? 'rounded-[6px]' : 'rounded-full'}`}
                                    style={chosen ? { backgroundColor: kid.avatar_color, borderColor: kid.avatar_color } : undefined}
                                >
                                    {chosen && <Check size={16} strokeWidth={3} color={avatarTextColor(kid.avatar_color)} />}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="mt-4 flex flex-col gap-2">
                    {multi && (
                        <div className="flex gap-2">
                            <Button variant="secondary" className="flex-1" onClick={() => onChange(selectAll(selection, kids))}>
                                {t('kidPicker.selectAll')}
                            </Button>
                            <Button variant="secondary" className="flex-1" onClick={() => onChange(clearSelection(selection, kids))}>
                                {t('kidPicker.clear')}
                            </Button>
                        </div>
                    )}
                    {kids.length > 1 && (
                        <Button variant="ghost" onClick={() => onChange(setMultiSelect(selection, !multi))}>
                            {multi ? t('kidPicker.selectOne') : t('kidPicker.selectSeveral')}
                        </Button>
                    )}
                    {multi && <Button onClick={onClose}>{t('kidPicker.done', { count: selection.selectedKidIds.length })}</Button>}
                </div>
            </div>
        </dialog>
    );
};
