import { useCallback, useEffect, useRef, useState } from 'react';
import { getMoments, type Moment } from '../api';
import type { TimelineFilter } from './FilterBar';
import { cachedDateMs } from './rowCache';

/** Moments per request: the server's limit. */
export const PAGE_SIZE = 100;
// A refresh loads at most this many pages again (1,000 moments); the data URLs allow 60 requests per minute.
export const REFRESH_PAGES = 10;

type State = {
    key: string;
    moments: Moment[];
    /** Pages loaded so far. */
    pages: number;
    lastPage: number;
    status: 'loading' | 'ready' | 'error';
    loadingMore: boolean;
    moreFailed: boolean;
    refreshing: boolean;
};

/**
 * Timeline order (lib/timelineSections compareMoments, with each date read once): display date newest first, then id.
 * The server sorts the same way, except a milestone, which sorts by the family midnight of its day. A repeated id is dropped.
 */
const inOrder = (moments: Moment[]): Moment[] => {
    const seen = new Set<string>();
    return moments
        .filter((m) => !seen.has(m.id) && seen.add(m.id))
        .sort((a, b) => cachedDateMs(b) - cachedDateMs(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
};

const fresh = (key: string, hasKids: boolean): State => ({
    key,
    moments: [],
    pages: 0,
    lastPage: 1,
    status: hasKids ? 'loading' : 'ready',
    loadingMore: false,
    moreFailed: false,
    refreshing: false,
});

/**
 * The moments of the selected children with the type and liked filters, applied on the server, 100 per page.
 * A new selection or filter starts again at page 1. `refresh` loads the first pages shown again (at most REFRESH_PAGES),
 * so the list keeps its length.
 */
export const useMoments = (kidIds: string[], filter: TimelineFilter) => {
    const kidKey = kidIds.join(',');
    const [attempt, setAttempt] = useState(0);
    const key = `${kidKey}|${filter.type}|${filter.likedOnly}|${attempt}`;
    const [state, setState] = useState<State>(() => fresh(key, kidKey !== ''));
    // The key of the request in flight (next page or refresh), so a second call waits for it.
    const busy = useRef<string | null>(null);

    // A new selection or filter starts from an empty list, in the same render, so no old tiles are drawn.
    if (state.key !== key) setState(fresh(key, kidKey !== ''));

    const query = useCallback(
        (page: number) =>
            getMoments({
                kidIds: kidKey.split(','),
                types: filter.type === 'all' ? undefined : [filter.type],
                liked: filter.likedOnly,
                page,
                perPage: PAGE_SIZE,
            }),
        [kidKey, filter.type, filter.likedOnly],
    );

    // Only answers for the current key change the list.
    const update = useCallback((change: (s: State) => State) => setState((s) => (s.key === key ? change(s) : s)), [key]);

    useEffect(() => {
        busy.current = null;
        if (kidKey === '') return;
        query(1).then(
            (result) => update((s) => ({ ...s, moments: inOrder(result.data), pages: 1, lastPage: result.meta.last_page, status: 'ready' })),
            () => update((s) => ({ ...s, status: 'error' })),
        );
    }, [kidKey, query, update]);

    const current = state.key === key ? state : fresh(key, kidKey !== '');

    const loadMore = useCallback(() => {
        if (busy.current === key || current.status !== 'ready' || current.pages >= current.lastPage) return;
        busy.current = key;
        const page = current.pages + 1;
        update((s) => ({ ...s, loadingMore: true, moreFailed: false }));
        query(page)
            .then(
                (result) =>
                    update((s) => ({ ...s, moments: inOrder([...s.moments, ...result.data]), pages: page, lastPage: result.meta.last_page, loadingMore: false })),
                () => update((s) => ({ ...s, loadingMore: false, moreFailed: true })),
            )
            .finally(() => busy.current === key && (busy.current = null));
    }, [key, current.status, current.pages, current.lastPage, query, update]);

    const refresh = useCallback(() => {
        if (busy.current === key) return;
        if (current.status !== 'ready' || current.pages === 0) {
            setAttempt((n) => n + 1);
            return;
        }
        busy.current = key;
        update((s) => ({ ...s, refreshing: true }));
        const pages = Math.min(current.pages, REFRESH_PAGES);
        Promise.all(Array.from({ length: pages }, (_, i) => query(i + 1)))
            .then(
                (results) =>
                    update((s) => ({
                        ...s,
                        // Older loaded moments past the refreshed pages stay as they are, so the list keeps its length.
                        moments: inOrder([...results.flatMap((r) => r.data), ...s.moments.slice(pages * PAGE_SIZE)]),
                        lastPage: results.at(-1)?.meta.last_page ?? s.lastPage,
                        refreshing: false,
                    })),
                // A failed refresh keeps the list on screen.
                () => update((s) => ({ ...s, refreshing: false })),
            )
            .finally(() => busy.current === key && (busy.current = null));
    }, [key, current.status, current.pages, query, update]);

    const retry = useCallback(() => setAttempt((n) => n + 1), []);

    return {
        moments: current.moments,
        loading: current.status === 'loading',
        failed: current.status === 'error',
        loadingMore: current.loadingMore,
        moreFailed: current.moreFailed,
        refreshing: current.refreshing,
        hasMore: current.pages < current.lastPage,
        loadMore,
        refresh,
        retry,
    };
};
