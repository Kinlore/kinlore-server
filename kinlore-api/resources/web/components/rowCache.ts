import type { Kid, Moment } from '../api';
import { momentDateMs, monthKey } from '../lib/date';
import { rowWidth, timelineRows, type TimelineRow } from '../lib/timelineSections';

// lib/date reads each date with Luxon in the family zone, about 0.05 ms per call: too slow to repeat for thousands of
// moments on every page. Each moment object is read once; a refresh brings new objects and reads them again.
const dates = new WeakMap<Moment, number>();
const months = new WeakMap<Moment, string>();

/** momentDateMs, read once per moment object. */
export const cachedDateMs = (moment: Moment): number => {
    let ms = dates.get(moment);
    if (ms === undefined) dates.set(moment, (ms = momentDateMs(moment)));
    return ms;
};

/** monthKey of the moment's date, read once per moment object. */
export const cachedMonthKey = (moment: Moment): string => {
    let key = months.get(moment);
    if (key === undefined) months.set(moment, (key = monthKey(cachedDateMs(moment))));
    return key;
};

type MonthLayout = { width: number; kids: Kid[]; members: Moment[]; rows: TimelineRow<Moment>[] };
const layouts = new WeakMap<Moment, MonthLayout>();

/**
 * lib/timelineSections timelineRows, laid out per month and kept while the month, the width and the children stay the same,
 * so a new page lays out only the months it touches. `moments` must be in timeline order (useMoments sorts by the same dates),
 * so each month is one run. `width` is the viewport width (see rowWidth).
 * A width change or a refresh lays out every month again; lib/date caches momentDateMs and monthKey, so that stays fast.
 */
export const cachedTimelineRows = (moments: Moment[], width: number, kids: Kid[]): TimelineRow<Moment>[] => {
    const result: TimelineRow<Moment>[] = [];
    for (let start = 0; start < moments.length; ) {
        const key = cachedMonthKey(moments[start]!);
        let end = start + 1;
        while (end < moments.length && cachedMonthKey(moments[end]!) === key) end++;
        const members = moments.slice(start, end);
        const hit = layouts.get(members[0]!);
        const same = hit && hit.width === width && hit.kids === kids && hit.members.length === members.length && hit.members.every((m, i) => m === members[i]);
        if (hit && same) result.push(...hit.rows);
        else {
            const rows = timelineRows(members, rowWidth(width), kids);
            layouts.set(members[0]!, { width, kids, members, rows });
            result.push(...rows);
        }
        start = end;
    }
    return result;
};
