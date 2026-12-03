import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { fileUrl, type Moment } from '../../api';

/** Zoom rules of ZoomableImage.tsx in the app. */
export const MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;
const TAP_MS = 300;
const TAP_SLOP = 10;

/** Scale and translation from the centre of the page: a photo point q shows at (x, y) + scale * q. */
export type Zoom = { scale: number; x: number; y: number };
type Size = { width: number; height: number };

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Zooms to `scale` (clamped to 1–4×) around a focal point given from the page centre, so that the photo point under
 * the focal point stays there. The photo (aspect = width / height, drawn to fit the page) stays inside its own edges.
 */
export const zoomAround = (from: Zoom, scale: number, focalX: number, focalY: number, page: Size, aspect: number): Zoom => {
    const target = clamp(scale, 1, MAX_SCALE);
    const k = target / from.scale;
    return clampPan({ scale: target, x: focalX - (focalX - from.x) * k, y: focalY - (focalY - from.y) * k }, page, aspect);
};

/** Keeps a zoomed photo inside its edges: it cannot move past them, and at 1× it is centred. */
export const clampPan = (zoom: Zoom, page: Size, aspect: number): Zoom => {
    const fitWidth = Math.min(page.width, page.height * aspect);
    const fitHeight = fitWidth / aspect;
    const limitX = Math.max(0, (fitWidth * zoom.scale - page.width) / 2);
    const limitY = Math.max(0, (fitHeight * zoom.scale - page.height) / 2);
    return { scale: zoom.scale, x: clamp(zoom.x, -limitX, limitX), y: clamp(zoom.y, -limitY, limitY) };
};

type Point = { x: number; y: number };
type Gesture = { start: Point; startMs: number; moved: boolean; pinch: { distance: number; mid: Point; zoom: Zoom } | null; last: Point };

/** The page size, and a client point relative to the page centre. */
const frameOf = (element: HTMLElement | null) => {
    const rect = element?.getBoundingClientRect();
    const page = { width: rect?.width || 1, height: rect?.height || 1 };
    const fromCentre = (p: Point): Point => ({ x: p.x - (rect?.left ?? 0) - page.width / 2, y: p.y - (rect?.top ?? 0) - page.height / 2 });
    return { page, fromCentre };
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * A photo page: the medium image, fit to the page. Wheel or pinch zooms up to 4×, a double click or double tap zooms
 * to 2.5× (or back to 1×), a drag pans while zoomed, and a single click or tap shows or hides the bars.
 */
export const PhotoPage = ({ moment, onToggleChrome, onZoomChange }: { moment: Moment; onToggleChrome: () => void; onZoomChange: (zoomed: boolean) => void }) => {
    const { t } = useTranslation();
    const frameRef = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState<Zoom>(NO_ZOOM);
    const [gesturing, setGesturing] = useState(false);
    const aspect = useRef(moment.width && moment.height ? moment.width / moment.height : 1);
    const pointers = useRef(new Map<number, Point>());
    const gesture = useRef<Gesture | null>(null);
    const lastTap = useRef<{ at: number; point: Point } | null>(null);
    const singleTapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const zoomed = zoom.scale > 1.01;

    useEffect(() => onZoomChange(zoomed), [zoomed, onZoomChange]);
    useEffect(() => () => {
        if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
    }, []);

    // A non-passive listener, so the wheel (and a trackpad pinch, sent as ctrl + wheel) zooms the photo, not the page.
    useEffect(() => {
        const element = frameRef.current;
        if (!element) return;
        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const { page, fromCentre } = frameOf(element);
            const focal = fromCentre({ x: event.clientX, y: event.clientY });
            setZoom((from) => zoomAround(from, from.scale * Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002)), focal.x, focal.y, page, aspect.current));
        };
        element.addEventListener('wheel', onWheel, { passive: false });
        return () => element.removeEventListener('wheel', onWheel);
    }, []);

    const onTap = (point: Point) => {
        const now = performance.now();
        const previous = lastTap.current;
        if (previous && now - previous.at < TAP_MS && distance(previous.point, point) < TAP_SLOP * 3) {
            lastTap.current = null;
            if (singleTapTimer.current) clearTimeout(singleTapTimer.current);
            const { page, fromCentre } = frameOf(frameRef.current);
            const focal = fromCentre(point);
            setZoom((from) => (from.scale > 1.01 ? NO_ZOOM : zoomAround(from, DOUBLE_TAP_SCALE, focal.x, focal.y, page, aspect.current)));
            return;
        }
        lastTap.current = { at: now, point };
        // Wait for a second tap before the bars change.
        singleTapTimer.current = setTimeout(onToggleChrome, TAP_MS);
    };

    const onPointerDown = (event: ReactPointerEvent) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        const point = { x: event.clientX, y: event.clientY };
        pointers.current.set(event.pointerId, point);
        const [a, b] = [...pointers.current.values()];
        if (pointers.current.size === 1) {
            gesture.current = { start: point, startMs: performance.now(), moved: false, pinch: null, last: point };
        } else if (a && b && gesture.current) {
            gesture.current.moved = true;
            gesture.current.pinch = { distance: distance(a, b) || 1, mid: middle(a, b), zoom };
        }
        setGesturing(true);
    };

    const onPointerMove = (event: ReactPointerEvent) => {
        const current = gesture.current;
        if (!current || !pointers.current.has(event.pointerId)) return;
        const point = { x: event.clientX, y: event.clientY };
        pointers.current.set(event.pointerId, point);
        if (distance(point, current.start) > TAP_SLOP) current.moved = true;
        const { page, fromCentre } = frameOf(frameRef.current);
        const [a, b] = [...pointers.current.values()];
        if (current.pinch && a && b) {
            const { zoom: from, distance: startDistance, mid } = current.pinch;
            const start = fromCentre(mid);
            const now = fromCentre(middle(a, b));
            // The photo point under the fingers stays under them, also when they move.
            const scale = clamp((from.scale * distance(a, b)) / startDistance, 1, MAX_SCALE);
            const k = scale / from.scale;
            setZoom(clampPan({ scale, x: now.x - (start.x - from.x) * k, y: now.y - (start.y - from.y) * k }, page, aspect.current));
        } else if (pointers.current.size === 1 && zoomed) {
            const dx = point.x - current.last.x;
            const dy = point.y - current.last.y;
            setZoom((from) => clampPan({ scale: from.scale, x: from.x + dx, y: from.y + dy }, page, aspect.current));
        }
        current.last = point;
    };

    const onPointerEnd = (event: ReactPointerEvent) => {
        if (!pointers.current.delete(event.pointerId)) return;
        const current = gesture.current;
        if (pointers.current.size > 0) {
            // One finger of a pinch lifted: the other one pans from here.
            const rest = [...pointers.current.values()][0];
            if (current && rest) {
                current.pinch = null;
                current.last = rest;
            }
            return;
        }
        gesture.current = null;
        setGesturing(false);
        if (event.type === 'pointerup' && current && !current.moved && performance.now() - current.startMs < TAP_MS * 2) onTap(current.start);
    };

    return (
        <div
            ref={frameRef}
            className="absolute inset-0 touch-none overflow-hidden select-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
        >
            <img
                src={fileUrl(moment.id, 'medium')}
                alt={moment.description || t('tile.type.photo')}
                draggable={false}
                onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth > 0 && naturalHeight > 0) aspect.current = naturalWidth / naturalHeight;
                }}
                style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}
                className={`h-full w-full object-contain ${gesturing ? '' : 'transition-transform duration-300 ease-out motion-reduce:transition-none'}`}
            />
        </div>
    );
};
