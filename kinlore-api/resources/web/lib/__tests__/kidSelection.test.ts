// T2.3: the child selection.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    ACTIVE_KID_STORAGE_KEY, clearSelection, initialSelection, isKidChosen, loadActiveKidId, saveActiveKidId,
    selectAll, selectedKids, setMultiSelect, switchKid, toggleKid,
} from '../kidSelection';

const kids = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const start = initialSelection(kids, 'b')!;

afterEach(() => vi.unstubAllGlobals());

describe('child selection (T2.3)', () => {
    it('starts with the saved child, else the first child, else nothing', () => {
        expect(start).toEqual({ activeKidId: 'b', selectedKidIds: ['b'], multiSelect: false });
        expect(initialSelection(kids, 'gone')?.activeKidId).toBe('a');
        expect(initialSelection(kids, null)?.activeKidId).toBe('a');
        expect(initialSelection([], 'a')).toBeNull();
    });

    it('"Select all" selects every child', () => {
        const all = selectAll(setMultiSelect(start, true), kids);
        expect(all.selectedKidIds).toEqual(['a', 'b', 'c']);
        expect(selectedKids(all, kids)).toEqual(kids);
    });

    it('"Clear" goes back to the active child', () => {
        const cleared = clearSelection(selectAll(setMultiSelect(start, true), kids), kids);
        expect(cleared.selectedKidIds).toEqual(['b']);
        expect(clearSelection({ ...cleared, activeKidId: 'gone' }, kids).selectedKidIds).toEqual(['a']);
    });

    it('the last child cannot be cleared', () => {
        const multi = setMultiSelect(start, true);
        expect(toggleKid(multi, 'b')).toBe(multi);
        const two = toggleKid(multi, 'c');
        expect(two.selectedKidIds).toEqual(['b', 'c']);
        expect(toggleKid(two, 'b').selectedKidIds).toEqual(['c']);
    });

    it('leaving "Select several" keeps the first selected child as the active one', () => {
        const multi = toggleKid(toggleKid(setMultiSelect(start, true), 'c'), 'b');
        expect(setMultiSelect(multi, false)).toEqual({ activeKidId: 'c', selectedKidIds: ['c'], multiSelect: false });
    });

    it('single mode: switching makes one child active and chosen', () => {
        const next = switchKid(setMultiSelect(start, true), 'c');
        expect(next).toEqual({ activeKidId: 'c', selectedKidIds: ['c'], multiSelect: false });
        expect(isKidChosen(next, 'c')).toBe(true);
        expect(isKidChosen(next, 'a')).toBe(false);
    });

    it('saves and loads the active child, and survives a blocked storage', () => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
        saveActiveKidId('c');
        expect(store.get(ACTIVE_KID_STORAGE_KEY)).toBe('c');
        expect(loadActiveKidId()).toBe('c');
        vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } });
        expect(loadActiveKidId()).toBeNull();
        expect(() => saveActiveKidId('a')).not.toThrow();
    });
});
