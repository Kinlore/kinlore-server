import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getKids, getMe, type Kid, type Me, type Moment } from './api';
import { ALL_MOMENTS, FilterBar, isFiltered, type TimelineFilter } from './components/FilterBar';
import { Header } from './components/Header';
import { KidPicker } from './components/KidPicker';
import { Lookback } from './components/Lookback';
import { Timeline } from './components/Timeline';
import { useMoments } from './components/useMoments';
import { useMomentLink } from './components/viewer/useMomentLink';
import { Viewer } from './components/viewer/Viewer';
import { initialSelection, loadActiveKidId, saveActiveKidId, selectedKids, type KidSelection } from './lib/kidSelection';

/** Back to a tab after this long away, the timeline loads again (the app's pull to refresh). */
const STALE_AFTER_MS = 5 * 60 * 1000;

/** Keeps the selection when its children still exist; else starts again from the saved child. */
const keepSelection = (selection: KidSelection | null, kids: Kid[]): KidSelection | null =>
    selection && selectedKids(selection, kids).length > 0 ? selection : initialSelection(kids, loadActiveKidId());

/** The web timeline: header, child picker, filters, look-back, grid, and the viewer over it. */
export const App = () => {
    const [me, setMe] = useState<Me | null>(null);
    const [kids, setKids] = useState<Kid[] | null>(null);
    const [startFailed, setStartFailed] = useState(false);
    const [startAttempt, setStartAttempt] = useState(0);
    const [selection, setSelection] = useState<KidSelection | null>(null);
    const [filter, setFilter] = useState<TimelineFilter>(ALL_MOMENTS);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [lookbackVersion, setLookbackVersion] = useState(0);
    // The look-back row the viewer moves through; null: the filtered timeline (also for a shared link).
    const [viewerRow, setViewerRow] = useState<Moment[] | null>(null);
    const link = useMomentLink();
    const pickerButton = useRef<HTMLButtonElement>(null);
    const top = useRef<HTMLDivElement>(null);
    const [topOffset, setTopOffset] = useState(0);

    useEffect(() => {
        let active = true;
        Promise.all([getMe(), getKids()]).then(
            ([member, family]) => {
                if (!active) return;
                setMe(member);
                setKids(family);
                setSelection((s) => keepSelection(s, family));
                setStartFailed(false);
            },
            () => active && setStartFailed(true),
        );
        return () => {
            active = false;
        };
    }, [startAttempt]);

    const shownKids = useMemo(() => (selection && kids ? selectedKids(selection, kids) : []), [selection, kids]);
    const kidIds = useMemo(() => shownKids.map((kid) => kid.id), [shownKids]);
    const timeline = useMoments(kidIds, filter);
    const filtered = isFiltered(filter);

    // Only the active child is saved, not the multiple selection (as in the app).
    const activeKidId = selection?.activeKidId;
    useEffect(() => {
        if (activeKidId) saveActiveKidId(activeKidId);
    }, [activeKidId]);

    const { refresh: refreshMoments } = timeline;
    const refresh = useCallback(() => {
        refreshMoments();
        setLookbackVersion((n) => n + 1);
        // New ages and colours, and a child removed meanwhile.
        getKids().then(
            (family) => {
                setKids(family);
                setSelection((s) => keepSelection(s, family));
            },
            () => {},
        );
    }, [refreshMoments]);

    const refreshRef = useRef(refresh);
    useLayoutEffect(() => {
        refreshRef.current = refresh;
    });
    useEffect(() => {
        let hiddenAt: number | null = null;
        const onVisibility = () => {
            if (document.hidden) {
                hiddenAt = performance.now();
                return;
            }
            if (hiddenAt !== null && performance.now() - hiddenAt > STALE_AFTER_MS) refreshRef.current();
            hiddenAt = null;
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);

    // The timeline needs the sticky header's height: rows under it are hidden, and the age pill sits below it.
    useEffect(() => {
        const element = top.current;
        if (!element) return;
        const ro = new ResizeObserver(() => setTopOffset(element.offsetHeight));
        ro.observe(element);
        return () => ro.disconnect();
    }, []);

    // The link's functions may change on each render; the tiles keep one stable callback.
    const linkRef = useRef(link);
    useLayoutEffect(() => {
        linkRef.current = link;
    });
    const openFromTimeline = useCallback((momentId: string) => {
        setViewerRow(null);
        linkRef.current.open(momentId);
    }, []);
    const openFromLookback = useCallback((row: Moment[], momentId: string) => {
        setViewerRow(row);
        linkRef.current.open(momentId);
    }, []);
    const closeViewer = () => {
        setViewerRow(null);
        link.close();
    };
    // The back button closed the viewer: the next link opens on the timeline list.
    if (!link.momentId && viewerRow) setViewerRow(null);

    const closePicker = () => {
        setPickerOpen(false);
        pickerButton.current?.focus();
    };
    const showAll = useCallback(() => setFilter(ALL_MOMENTS), []);

    const starting = kids === null && !startFailed;
    // An empty family timeline (not a filter result) shows a welcome without the chips, as in the app.
    const showFilters = !starting && !startFailed && !timeline.loading && !timeline.failed && (timeline.moments.length > 0 || filtered);

    return (
        <>
            <div ref={top} className="sticky top-0 z-20 bg-background">
                <Header ref={pickerButton} kids={shownKids} onOpenPicker={() => setPickerOpen(true)} onRefresh={refresh} refreshing={timeline.refreshing} />
                {showFilters && <FilterBar filter={filter} onChange={setFilter} />}
            </div>
            <main>
                <Timeline
                    moments={timeline.moments}
                    kids={shownKids}
                    loading={starting || timeline.loading}
                    failed={startFailed || timeline.failed}
                    filtered={filtered}
                    hasMore={timeline.hasMore}
                    loadingMore={timeline.loadingMore}
                    moreFailed={timeline.moreFailed}
                    topOffset={topOffset}
                    header={!filtered && kidIds.length > 0 ? <Lookback kidIds={kidIds} kid={shownKids.length === 1 ? shownKids[0] : undefined} version={lookbackVersion} onOpen={openFromLookback} /> : undefined}
                    onOpen={openFromTimeline}
                    onLoadMore={timeline.loadMore}
                    onShowAll={showAll}
                    onRetry={startFailed ? () => setStartAttempt((n) => n + 1) : timeline.retry}
                />
            </main>
            {kids && selection && <KidPicker open={pickerOpen} kids={kids} selection={selection} onChange={setSelection} onClose={closePicker} />}
            {link.momentId && me && kids && (
                <Viewer moments={viewerRow ?? timeline.moments} startId={link.momentId} kids={kids} shownKidIds={kidIds} me={me} onMove={link.move} onClose={closeViewer} />
            )}
        </>
    );
};
