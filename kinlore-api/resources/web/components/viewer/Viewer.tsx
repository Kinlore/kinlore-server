import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useEffectEvent, useRef, useState, type TouchEvent as ReactTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ApiError, fileUrl, getMoment, type Kid, type Me, type Moment } from '../../api';
import { GrowthPage, MilestonePage, StoryPage } from './CardPages';
import { DetailsPanel } from './DetailsPanel';
import { PhotoPage } from './PhotoPage';
import { VideoPage } from './VideoPage';
import { ViewerChrome, type ChromeTone } from './ViewerChrome';

/**
 * The read-only viewer (phase 4). Contract between the timeline (phase 3) and the viewer (phase 4):
 * - `moments`: the list to move through: the filtered timeline, or one look-back row.
 * - `startId`: the moment to open. When it is not in `moments` (a shared link), the viewer loads it with getMoment().
 * - `kids`: every child of the family; `shownKidIds`: the children shown now (one age pill per shown child).
 * - `onMove`: called with the moment id after each move, so the caller can keep the address (?m=<id>) current.
 */
export type ViewerProps = {
    moments: Moment[];
    startId: string;
    kids: Kid[];
    shownKidIds: string[];
    me: Me;
    onMove: (momentId: string) => void;
    onClose: () => void;
};

type PageKind = 'photo' | 'video' | 'story' | 'growth' | 'milestone';

// As in the app: a milestone without a milestone id has a photo, so it shows as a photo.
const pageKind = (moment: Moment): PageKind => {
    if (moment.moment_type === 'story' || moment.moment_type === 'growth' || moment.moment_type === 'video') return moment.moment_type;
    if (moment.moment_type === 'milestone' && moment.milestone_id) return 'milestone';
    return 'photo';
};

const toneOf = (kind: PageKind): ChromeTone => (kind === 'photo' || kind === 'video' ? 'media' : 'paper');

const SWIPE_X = 50;
const SWIPE_DOWN = 120;

/** A moment loaded on its own (a link to a moment that is not in `moments`). */
type Loose = { id: string; attempt: number; moment: Moment | null; error: unknown };

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The full-screen viewer, ported from MomentViewerModal.tsx without the write actions. It moves with the arrow keys,
 * the side buttons and a horizontal swipe, and closes with Esc, the back button or a swipe down.
 * It is a modal dialog: the focus stays inside, the page behind does not scroll, and the focus goes back on close.
 */
