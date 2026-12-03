// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../../api';
import { App } from '../../App';
import '../../i18n';
import { ACTIVE_KID_STORAGE_KEY } from '../../lib/kidSelection';
import { kid, moment, stubBrowser } from './setup';

vi.mock('../../api', async (original) => ({
    ...(await original<typeof import('../../api')>()),
    getMe: vi.fn(),
    getKids: vi.fn(),
    getMoments: vi.fn(),
    getLookback: vi.fn(),
}));

const kids = [kid('a', 'Ava'), kid('b', 'Ben'), kid('c', 'Cleo')];
const page = (data: api.Moment[]): api.MomentPage => ({ data, meta: { current_page: 1, last_page: 1, per_page: 100, total: data.length } });

beforeEach(() => {
    stubBrowser();
    localStorage.clear();
    vi.mocked(api.getMe).mockResolvedValue({ id: 1, name: 'Sam', permissions: { download: true } } as api.Me);
    vi.mocked(api.getKids).mockResolvedValue(kids);
    vi.mocked(api.getMoments).mockResolvedValue(page([moment('m1', 'a', '2024-03-10T12:00:00Z')]));
    vi.mocked(api.getLookback).mockResolvedValue({ on_this_day: [], then_and_now: [] });
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const header = () => within(screen.getByRole('banner'));
const switchButton = () => header().getByRole('button', { name: /^Switch child/ });

const pickSeveral = async (...names: string[]) => {
    await userEvent.click(switchButton());
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Select several' }));
    for (const name of names) await userEvent.click(dialog.getByRole('checkbox', { name: new RegExp(`^${name},`) }));
};

describe('App', () => {
    it('header title: one child, two children, three children', async () => {
        render(<App />);
        expect(await header().findByText('Ava')).toBeTruthy();
        await pickSeveral('Ben');
        expect(header().getByText('Ava & Ben')).toBeTruthy();
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('checkbox', { name: /^Cleo,/ }));
        expect(header().getByText('3 children')).toBeTruthy();
        expect(switchButton().getAttribute('aria-label')).toMatch(/^Switch child, current: 3 children, /);
    });

    it('loads the selected children, 100 per page, and the filter bar sends the type and liked filters', async () => {
        render(<App />);
        await screen.findByRole('button', { name: /^Photo, 0 likes/ });
        expect(api.getMoments).toHaveBeenLastCalledWith({ kidIds: ['a'], types: undefined, liked: false, page: 1, perPage: 100 });

        await userEvent.click(screen.getByRole('button', { name: 'Photos' }));
        expect(api.getMoments).toHaveBeenLastCalledWith({ kidIds: ['a'], types: ['photo'], liked: false, page: 1, perPage: 100 });
        expect(screen.getByRole('button', { name: 'Photos' }).getAttribute('aria-pressed')).toBe('true');

        await userEvent.click(screen.getByRole('button', { name: 'Liked by me' }));
        expect(api.getMoments).toHaveBeenLastCalledWith({ kidIds: ['a'], types: ['photo'], liked: true, page: 1, perPage: 100 });

        await pickSeveral('Cleo');
        expect(api.getMoments).toHaveBeenLastCalledWith({ kidIds: ['a', 'c'], types: ['photo'], liked: true, page: 1, perPage: 100 });
    });

    it('an empty family shows the welcome without filter chips', async () => {
        vi.mocked(api.getMoments).mockResolvedValue(page([]));
        render(<App />);
        expect(await screen.findByText('No memories yet')).toBeTruthy();
        expect(screen.getByText('When your family adds photos and stories, they will appear here.')).toBeTruthy();
        expect(screen.queryByRole('group', { name: 'Filter moments' })).toBeNull();
    });

    it('an empty filter result offers Show all', async () => {
        render(<App />);
        await screen.findByRole('button', { name: /^Photo, 0 likes/ });
        vi.mocked(api.getMoments).mockResolvedValueOnce(page([]));
        await userEvent.click(screen.getByRole('button', { name: 'Videos' }));
        expect(await screen.findByText('Nothing here yet')).toBeTruthy();
        expect(screen.getByText('No moments match this filter.')).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Show all' }));
        expect(await screen.findByRole('button', { name: /^Photo, 0 likes/ })).toBeTruthy();
        expect(api.getMoments).toHaveBeenLastCalledWith({ kidIds: ['a'], types: undefined, liked: false, page: 1, perPage: 100 });
    });

    it('starts on the saved child, and saves a new single choice', async () => {
        localStorage.setItem(ACTIVE_KID_STORAGE_KEY, 'b');
        render(<App />);
        expect(await header().findByText('Ben')).toBeTruthy();
        await userEvent.click(switchButton());
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('radio', { name: /^Cleo,/ }));
        expect(header().getByText('Cleo')).toBeTruthy();
        expect(localStorage.getItem(ACTIVE_KID_STORAGE_KEY)).toBe('c');
    });

    it('signs out with a POST form that carries the CSRF token', async () => {
        render(<App />);
        const button = await header().findByRole('button', { name: 'Sign out' });
        const form = button.closest('form')!;
        expect(form.getAttribute('method')).toBe('post');
        expect(form.getAttribute('action')).toBe('/logout');
        expect(form.querySelector('input[name="_token"]')).toBeTruthy();
    });

    it('Refresh, and a return to the tab after more than 5 minutes, load the timeline again', async () => {
        render(<App />);
        await screen.findByRole('button', { name: /^Photo, 0 likes/ });
        const calls = () => vi.mocked(api.getMoments).mock.calls.length;
        const before = calls();
        await userEvent.click(header().getByRole('button', { name: 'Refresh' }));
        await waitFor(() => expect(calls()).toBe(before + 1));
        expect(api.getLookback).toHaveBeenCalledTimes(2);

        const now = vi.spyOn(performance, 'now');
        const setHidden = (hidden: boolean, at: number) => {
            now.mockReturnValue(at);
            Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
            document.dispatchEvent(new Event('visibilitychange'));
        };
        setHidden(true, 0);
        setHidden(false, 60_000);
        expect(calls()).toBe(before + 1);
        setHidden(true, 100_000);
        setHidden(false, 100_000 + 5 * 60_000 + 1);
        await waitFor(() => expect(calls()).toBe(before + 2));
        now.mockRestore();
    });

    it('shows the look-back for the shown children only', async () => {
        vi.mocked(api.getLookback).mockResolvedValue({
            on_this_day: [{ years_ago: 1, date: '2025-03-10', moments: [moment('l1', 'a', '2025-03-10T12:00:00Z'), moment('l2', 'b', '2025-03-10T12:00:00Z')] }],
            then_and_now: [],
        });
        render(<App />);
        expect(await screen.findByText('On this day · 1 year ago')).toBeTruthy();
        await waitFor(() => expect(screen.getAllByRole('button', { name: /^Open moment from/ })).toHaveLength(1));
    });
});
