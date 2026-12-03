// T2.2: the month grouping and the rows.
import { afterEach, describe, expect, it } from 'vitest';
import { setFamilyZoneOverride } from '../familyTime';
import { CARD_ASPECT, compareMoments, GRID_GAP, rowWidth, targetRowHeight, tileAspect, timelineRows, type MonthRow, type TilesRow } from '../timelineSections';

type M = { id: string; moment_type: string; exif_date: string | null; created_at: string; width?: number; height?: number };
const photo = (id: string, iso: string, width = 4000, height = 3000): M => ({ id, moment_type: 'photo', exif_date: iso, created_at: iso, width, height });
const months = (rows: ReturnType<typeof timelineRows<M>>) => rows.filter((r): r is MonthRow => r.type === 'month');
const tiles = (rows: ReturnType<typeof timelineRows<M>>) => rows.filter((r): r is TilesRow<M> => r.type === 'tiles');

afterEach(() => setFamilyZoneOverride(null));

describe('timeline rows (T2.2)', () => {
    it('sorts by display date, newest first, then by id', () => {
        const list = [photo('b', '2025-01-01T10:00:00Z'), photo('c', '2025-02-01T10:00:00Z'), photo('a', '2025-01-01T10:00:00Z')];
        expect(list.sort(compareMoments).map((m) => m.id)).toEqual(['c', 'a', 'b']);
    });

    it('gives one header per month, in order, with the month title', () => {
        setFamilyZoneOverride('Europe/Paris');
        const rows = timelineRows([photo('1', '2025-03-20T10:00:00Z'), photo('2', '2025-03-02T10:00:00Z'), photo('3', '2025-01-05T10:00:00Z')], 400, []);
        expect(months(rows).map((r) => [r.key, r.label])).toEqual([
            ['m-2025-03', 'March 2025'],
            ['m-2025-01', 'January 2025'],
        ]);
        expect(rows[0]?.type).toBe('month');
        expect(tiles(rows).flatMap((r) => r.items.map((m) => m.id))).toEqual(['1', '2', '3']);
    });

    it('shows the age range, oldest – newest, with one child only', () => {
        setFamilyZoneOverride('Europe/Paris');
        const list = [photo('1', '2024-03-15T10:00:00Z'), photo('2', '2024-03-01T10:00:00Z')];
        const kid = { date_of_birth: '2024-01-10' };
        expect(months(timelineRows(list, 400, [kid]))[0]?.ageLabel).toBe('1m, 20d – 2m, 5d');
        expect(months(timelineRows(list, 400, [kid, { date_of_birth: '2022-01-01' }]))[0]?.ageLabel).toBeNull();
        expect(months(timelineRows([list[0]!], 400, [kid]))[0]?.ageLabel).toBe('2m, 5d');
        expect(months(timelineRows(list, 400, [{ date_of_birth: null }]))[0]?.ageLabel).toBeNull();
    });

    it('keeps one month together across a change to and from summer time', () => {
        setFamilyZoneOverride('America/Los_Angeles');
        // Summer time starts on March 9, 2025, and ends on November 2, 2025, in Los Angeles.
        const spring = [photo('1', '2025-03-31T23:30:00-07:00'), photo('2', '2025-03-09T12:00:00-07:00'), photo('3', '2025-03-01T00:30:00-08:00')];
        expect(months(timelineRows(spring, 400, [])).map((r) => r.label)).toEqual(['March 2025']);
        const autumn = [photo('1', '2025-11-30T23:00:00-08:00'), photo('2', '2025-11-01T00:15:00-07:00')];
        expect(months(timelineRows(autumn, 400, [])).map((r) => r.label)).toEqual(['November 2025']);
    });

    it('never repeats a month header when an item comes back after a later month', () => {
        setFamilyZoneOverride('Europe/Paris');
        const list = [photo('1', '2025-04-02T10:00:00Z'), photo('2', '2025-03-31T10:00:00Z'), photo('3', '2025-04-01T10:00:00Z')];
        const rows = timelineRows(list, 400, []);
        expect(months(rows).map((r) => r.key)).toEqual(['m-2025-04', 'm-2025-03']);
        expect(tiles(rows).flatMap((r) => r.items.map((m) => m.id))).toEqual(['1', '2', '3']);
    });

    it('lays out justified rows with the app settings', () => {
        setFamilyZoneOverride('Europe/Paris');
        const width = rowWidth(404);
        expect(width).toBe(400);
        expect(targetRowHeight(400)).toBe(200);
        expect(targetRowHeight(1400)).toBe(300);
        const list = Array.from({ length: 9 }, (_, i) => photo(String(i), `2025-03-${String(20 - i).padStart(2, '0')}T10:00:00Z`, 1000, 3000));
        const rows = tiles(timelineRows(list, width, []));
        for (const row of rows) expect(row.items.length).toBeLessThanOrEqual(4);
        // Every full row fills the width with 2 px gaps.
        const full = rows.slice(0, -1);
        for (const row of full) expect(row.widths.reduce((a, b) => a + b, 0) + GRID_GAP * (row.widths.length - 1)).toBe(width);
    });

    it('draws photos and videos at their aspect and cards at 3:4', () => {
        expect(tileAspect({ ...photo('1', '2025-01-01T00:00:00Z', 4000, 3000) })).toBeCloseTo(4 / 3);
        expect(tileAspect({ ...photo('1', '2025-01-01T00:00:00Z', 0, 0) })).toBe(1);
        expect(tileAspect({ id: '1', moment_type: 'story', exif_date: null, created_at: '2025-01-01T00:00:00Z' })).toBe(CARD_ASPECT);
    });
});
