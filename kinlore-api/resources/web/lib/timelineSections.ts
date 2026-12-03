/**
 * The timeline as rows: a header per family month, then the month's moments in justified rows.
 * Ported from kinlore-mobile/src/components/timeline/timelineSections.ts. Pure functions.
 */
import { justifiedRows } from 'justified-rows';
import { i18n } from '../i18n';
import { momentAgeLabel, momentDateMs, monthKey, monthTitle, type KidDates, type MomentDates } from './date';

/** The gap between tiles, below each row and around the grid, in px. */
export const GRID_GAP = 2;
/** Story, growth and milestone cards are drawn 3:4. */
export const CARD_ASPECT = 3 / 4;
/** More would make thumbnails too small to recognize a face. */
export const MAX_PER_ROW = 4;
/** A panorama or a very tall image beyond these is cropped, so it cannot become a thin strip. */
export const MIN_ASPECT = 0.5;
export const MAX_ASPECT = 2.5;

/** The row height the layout aims for: half the width, at most 300 px. */
export const targetRowHeight = (width: number): number => Math.min(300, Math.round(width / 2));

/** The width the rows fill: the viewport width minus the gap on each side. */
export const rowWidth = (viewportWidth: number): number => Math.max(0, viewportWidth - 2 * GRID_GAP);

/** width / height of a photo or a video; 1 (square) when the size is unknown. */
export const mediaAspect = (width?: number | null, height?: number | null): number =>
    width && height && width > 0 && height > 0 ? width / height : 1;

/** The moment fields the grid needs. */
export type GridMoment = MomentDates & { id: string; width?: number | null; height?: number | null };

/** The tile shape of a moment: its media aspect for a photo or a video (also when the type is missing), else 3:4. */
export const tileAspect = (moment: GridMoment): number =>
    !moment.moment_type || moment.moment_type === 'photo' || moment.moment_type === 'video' ? mediaAspect(moment.width, moment.height) : CARD_ASPECT;

/** Timeline order: display date newest first, then id (as the app's query). Use with Array.prototype.sort. */
export const compareMoments = (a: GridMoment, b: GridMoment): number =>
    momentDateMs(b) - momentDateMs(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export type MonthRow = {
    type: 'month';
    /** "m-2025-01": stable, unique in the list. */
    key: string;
    /** "January 2025". */
    label: string;
    /** The kid's age in this month, oldest – newest; null unless exactly one kid has a label. */
    ageLabel: string | null;
    /** The newest item's date in ms. */
    firstDateMs: number;
};

/** One justified row: every tile is `height` px tall; `widths[i]` belongs to `items[i]`. */
export type TilesRow<T> = { type: 'tiles'; key: string; items: T[]; widths: number[]; height: number };

export type TimelineRow<T> = MonthRow | TilesRow<T>;

const ageRange = (kids: KidDates[], newest: number, oldest: number): string | null => {
    const [kid] = kids;
    if (kids.length !== 1 || !kid) return null;
    const to = momentAgeLabel(kid, newest);
    const from = momentAgeLabel(kid, oldest);
    if (from === null || to === null || from === to) return to ?? from;
    return i18n.t('age.range', { from, to });
};

/**
 * Builds the rows for `moments` in timeline order (newest first), laid out to fill `width` px (see rowWidth).
 * `kids` are the selected kids: a month header shows the age range only when exactly one is selected.
 */
export const timelineRows = <T extends GridMoment>(moments: T[], width: number, kids: KidDates[]): TimelineRow<T>[] => {
    const rows: TimelineRow<T>[] = [];
    const layout = {
        containerWidth: width,
        spacing: GRID_GAP,
        targetRowHeight: targetRowHeight(width),
        maxPerRow: MAX_PER_ROW,
        minAspect: MIN_ASPECT,
        maxAspect: MAX_ASPECT,
    };
    const dates = moments.map(momentDateMs);
    const keys = dates.map(monthKey);
    const seen = new Set<string>();
    let start = 0;
    while (start < moments.length) {
        const key = keys[start]!;
        seen.add(key);
        let end = start + 1;
        // Near a daylight-saving change an item can come back after a later month. It joins the current month,
        // so a month header never repeats.
        while (end < moments.length && (keys[end] === key || seen.has(keys[end]!))) end++;
        const firstDateMs = dates[start]!;
        rows.push({ type: 'month', key, label: monthTitle(firstDateMs), ageLabel: ageRange(kids, firstDateMs, dates[end - 1]!), firstDateMs });
        // Each month is laid out on its own, so a new moment re-flows only its own month. Rows are keyed by position.
        const month = moments.slice(start, end);
        justifiedRows(month.map((moment) => ({ aspectRatio: tileAspect(moment) })), layout).forEach((boxes, n) => {
            rows.push({
                type: 'tiles',
                key: `${key}-r${n}`,
                items: boxes.map((box) => month[box.index]!),
                widths: boxes.map((box) => box.width),
                height: boxes[0]?.height ?? 0,
            });
        });
        start = end;
    }
    return rows;
};
