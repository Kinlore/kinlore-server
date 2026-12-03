// T2.6: the family date helper. The same instant gives different family dates in two zones,
// and the month keys and the look-back date follow, with no other change.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLookback } from '../../api';
import { monthKey } from '../date';
import { familyNow, familyToday, familyZone, setFamilyZoneOverride, toFamilyDateTime } from '../familyTime';

// 20:00 UTC on Jan 31: Feb 1, 09:00 in Auckland; Jan 31, 12:00 in Los Angeles.
const INSTANT = Date.parse('2025-01-31T20:00:00Z');

afterEach(() => {
    setFamilyZoneOverride(null);
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const lookbackDateAsked = async (): Promise<string | null> => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, data: { on_this_day: [], then_and_now: [] } })));
    vi.stubGlobal('fetch', fetchMock);
    await getLookback();
    const calls = fetchMock.mock.calls as unknown as [string][];
    return new URL(calls[0]![0], 'https://family.example').searchParams.get('date');
};

describe('family date helper (T2.6)', () => {
    it.each([
        ['Pacific/Auckland', '2025-02-01', 'm-2025-02'],
        ['America/Los_Angeles', '2025-01-31', 'm-2025-01'],
    ])('in %s: today %s, month %s, look-back on today', async (zone, today, month) => {
        vi.useFakeTimers({ now: INSTANT, toFake: ['Date'] });
        setFamilyZoneOverride(zone);
        expect(familyZone()).toBe(zone);
        expect(familyNow().toMillis()).toBe(INSTANT);
        expect(familyToday()).toBe(today);
        expect(monthKey(INSTANT)).toBe(month);
        expect(await lookbackDateAsked()).toBe(today);
    });

    it('reads a calendar day as the family midnight', () => {
        setFamilyZoneOverride('Pacific/Auckland');
        expect(toFamilyDateTime('2025-02-01').toISO()).toBe('2025-02-01T00:00:00.000+13:00');
    });

    it('takes the zone from the page in server mode, and the browser zone in browser mode', () => {
        const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
        vi.stubGlobal('window', { __KINLORE__: { time: { mode: 'server', zone: 'Pacific/Auckland' } } });
        expect(familyZone()).toBe('Pacific/Auckland');
        vi.stubGlobal('window', { __KINLORE__: { time: { mode: 'server', zone: 'Not/AZone' } } });
        expect(familyZone()).toBe(browser);
        vi.stubGlobal('window', { __KINLORE__: { time: { mode: 'browser', zone: 'Pacific/Auckland' } } });
        expect(familyZone()).toBe(browser);
    });
});
