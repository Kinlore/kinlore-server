import { Images } from 'lucide-react';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Kid, Moment } from '../api';
import { GRID_GAP, type TilesRow, type TimelineRow } from '../lib/timelineSections';
import { AgePill } from './AgePill';
import { Button } from './Button';
import { MonthHeader } from './MonthHeader';
import { cachedDateMs, cachedTimelineRows } from './rowCache';
import { TimelineTile, type KidBadge } from './TimelineTile';

/** Scrolled this far, the age pill shows; it hides again only at the very top. */
const PILL_THRESHOLD = 50;

type Row = TimelineRow<Moment>;
type Observe = (element: HTMLElement | null) => (() => void) | undefined;

// A month row is dated by its newest moment, a tiles row by its first tile.
const rowDateMs = (row: Row): number => (row.type === 'month' ? row.firstDateMs : cachedDateMs(row.items[0]!));

const TileRow = memo(({ row, badges, onOpen, observe }: { row: TilesRow<Moment>; badges: Map<string, KidBadge> | null; onOpen: (id: string) => void; observe: Observe }) => (
    // content-visibility skips the work for rows far off screen; the fixed height keeps the scroll length exact.
    <div ref={observe} data-row={row.key} className="flex [content-visibility:auto]" style={{ height: row.height, gap: GRID_GAP, marginBottom: GRID_GAP }}>
        {row.items.map((moment, i) => (
            <TimelineTile key={moment.id} moment={moment} width={row.widths[i]!} height={row.height} kidBadge={badges?.get(moment.kid_id)} onOpen={onOpen} />
        ))}
    </div>
));
TileRow.displayName = 'TileRow';

/** The timeline before the first page arrives: a month header and 3 rows of a 2-column 3:4 grid. Port of TimelineSkeleton.tsx. */
export const TimelineSkeleton = () => {
    const { t } = useTranslation();
    const cell = 'aspect-3/4 flex-1 bg-surface-subtle motion-safe:animate-pulse';
    return (
        <div role="status" style={{ padding: GRID_GAP }}>
            <span className="sr-only">{t('timeline.loading')}</span>
            <div aria-hidden="true">
                <div className="mt-6 mb-2 flex h-[27px] items-center px-4">
                    <div className="h-3.5 w-[45%] rounded-sm bg-surface-subtle motion-safe:animate-pulse" />
                </div>
                {[0, 1, 2].map((row) => (
                    <div key={row} className="flex" style={{ gap: GRID_GAP, marginBottom: GRID_GAP }}>
                        <div className={cell} />
                        <div className={cell} />
                    </div>
                ))}
            </div>
        </div>
    );
};

/** A calm centred message for an empty timeline. Port of components/ui/EmptyState.tsx. */
const EmptyState = ({ icon, title, body, action }: { icon?: ReactNode; title: string; body: string; action?: ReactNode }) => (
    <div className="flex flex-col items-center justify-center p-8 pt-16 text-center">
        {icon && <div className="mb-4 flex size-18 items-center justify-center rounded-full bg-surface-subtle text-text-secondary">{icon}</div>}
        <h2 className="text-title2">{title}</h2>
        <p className="mt-2 max-w-80 text-text-secondary">{body}</p>
        {action && <div className="mt-6">{action}</div>}
    </div>
);

type Props = {
    moments: Moment[];
    /** The shown children: one gives the month age ranges, several give each tile a badge. */
    kids: Kid[];
    loading: boolean;
    failed: boolean;
    filtered: boolean;
    hasMore: boolean;
    loadingMore: boolean;
    moreFailed: boolean;
    /** The height of the sticky header above the timeline, in px: rows under it are not visible. */
    topOffset: number;
    /** Shown above the first month (the look-back card). */
    header?: ReactNode;
    onOpen: (momentId: string) => void;
    onLoadMore: () => void;
    onShowAll: () => void;
    onRetry: () => void;
};

/**
 * The grid: month sections with justified rows, the age pill, the next page near the end, and the empty, error and loading states.
 * The page itself scrolls. Port of kinlore-mobile TimelineScreen.tsx.
 */
