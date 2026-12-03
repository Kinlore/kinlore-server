// T2.1: the age labels. The expected texts were worked out by hand from kinlore-mobile/src/utils/date.ts
// (the app has no tests) and checked against that code run in the same zone. This table is the reference for both.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { setFamilyZoneOverride, toFamilyDateTime } from '../familyTime';
import { formatDuration, fullDate, growthSummary, kidAgeLabel, mediumDate, momentAgeLabel, momentDateMs, monthTitle, relativeTime } from '../date';

const at = (local: string) => toFamilyDateTime(local).toMillis();

beforeAll(() => setFamilyZoneOverride('Europe/Paris'));
afterAll(() => setFamilyZoneOverride(null));

// [birth date, due date, moment time in the family zone, compact label (moment), long label (header)]
const AGE_TABLE: [string | null, string | null, string, string | null, string][] = [
    ['2024-01-10', null, '2024-01-10T08:00', 'newborn', 'newborn'], // birth day
    ['2024-01-10', null, '2024-01-15T12:00', '5d', 'newborn'], // days only
    ['2024-01-10', null, '2024-02-10T09:00', '1m', '1 month'], // one month to the day
    ['2024-01-10', null, '2024-03-15T09:00', '2m, 5d', '2 months'], // months and days
    ['2023-01-10', null, '2024-01-10T09:00', '1y', '1 year'], // exact first birthday
    ['2022-11-08', null, '2024-02-10T09:00', '1y, 3m, 2d', '1 year, 3 months'], // years, months and days
    ['2021-06-01', null, '2024-06-03T09:00', '3y, 2d', '3 years'], // years and days, no months
    ['2022-05-03', null, '2024-06-03T09:00', '2y, 1m', '2 years, 1 month'], // years and one month
    ['2020-02-29', null, '2021-02-28T12:00', '1y', '1 year'], // leap day: the birthday is Feb 28
    ['2020-02-29', null, '2021-03-01T12:00', '1y, 1d', '1 year'], // leap day, the day after
    ['2020-02-29', null, '2024-02-29T12:00', '4y', '4 years'], // leap day in a leap year
    ['2024-03-01', null, '2024-03-31T23:30', '30d', 'newborn'], // across the spring clock change
    ['2023-10-29', null, '2023-11-28T12:00', '30d', 'newborn'], // across the autumn clock change
    ['2024-01-10', null, '2024-01-09T23:30', null, ''], // the evening before the birth, no due date
    [null, '2024-06-01', '2024-06-01T10:00', '40 weeks pregnant', '40 weeks pregnant'], // on the due date
    [null, '2024-06-01', '2024-05-25T10:00', '39 weeks pregnant', '39 weeks pregnant'], // 7 days before
    [null, '2024-06-01', '2024-05-26T10:00', '39 weeks pregnant', '39 weeks pregnant'], // 6 days before
    [null, '2024-06-01', '2023-09-02T10:00', '1 week pregnant', '1 week pregnant'], // singular
    [null, '2024-06-01', '2023-09-01T10:00', '0 weeks pregnant', '0 weeks pregnant'], // 274 days before
    [null, '2024-06-01', '2023-06-01T10:00', '0 weeks pregnant', '0 weeks pregnant'], // more than 280 days before
    [null, '2024-06-01', '2024-06-10T10:00', '41 weeks pregnant', '41 weeks pregnant'], // after the due date, not born
    ['2024-06-05', '2024-06-01', '2024-05-01T10:00', '35 weeks pregnant', '35 weeks pregnant'], // birth date ahead: due date counts
    ['2024-05-20', '2024-06-01', '2024-05-20T00:00', 'newborn', 'newborn'], // born before the due date
    ['2024-06-05', null, '2024-05-01T10:00', null, ''], // before the birth, no due date
    [null, null, '2024-05-01T10:00', null, ''], // no dates
];

describe('age labels (T2.1)', () => {
    it.each(AGE_TABLE)('born %s, due %s, at %s → %s / %s', (birth, due, time, compact, long) => {
        const kid = { date_of_birth: birth, due_date: due };
        expect(momentAgeLabel(kid, at(time))).toBe(compact);
        expect(kidAgeLabel(kid, at(time))).toBe(long);
    });

    it('kidAgeLabel uses the family now by default', () => {
        vi.useFakeTimers({ now: Date.parse('2025-03-10T12:00:00Z') });
        expect(kidAgeLabel({ date_of_birth: '2024-01-10' })).toBe('1 year, 2 months');
        vi.useRealTimers();
    });
});

describe('moment dates and texts', () => {
    it('uses exif_date, else created_at', () => {
        expect(momentDateMs({ exif_date: '2024-05-01T10:00:00+00:00', created_at: '2024-06-01T10:00:00+00:00' })).toBe(Date.parse('2024-05-01T10:00:00Z'));
        expect(momentDateMs({ exif_date: null, created_at: '2024-06-01T10:00:00+00:00' })).toBe(Date.parse('2024-06-01T10:00:00Z'));
    });

    it('shows a milestone at the family midnight of its calendar day', () => {
        expect(momentDateMs({ moment_type: 'milestone', exif_date: '2024-05-01T00:00:00+00:00', created_at: '2024-06-01T00:00:00+00:00' })).toBe(at('2024-05-01T00:00'));
        // An older app wrote its local midnight (Paris, UTC+2): still May 1.
        expect(momentDateMs({ moment_type: 'milestone', exif_date: '2024-04-30T22:00:00+00:00', created_at: '2024-06-01T00:00:00+00:00' })).toBe(at('2024-05-01T00:00'));
    });

    it('formats dates, months, durations, growth and relative times in English', () => {
        expect(mediumDate('2025-01-15T10:00:00+01:00')).toBe('Jan 15, 2025');
        expect(fullDate('2025-01-15')).toBe('January 15, 2025');
        expect(monthTitle(at('2025-01-15T10:00'))).toBe('January 2025');
        expect(formatDuration(42)).toBe('0:42');
        expect(formatDuration(65)).toBe('1:05');
        expect(formatDuration(3910)).toBe('1:05:10');
        expect(growthSummary({ height_cm: 75, weight_kg: 9.2, head_circumference_cm: 45 })).toBe('75 cm · 9.2 kg · head 45 cm');
        expect(growthSummary({ weight_kg: 9.2 })).toBe('9.2 kg');
        vi.useFakeTimers({ now: Date.parse('2025-01-18T10:00:00Z') });
        expect(relativeTime('2025-01-15T10:00:00Z')).toBe('3 days ago');
        vi.useRealTimers();
    });
});
