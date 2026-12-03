// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../../api';
import { ALL_MOMENTS } from '../FilterBar';
import { PAGE_SIZE, REFRESH_PAGES, useMoments } from '../useMoments';
import { moment } from './setup';

vi.mock('../../api', async (importOriginal) => ({ ...(await importOriginal<typeof api>()), getMoments: vi.fn() }));

const LAST_PAGE = REFRESH_PAGES + 2;

/** Page n holds PAGE_SIZE moments, older on each page; `tag` marks which load a moment came from. */
const pageOf = (page: number, tag: string): api.MomentPage => ({
    data: Array.from({ length: PAGE_SIZE }, (_, i) => {
        const n = (page - 1) * PAGE_SIZE + i;
        const day = new Date(Date.UTC(2025, 0, 1) - n * 3_600_000).toISOString();
        return moment(`${tag}-${String(n).padStart(5, '0')}`, 'a', day);
    }),
    meta: { current_page: page, last_page: LAST_PAGE, per_page: PAGE_SIZE, total: LAST_PAGE * PAGE_SIZE },
});

describe('useMoments refresh', () => {
    beforeEach(() => vi.mocked(api.getMoments).mockReset());

    it('loads at most REFRESH_PAGES pages again and keeps the older loaded moments', async () => {
        vi.mocked(api.getMoments).mockImplementation(async ({ page = 1 } = {}) => pageOf(page, 'old'));
        const { result } = renderHook(() => useMoments(['a'], ALL_MOMENTS));
        await waitFor(() => expect(result.current.moments).toHaveLength(PAGE_SIZE));
        for (let page = 2; page <= LAST_PAGE; page++) {
            act(() => result.current.loadMore());
            await waitFor(() => expect(result.current.moments).toHaveLength(page * PAGE_SIZE));
        }

        vi.mocked(api.getMoments).mockClear();
        vi.mocked(api.getMoments).mockImplementation(async ({ page = 1 } = {}) => pageOf(page, 'new'));
        act(() => result.current.refresh());
        await waitFor(() => expect(result.current.refreshing).toBe(false));

        const pages = vi.mocked(api.getMoments).mock.calls.map(([query]) => query?.page);
        expect(pages.sort((x = 0, y = 0) => x - y)).toEqual(Array.from({ length: REFRESH_PAGES }, (_, i) => i + 1));
        const ids = result.current.moments.map((m) => m.id);
        expect(ids).toHaveLength(LAST_PAGE * PAGE_SIZE);
        expect(ids.filter((id) => id.startsWith('new-'))).toHaveLength(REFRESH_PAGES * PAGE_SIZE);
        expect(ids.at(-1)).toBe(`old-${String(LAST_PAGE * PAGE_SIZE - 1).padStart(5, '0')}`);
    });
});