export const Timeline = ({ moments, kids, loading, failed, filtered, hasMore, loadingMore, moreFailed, topOffset, header, onOpen, onLoadMore, onShowAll, onRetry }: Props) => {
    const { t } = useTranslation();
    const containerRef = useRef<HTMLElement>(null);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [pillShown, setPillShown] = useState(false);
    const [pillDateMs, setPillDateMs] = useState<number | null>(null);

    const listShown = !loading && !failed && moments.length > 0;
    const rows = useMemo(() => (width > 0 ? cachedTimelineRows(moments, width, kids) : []), [moments, width, kids]);
    const indexByKey = useMemo(() => new Map(rows.map((row, i) => [row.key, i])), [rows]);
    const badges = useMemo(() => (kids.length > 1 ? new Map(kids.map((kid) => [kid.id, { name: kid.name, color: kid.avatar_color }])) : null), [kids]);

    // ---------- The first visible row (age pill, width changes) ----------
    const elements = useRef(new Map<string, HTMLElement>());
    const visible = useRef(new Set<string>());
    const observer = useRef<IntersectionObserver | null>(null);
    const latest = useRef({ rows, indexByKey, moments });
    useLayoutEffect(() => {
        latest.current = { rows, indexByKey, moments };
    });

    const firstVisibleRow = useCallback((): Row | undefined => {
        const { rows: all, indexByKey: index } = latest.current;
        let first = Infinity;
        for (const key of visible.current) first = Math.min(first, index.get(key) ?? Infinity);
        return all[first];
    }, []);

    // The pill's date: the newest moment at the top, the oldest at the bottom, else the first row at least half visible.
    const updatePill = useCallback(() => {
        const { moments: list } = latest.current;
        const y = window.scrollY;
        setPillShown((shown) => (y > PILL_THRESHOLD ? true : y <= 0 ? false : shown));
        if (list.length === 0) return;
        const height = document.documentElement.scrollHeight;
        if (y <= 10) setPillDateMs(cachedDateMs(list[0]!));
        else if (height > 0 && y + window.innerHeight >= height - 50) setPillDateMs(cachedDateMs(list[list.length - 1]!));
        else {
            const row = firstVisibleRow();
            if (row) setPillDateMs(rowDateMs(row));
        }
    }, [firstVisibleRow]);

    const observe = useCallback<Observe>((element) => {
        if (!element) return;
        const key = element.dataset.row!;
        elements.current.set(key, element);
        observer.current?.observe(element);
        return () => {
            elements.current.delete(key);
            visible.current.delete(key);
            observer.current?.unobserve(element);
        };
    }, []);

    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const key = (entry.target as HTMLElement).dataset.row!;
                    if (entry.isIntersecting && entry.intersectionRatio >= 0.5) visible.current.add(key);
                    else visible.current.delete(key);
                }
                updatePill();
            },
            // Rows under the sticky header do not count as visible.
            { threshold: 0.5, rootMargin: `-${topOffset}px 0px 0px 0px` },
        );
        observer.current = io;
        const seen = visible.current;
        elements.current.forEach((element) => io.observe(element));
        return () => {
            io.disconnect();
            observer.current = null;
            seen.clear();
        };
    }, [topOffset, updatePill]);

    useEffect(() => {
        window.addEventListener('scroll', updatePill, { passive: true });
        return () => window.removeEventListener('scroll', updatePill);
    }, [updatePill]);

    // ---------- Width changes keep the first visible moment in place (task 3.8) ----------
    const anchor = useRef<{ momentId: string | null; key: string; top: number } | null>(null);

    useEffect(() => {
        const element = containerRef.current;
        if (!element) return;
        let last = 0;
        const measure = () => {
            const next = element.clientWidth;
            if (next === last) return;
            const row = last > 0 ? firstVisibleRow() : undefined;
            const rowElement = row && elements.current.get(row.key);
            anchor.current =
                row && rowElement ? { momentId: row.type === 'tiles' ? row.items[0]!.id : null, key: row.key, top: rowElement.getBoundingClientRect().top } : null;
            last = next;
            setWidth(next);
        };
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(element);
        return () => ro.disconnect();
        // The container appears once the list is shown.
    }, [firstVisibleRow, listShown]);

    useLayoutEffect(() => {
        const saved = anchor.current;
        if (!saved) return;
        anchor.current = null;
        const row = saved.momentId ? rows.find((r) => r.type === 'tiles' && r.items.some((m) => m.id === saved.momentId)) : rows.find((r) => r.key === saved.key);
        const element = row && elements.current.get(row.key);
        if (element) window.scrollBy(0, element.getBoundingClientRect().top - saved.top);
    }, [rows]);

    // ---------- The next page, when the end comes within two screens ----------
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !hasMore || loadingMore || moreFailed) return;
        const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && onLoadMore(), { rootMargin: '0px 0px 200% 0px' });
        io.observe(sentinel);
        return () => io.disconnect();
    }, [hasMore, loadingMore, moreFailed, onLoadMore, rows]);

    if (loading) return <TimelineSkeleton />;
    if (failed) return <EmptyState title={t('timeline.loadError')} body={t('errors.network')} action={<Button onClick={onRetry}>{t('common.tryAgain')}</Button>} />;
    if (moments.length === 0) {
        return filtered ? (
            <EmptyState title={t('timeline.emptyFilter.title')} body={t('timeline.emptyFilter.body')} action={<Button onClick={onShowAll}>{t('timeline.emptyFilter.showAll')}</Button>} />
        ) : (
            <EmptyState icon={<Images size={32} />} title={t('timeline.empty.title')} body={t('timeline.empty.body')} />
        );
    }

    return (
        <>
            <div className="pointer-events-none fixed inset-x-0 z-10" style={{ top: topOffset + 8 }}>
                <AgePill kids={kids} dateMs={pillDateMs} shown={pillShown} />
            </div>
            {header}
            <section ref={containerRef} aria-label={t('timeline.label')} aria-busy={loadingMore} style={{ padding: GRID_GAP, overflowAnchor: 'none' }}>
                {rows.map((row) =>
                    row.type === 'month' ? (
                        <div key={row.key} ref={observe} data-row={row.key}>
                            <MonthHeader label={row.label} ageLabel={row.ageLabel} />
                        </div>
                    ) : (
                        <TileRow key={row.key} row={row} badges={badges} onOpen={onOpen} observe={observe} />
                    ),
                )}
                <div ref={sentinelRef} />
                {loadingMore && <p className="py-4 text-center text-caption text-text-tertiary">{t('timeline.loadingMore')}</p>}
                {moreFailed && (
                    <div className="flex justify-center py-4">
                        <Button variant="secondary" onClick={onLoadMore}>
                            {t('common.tryAgain')}
                        </Button>
                    </div>
                )}
            </section>
        </>
    );
};
