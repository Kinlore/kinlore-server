/**
 * Child selection rules, ported from kinlore-mobile ActiveKidContext.tsx and KidSwitcherModal.tsx.
 * Pure functions on a small state of kid ids, plus the saved active kid (localStorage).
 * Only the active kid is saved; the multiple selection is not, as in the app.
 */

export type KidSelection = {
    /** The kid of single mode; the one "Clear" goes back to. */
    activeKidId: string;
    /** The kids the timeline shows, in the order they were picked. Never empty. */
    selectedKidIds: string[];
    /** true in "Select several" mode (checkboxes), false in single mode (radio). */
    multiSelect: boolean;
};

type HasId = { id: string };

/** The localStorage key of the saved active kid. */
export const ACTIVE_KID_STORAGE_KEY = 'kinlore.web.activeKid';

/** The first selection: the saved kid when it still exists, else the first kid; null when there are no kids. */
export const initialSelection = (kids: HasId[], savedKidId: string | null): KidSelection | null => {
    const kid = kids.find((k) => k.id === savedKidId) ?? kids[0];
    return kid ? { activeKidId: kid.id, selectedKidIds: [kid.id], multiSelect: false } : null;
};

/** Single mode: this kid becomes the active and only selected kid. Save it with saveActiveKidId. */
export const switchKid = (_state: KidSelection, kidId: string): KidSelection => ({
    activeKidId: kidId,
    selectedKidIds: [kidId],
    multiSelect: false,
});

/** Multiple mode: adds or removes a kid. The last selected kid cannot be removed. */
export const toggleKid = (state: KidSelection, kidId: string): KidSelection => {
    if (!state.selectedKidIds.includes(kidId)) return { ...state, selectedKidIds: [...state.selectedKidIds, kidId] };
    if (state.selectedKidIds.length <= 1) return state;
    return { ...state, selectedKidIds: state.selectedKidIds.filter((id) => id !== kidId) };
};

/** Turns "Select several" on or off. Off keeps only the first selected kid, which becomes the active kid. */
export const setMultiSelect = (state: KidSelection, enabled: boolean): KidSelection => {
    const [first] = state.selectedKidIds;
    if (enabled || !first) return { ...state, multiSelect: enabled };
    return { activeKidId: first, selectedKidIds: [first], multiSelect: false };
};

/** "Select all": every kid, in the list order. */
export const selectAll = (state: KidSelection, kids: HasId[]): KidSelection =>
    kids.length > 0 ? { ...state, selectedKidIds: kids.map((k) => k.id) } : state;

/** "Clear": back to the active kid alone (the first kid when the active one is gone). */
export const clearSelection = (state: KidSelection, kids: HasId[]): KidSelection => {
    const kidId = kids.some((k) => k.id === state.activeKidId) ? state.activeKidId : kids[0]?.id;
    return kidId ? { ...state, selectedKidIds: [kidId] } : state;
};

/** Whether the picker shows this kid as chosen: the checkbox state in multiple mode, the radio state in single mode. */
export const isKidChosen = (state: KidSelection, kidId: string): boolean =>
    state.multiSelect ? state.selectedKidIds.includes(kidId) : state.activeKidId === kidId;

/** The selected kids as objects, in selection order. Unknown ids are skipped. */
export const selectedKids = <K extends HasId>(state: KidSelection, kids: K[]): K[] =>
    state.selectedKidIds.flatMap((id) => kids.filter((k) => k.id === id));

/** The saved active kid id, or null (also when storage is blocked). */
export const loadActiveKidId = (): string | null => {
    try {
        return localStorage.getItem(ACTIVE_KID_STORAGE_KEY);
    } catch {
        return null;
    }
};

/** Saves the active kid id. A blocked storage (private mode) is ignored: the choice then lasts for the page only. */
export const saveActiveKidId = (kidId: string): void => {
    try {
        localStorage.setItem(ACTIVE_KID_STORAGE_KEY, kidId);
    } catch {
        // nothing to do: see above
    }
};
