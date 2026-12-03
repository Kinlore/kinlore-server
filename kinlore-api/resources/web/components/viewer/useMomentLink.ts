import { useCallback, useEffect, useState } from 'react';

/**
 * The moment link of the address, /timeline?m=<id> (phase 4, task 4.8).
 * - `momentId`: the id in the address, or null.
 * - `open(id)`: puts ?m=<id> in the address as a new history entry, so the back button closes the viewer.
 * - `move(id)`: changes ?m=<id> without a new history entry (moving inside the viewer).
 * - `close()`: removes ?m from the address (goes back when the viewer added the entry).
 */
export type MomentLink = {
    momentId: string | null;
    open: (momentId: string) => void;
    move: (momentId: string) => void;
    close: () => void;
};

// Marks the history entry that open() added, so close() knows it can go back to the entry before it.
const MARK = 'kinloreViewer';

const readId = (): string | null => new URLSearchParams(window.location.search).get('m');

const addressWith = (momentId: string | null): string => {
    const url = new URL(window.location.href);
    if (momentId) url.searchParams.set('m', momentId);
    else url.searchParams.delete('m');
    return url.pathname + url.search + url.hash;
};

const currentState = (): Record<string, unknown> =>
    typeof window.history.state === 'object' && window.history.state !== null ? (window.history.state as Record<string, unknown>) : {};

/** Reads ?m=<id> from the address on load and on back/forward (popstate), and writes it with the history API. */
export const useMomentLink = (): MomentLink => {
    const [momentId, setMomentId] = useState(readId);

    useEffect(() => {
        const onPopState = () => setMomentId(readId());
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    const open = useCallback((id: string) => {
        const state = currentState();
        if (state[MARK]) window.history.replaceState(state, '', addressWith(id));
        else window.history.pushState({ ...state, [MARK]: true }, '', addressWith(id));
        setMomentId(id);
    }, []);

    const move = useCallback((id: string) => {
        window.history.replaceState(window.history.state, '', addressWith(id));
        setMomentId(id);
    }, []);

    const close = useCallback(() => {
        // A shared link has no entry of ours before it: remove ?m in place instead of leaving the site.
        if (currentState()[MARK]) window.history.back();
        else window.history.replaceState(window.history.state, '', addressWith(null));
        setMomentId(null);
    }, []);

    return { momentId, open, move, close };
};
