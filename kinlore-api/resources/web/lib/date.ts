/**
 * Date and age rules, ported from kinlore-mobile/src/utils/date.ts. The English results equal the app's texts.
 * Every word comes from i18next, and every date is read in the family zone (lib/familyTime.ts).
 * Kid dates are the API's calendar days ('YYYY-MM-DD'); moment dates are the API's ISO strings.
 */
import { DateTime } from 'luxon';
import { i18n } from '../i18n';
import { calendarDaysBetween, familyNow, familyZone, toFamilyDateTime, utcCalendarDay } from './familyTime';

// Luxon costs about 0.1 ms per moment; a timeline lays out thousands of moments again on every width change.
// The zone is part of the key, so a change of the family zone never reuses an old result.
const dateMsCache = new Map<string, number>();
const monthKeyCache = new Map<string, string>();

/** The kid fields the age labels need, as the API sends them. */
export type KidDates = { date_of_birth?: string | null; due_date?: string | null };

/** The moment fields that decide its display date, as the API sends them. */
export type MomentDates = { moment_type?: string | null; exif_date?: string | null; created_at: string };

const PREGNANCY_DAYS = 280; // 40 weeks
const DAY_MS = 86400000;

/**
 * When a moment is shown and aged, in ms: exif_date, else created_at. A milestone holds a calendar day
 * (UTC midnight, or the writer's local midnight from older apps), shown at the family midnight of that day.
 */
export const momentDateMs = (moment: MomentDates): number => {
    const key = `${familyZone()}|${moment.moment_type}|${moment.exif_date ?? ''}|${moment.created_at}`;
    let ms = dateMsCache.get(key);
    if (ms === undefined) {
        ms = computeMomentDateMs(moment);
        dateMsCache.set(key, ms);
    }
    return ms;
};

const computeMomentDateMs = (moment: MomentDates): number => {
    if (moment.moment_type === 'milestone' && moment.exif_date) {
        const nearestDay = Math.round(toFamilyDateTime(moment.exif_date).toMillis() / DAY_MS) * DAY_MS;
        return toFamilyDateTime(utcCalendarDay(nearestDay)).toMillis();
    }
    return toFamilyDateTime(moment.exif_date ?? moment.created_at).toMillis();
};

/** Whole days from the family day of `atMs` to the calendar day `day` (positive: the day is still ahead). */
const daysUntil = (day: string, atMs: number): number => calendarDaysBetween(toFamilyDateTime(atMs).toISODate() ?? '', day);

const isBorn = (kid: KidDates, atMs: number): kid is KidDates & { date_of_birth: string } =>
    kid.date_of_birth != null && daysUntil(kid.date_of_birth, atMs) <= 0;

/** Full years, months and days from the family midnight of the birth day to `atMs`; zeros before the birth. */
const ageParts = (birthDay: string, atMs: number) => {
    const birth = toFamilyDateTime(birthDay);
    const target = toFamilyDateTime(atMs);
    if (target < birth) return { years: 0, months: 0, days: 0 };
    const diff = target.diff(birth, ['years', 'months', 'days']);
    return { years: Math.floor(diff.years), months: Math.floor(diff.months), days: Math.floor(diff.days) };
};

const pregnancyLabel = (dueDate: string, atMs: number): string => {
    const weeks = Math.max(0, Math.floor((PREGNANCY_DAYS - daysUntil(dueDate, atMs)) / 7));
    return i18n.t('age.pregnant', { count: weeks });
};

/** Compact age: "newborn", "5d", "2m", "2m, 5d", "1y, 3m, 2d". */
const compactAge = (birthDay: string, atMs: number): string => {
    const { years, months, days } = ageParts(birthDay, atMs);
    if (years === 0 && months === 0) return days === 0 ? i18n.t('age.newborn') : i18n.t('age.compact.days', { n: days });
    const parts = [
        years > 0 ? i18n.t('age.compact.years', { n: years }) : null,
        months > 0 || years === 0 ? i18n.t('age.compact.months', { n: months }) : null,
        days > 0 ? i18n.t('age.compact.days', { n: days }) : null,
    ];
    return parts.filter((part) => part !== null).join(i18n.t('age.separator'));
};

/** Long age: "newborn", "2 months", "1 year", "1 year, 2 months". */
const longAge = (birthDay: string, atMs: number): string => {
    const { years, months } = ageParts(birthDay, atMs);
    if (years === 0 && months === 0) return i18n.t('age.newborn');
    const parts = [
        years > 0 ? i18n.t('age.long.years', { count: years }) : null,
        months > 0 ? i18n.t('age.long.months', { count: months }) : null,
    ];
    return parts.filter((part) => part !== null).join(i18n.t('age.separator'));
};

/**
 * Label for a moment taken at `atMs`: the compact age once born ("2m, 5d"), "N weeks pregnant" before the birth
 * when a due date is known, otherwise null.
 */
export const momentAgeLabel = (kid: KidDates, atMs: number): string | null => {
    if (isBorn(kid, atMs)) return compactAge(kid.date_of_birth, atMs);
    if (kid.due_date != null) return pregnancyLabel(kid.due_date, atMs);
    return null;
};

/** Long label for a kid at `atMs` (default: now): "1 year, 2 months", "28 weeks pregnant", or ''. */
export const kidAgeLabel = (kid: KidDates, atMs: number = familyNow().toMillis()): string => {
    if (isBorn(kid, atMs)) return longAge(kid.date_of_birth, atMs);
    return momentAgeLabel(kid, atMs) ?? '';
};

/** A moment, story, growth or comment date for display: "Jan 15, 2025". Takes ms or an ISO string. */
export const mediumDate = (at: number | string): string => toFamilyDateTime(at).toLocaleString(DateTime.DATE_MED);

/** A calendar day ('YYYY-MM-DD', the look-back date) in full: "January 15, 2025". */
export const fullDate = (day: string): string => toFamilyDateTime(day).toLocaleString(DateTime.DATE_FULL);

/** The month section title of a date in ms: "January 2025". */
export const monthTitle = (atMs: number): string => toFamilyDateTime(atMs).toLocaleString({ month: 'long', year: 'numeric' });

/** The family month of a date in ms, as a stable key: "m-2025-01". */
export const monthKey = (atMs: number): string => {
    const key = `${familyZone()}|${atMs}`;
    let month = monthKeyCache.get(key);
    if (month === undefined) {
        month = toFamilyDateTime(atMs).toFormat("'m-'yyyy-MM");
        monthKeyCache.set(key, month);
    }
    return month;
};

/** A video length or position in seconds: 42 → "0:42", 65 → "1:05", 3910 → "1:05:10". */
export const formatDuration = (seconds: number): string => {
    const total = Math.max(0, Math.round(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};

/** How long ago an ISO instant was, for comments: "3 days ago" (Luxon's relative time in the i18n language). */
export const relativeTime = (iso: string): string => toFamilyDateTime(iso).toRelative({ base: familyNow() }) ?? '';

/** The growth values of a moment: "75 cm · 9.2 kg · head 45 cm". Missing values are left out. */
export const growthSummary = (moment: { height_cm?: number | null; weight_kg?: number | null; head_circumference_cm?: number | null }): string =>
    [
        moment.height_cm != null ? i18n.t('growth.height', { value: moment.height_cm }) : null,
        moment.weight_kg != null ? i18n.t('growth.weight', { value: moment.weight_kg }) : null,
        moment.head_circumference_cm != null ? i18n.t('growth.head', { value: moment.head_circumference_cm }) : null,
    ]
        .filter((part) => part !== null)
        .join(i18n.t('growth.separator'));
