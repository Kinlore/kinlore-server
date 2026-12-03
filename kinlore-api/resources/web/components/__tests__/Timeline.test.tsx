// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../i18n';
import { setFamilyZoneOverride } from '../../lib/familyTime';
import { Timeline } from '../Timeline';
import { kid, moment, showElement, stubBrowser } from './setup';

const ava = kid('a', 'Ava', { date_of_birth: '2024-01-01' });
const ben = kid('b', 'Ben', { date_of_birth: '2023-01-01', avatar_color: '#D0A03B' });
const moments = [
    moment('m1', 'a', '2024-03-10T12:00:00Z', { likes_count: 2, is_liked: true, title: 'Beach' }),
    moment('m2', 'a', '2024-02-15T12:00:00Z'),
    moment('m3', 'b', '2024-02-14T12:00:00Z', { moment_type: 'video', duration: 65, width: 1920, height: 1080 }),
];

const props = {
    moments,
    kids: [ava],
    loading: false,
    failed: false,
    filtered: false,
    hasMore: false,
    loadingMore: false,
    moreFailed: false,
    topOffset: 0,
    onOpen: vi.fn(),
    onLoadMore: vi.fn(),
    onShowAll: vi.fn(),
    onRetry: vi.fn(),
};

const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
    fireEvent.scroll(window);
};

beforeEach(() => {
    stubBrowser();
    setFamilyZoneOverride('UTC');
    scrollTo(0);
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    setFamilyZoneOverride(null);
});

const rowOf = (tileName: RegExp) => screen.getByRole('button', { name: tileName }).parentElement!;

describe('Timeline', () => {
    it('groups by month with the age range of the one shown child', () => {
        render(<Timeline {...props} />);
        expect(screen.getByRole('heading', { name: 'March 2024' })).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'February 2024' })).toBeTruthy();
        expect(screen.getByText('1m, 13d – 1m, 14d')).toBeTruthy();
    });

    it('labels tiles for screen readers and gives each tile its size before the image loads', () => {
        render(<Timeline {...props} />);
        const tile = screen.getByRole('button', { name: 'Photo, Beach, 2 likes, 0 comments, liked by you' });
        expect(tile.style.width).not.toBe('');
        expect(tile.style.height).not.toBe('');
        const image = tile.querySelector('img')!;
        expect(image.getAttribute('loading')).toBe('lazy');
        expect(image.getAttribute('decoding')).toBe('async');
        expect(image.getAttribute('src')).toBe('/web/api/v1/moments/m1/file/thumbnail');
        expect(screen.getByText('1:05')).toBeTruthy();
    });

    it('names the child and shows a badge on each tile when several children are shown', () => {
        render(<Timeline {...props} kids={[ava, ben]} />);
        expect(screen.getByRole('button', { name: /^Ben, Video,/ })).toBeTruthy();
        expect(screen.getByRole('button', { name: /^Ava, Photo, Beach/ }).textContent).toContain('A');
        // No age range in the month header with several children.
        expect(screen.queryByText(/1m, 13d/)).toBeNull();
    });

    it('opens the viewer with the moment id', () => {
        render(<Timeline {...props} />);
        fireEvent.click(screen.getByRole('button', { name: /Beach/ }));
        expect(props.onOpen).toHaveBeenCalledWith('m1');
    });

    it('the age pill shows after 50 px with the age at the first visible row, and hides only at the top', () => {
        render(<Timeline {...props} />);
        const pill = () => screen.getByTestId('age-pill');
        // At the top: the newest moment, pill hidden.
        act(() => scrollTo(0));
        expect(screen.getByTestId('age-pill-age').textContent).toBe('2m, 9d');
        expect(pill().dataset.shown).toBe('false');
        act(() => scrollTo(30));
        expect(pill().dataset.shown).toBe('false');

        act(() => scrollTo(120));
        act(() => showElement(rowOf(/^Photo, 0 likes/)));
        expect(pill().dataset.shown).toBe('true');
        expect(screen.getByTestId('age-pill-age').textContent).toBe('1m, 14d');
        expect(pill().className).toContain('pointer-events-none');

        act(() => scrollTo(30));
        expect(pill().dataset.shown).toBe('true');
        act(() => scrollTo(0));
        expect(pill().dataset.shown).toBe('false');
        // At the top: the newest moment.
        expect(screen.getByTestId('age-pill-age').textContent).toBe('2m, 9d');
    });

    it('asks for the next page when the end comes near', () => {
        const onLoadMore = vi.fn();
        const { container } = render(<Timeline {...props} hasMore onLoadMore={onLoadMore} />);
        const sentinel = container.querySelector('section > div:last-child')!;
        act(() => showElement(sentinel));
        expect(onLoadMore).toHaveBeenCalled();
    });

    it('shows the skeleton before the first page', () => {
        render(<Timeline {...props} loading />);
        expect(screen.getByRole('status').textContent).toContain('Loading memories');
    });

    it('offers Try again when the timeline cannot load', () => {
        const onRetry = vi.fn();
        render(<Timeline {...props} failed onRetry={onRetry} />);
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetry).toHaveBeenCalled();
    });
});