export const Viewer = ({ moments, startId, kids, shownKidIds, me, onMove, onClose }: ViewerProps) => {
    const { t } = useTranslation();
    const rootRef = useRef<HTMLDivElement>(null);
    const [currentId, setCurrentId] = useState(startId);
    const [lastStartId, setLastStartId] = useState(startId);
    const [chromeVisible, setChromeVisible] = useState(true);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [zoomed, setZoomed] = useState(false);
    const [controlsSlot, setControlsSlot] = useState<HTMLDivElement | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [loose, setLoose] = useState<Loose | null>(null);
    const swipe = useRef<{ x: number; y: number; multi: boolean; atTop: boolean } | null>(null);

    // A new startId from the caller (back and forward between moment links) moves the viewer there.
    if (startId !== lastStartId) {
        setLastStartId(startId);
        setCurrentId(startId);
    }

    const index = moments.findIndex((moment) => moment.id === currentId);
    const looseId = index < 0 ? currentId : null;

    useEffect(() => {
        if (!looseId) return;
        let active = true;
        getMoment(looseId).then(
            (moment) => active && setLoose({ id: looseId, attempt, moment, error: null }),
            (error: unknown) => active && setLoose({ id: looseId, attempt, moment: null, error }),
        );
        return () => {
            active = false;
        };
    }, [looseId, attempt]);

    const looseResult = loose && loose.id === looseId && loose.attempt === attempt ? loose : null;
    const list = index >= 0 ? moments : looseResult?.moment ? [looseResult.moment] : [];
    const position = Math.max(index, 0);
    const current = list[position];
    const previous = list[position - 1];
    const next = list[position + 1];
    const kind = current ? pageKind(current) : 'photo';
    const tone = toneOf(kind);
    // Cards keep their bars: there is no photo to clear the view for.
    const showChrome = chromeVisible || tone === 'paper';

    const go = (delta: -1 | 1) => {
        const target = list[position + delta];
        if (!target) return;
        setCurrentId(target.id);
        setZoomed(false);
        onMove(target.id);
    };

    const closeDetails = () => {
        setDetailsOpen(false);
        rootRef.current?.focus();
    };

    const trapFocus = (event: KeyboardEvent) => {
        const root = rootRef.current;
        if (!root) return;
        const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => !item.closest('[inert]'));
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!first || !last) {
            event.preventDefault();
            root.focus();
        } else if (event.shiftKey && (active === first || active === root || !root.contains(active))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (active === last || !root.contains(active))) {
            event.preventDefault();
            first.focus();
        }
    };

    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            if (detailsOpen) closeDetails();
            else onClose();
        } else if (event.key === 'Tab') {
            trapFocus(event);
        } else if (!(event.target instanceof HTMLInputElement) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            event.preventDefault();
            go(event.key === 'ArrowLeft' ? -1 : 1);
        }
    });

    useEffect(() => {
        const listener = (event: KeyboardEvent) => onKeyDown(event);
        document.addEventListener('keydown', listener);
        return () => document.removeEventListener('keydown', listener);
    }, []);

    // Open: lock the page scroll and take the focus. Close: give both back.
    useEffect(() => {
        const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        rootRef.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            opener?.focus();
        };
    }, []);

    // The neighbours' images load before they are needed.
    const preloadIds = [previous, next].filter((m): m is Moment => !!m && toneOf(pageKind(m)) === 'media').map((m) => m.id).join(',');
    useEffect(() => {
        for (const id of preloadIds.split(',').filter(Boolean)) new Image().src = fileUrl(id, 'medium');
    }, [preloadIds]);

    const onTouchStart = (event: ReactTouchEvent) => {
        if (event.touches.length > 1) {
            if (swipe.current) swipe.current.multi = true;
            return;
        }
        const touch = event.touches[0];
        const target = event.target instanceof Element ? event.target : null;
        if (!touch || target?.closest('input')) return;
        const scroller = target?.closest('[data-viewer-scroll]');
        swipe.current = { x: touch.clientX, y: touch.clientY, multi: false, atTop: !scroller || scroller.scrollTop <= 0 };
    };

    const onTouchEnd = (event: ReactTouchEvent) => {
        if (event.touches.length > 0) return;
        const start = swipe.current;
        swipe.current = null;
        const touch = event.changedTouches[0];
        if (!start || !touch || start.multi || zoomed || detailsOpen) return;
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) > SWIPE_X && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
        else if (dy > SWIPE_DOWN && dy > Math.abs(dx) && start.atTop) onClose();
    };

    const toggleChrome = useCallback(() => setChromeVisible((visible) => !visible), []);

    const page = (moment: Moment) => {
        switch (pageKind(moment)) {
            case 'story':
                return <StoryPage moment={moment} />;
            case 'growth':
                return <GrowthPage moment={moment} />;
            case 'milestone':
                return <MilestonePage moment={moment} />;
            case 'video':
                return <VideoPage moment={moment} onToggleChrome={toggleChrome} controlsSlot={controlsSlot} />;
            default:
                return <PhotoPage moment={moment} onToggleChrome={toggleChrome} onZoomChange={setZoomed} />;
        }
    };

    const sideButton = (direction: -1 | 1) => (
        <button
            type="button"
            onClick={() => go(direction)}
            aria-label={direction < 0 ? t('viewer.previous') : t('viewer.next')}
            className={`absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 sm:inline-flex ${direction < 0 ? 'left-2' : 'right-2'} ${
                tone === 'media'
                    ? 'bg-media-canvas/55 text-on-media backdrop-blur-md focus-visible:outline-on-media'
                    : 'border border-border-subtle bg-surface text-text-primary focus-visible:outline-primary'
            }`}
        >
            {direction < 0 ? <ChevronLeft size={24} aria-hidden /> : <ChevronRight size={24} aria-hidden />}
        </button>
    );

    const loadError = looseResult?.error;
    const notFound = loadError instanceof ApiError && loadError.status === 404;
    const network = loadError instanceof ApiError && loadError.status === 0;

    return createPortal(
        <div
            ref={rootRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('viewer.label')}
            tabIndex={-1}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className={`fixed inset-0 z-50 overflow-hidden outline-none transition-opacity duration-300 ease-out starting:opacity-0 motion-reduce:transition-none ${
                tone === 'media' ? 'bg-media-canvas text-on-media' : 'bg-background text-text-primary'
            }`}
        >
            {current ? (
                <>
                    <div key={current.id} className="absolute inset-0">
                        {page(current)}
                    </div>
                    <ViewerChrome
                        moment={current}
                        tone={tone}
                        visible={showChrome}
                        hideBottom={detailsOpen}
                        kids={kids}
                        shownKidIds={shownKidIds}
                        canDownload={me.permissions.download}
                        onBack={onClose}
                        onOpenDetails={() => setDetailsOpen(true)}
                        controlsSlotRef={setControlsSlot}
                    />
                    {showChrome && !detailsOpen && previous && sideButton(-1)}
                    {showChrome && !detailsOpen && next && sideButton(1)}
                    {detailsOpen && <DetailsPanel key={current.id} moment={current} kids={kids} onClose={closeDetails} />}
                </>
            ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
                    {!looseResult ? (
                        <LoaderCircle role="status" aria-label={t('app.loading')} size={40} className="animate-spin motion-reduce:animate-none" />
                    ) : (
                        <>
                            <p role="alert" className="text-body">
                                {notFound ? t('errors.notFound') : network ? t('errors.network') : t('errors.generic')}
                            </p>
                            <div className="flex gap-2">
                                {!notFound && (
                                    <button
                                        type="button"
                                        onClick={() => setAttempt((n) => n + 1)}
                                        className="min-h-11 rounded-pill border border-on-media/30 px-4 text-callout focus-visible:outline-2 focus-visible:outline-on-media"
                                    >
                                        {t('common.tryAgain')}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="min-h-11 rounded-pill bg-on-media px-4 text-callout text-media-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-media"
                                >
                                    {t('common.close')}
                                </button>
                            </div>
                        </>
                    )}
                    {!looseResult && (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t('viewer.back')}
                            className="absolute top-2 left-2 inline-flex size-11 items-center justify-center rounded-full bg-media-canvas/55 focus-visible:outline-2 focus-visible:outline-on-media"
                        >
                            <ChevronLeft size={24} aria-hidden />
                        </button>
                    )}
                </div>
            )}
        </div>,
        document.body,
    );
};
