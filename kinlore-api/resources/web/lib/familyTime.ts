/**
 * The family date helper (D15): the one place that knows the family time zone and the current time.
 * Every family date (today, month keys, look-back, ages, date texts) goes through it, so a switch from the browser zone
 * to a server or admin zone is a change here only. ESLint forbids new Date(), Date.now(), DateTime.now() and the
 * DateTime parsers in every other module.
 */
import { DateTime, IANAZone } from 'luxon';
import { page } from './page';

let zoneOverride: string | null = null;

/** Tests only: use this IANA zone instead of the page setting; null goes back to the page setting. */
export const setFamilyZoneOverride = (zone: string | null): void => {
    zoneOverride = zone;
};

const browserZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The family IANA time zone: the browser's zone in mode 'browser', else the page's zone (the browser's when missing or invalid). */
export const familyZone = (): string => {
    if (zoneOverride) return zoneOverride;
    const { mode, zone } = page().time;
    return mode !== 'browser' && zone && IANAZone.isValidZone(zone) ? zone : browserZone();
};

/** The current instant in the family zone. */
export const familyNow = (): DateTime => DateTime.now().setZone(familyZone());

/** Today's family date as 'YYYY-MM-DD' (the look-back date). */
export const familyToday = (): string => familyNow().toISODate() ?? '';

/**
 * An instant (ms since the epoch, or an ISO string from the API) in the family zone.
 * A date-only ISO string ('2024-03-10', a child's birth date) gives the family midnight of that calendar day.
 */
export const toFamilyDateTime = (msOrIso: number | string): DateTime =>
    typeof msOrIso === 'number' ? DateTime.fromMillis(msOrIso, { zone: familyZone() }) : DateTime.fromISO(msOrIso, { zone: familyZone() });

/** The calendar day of an ISO instant as 'YYYY-MM-DD' in UTC, the server's day for kid and milestone dates. */
export const utcCalendarDay = (ms: number): string => DateTime.fromMillis(ms, { zone: 'utc' }).toISODate() ?? '';

/** Whole calendar days from a 'YYYY-MM-DD' day to another one (positive when `to` is later). */
export const calendarDaysBetween = (from: string, to: string): number =>
    Math.round(DateTime.fromISO(to, { zone: 'utc' }).diff(DateTime.fromISO(from, { zone: 'utc' }), 'days').days);
