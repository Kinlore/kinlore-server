// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getComments, getMoment } from '../../../api';
import { Viewer, type ViewerProps } from '../Viewer';
import { kid, me, moment } from './fixtures';

vi.mock('../../../api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../../../api')>()),
    getMoment: vi.fn(),
    getComments: vi.fn(),
    getPlayback: vi.fn(() => new Promise(() => {})),
}));
vi.mock('hls.js', () => ({ default: class { static isSupported = () => true; } }));

const moments = [moment('a'), moment('b', { moment_type: 'video' }), moment('c', { moment_type: 'story', title: 'A story' })];

const show = (props: Partial<ViewerProps> = {}) => {
    const all: ViewerProps = { moments, startId: 'a', kids: [kid], shownKidIds: ['k1'], me: me(true), onMove: vi.fn(), onClose: vi.fn(), ...props };
    return { ...render(<Viewer {...all} />), props: all };
};

beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('Viewer', () => {
    it('is a modal dialog that takes the focus and gives it back on close', () => {
        const opener = document.createElement('button');
        document.body.append(opener);
        opener.focus();
        const { unmount } = show();
        const dialog = screen.getByRole('dialog', { name: 'Moment viewer' });
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(document.activeElement).toBe(dialog);
        expect(document.body.style.overflow).toBe('hidden');
        unmount();
        expect(document.activeElement).toBe(opener);
        expect(document.body.style.overflow).toBe('');
        opener.remove();
    });

    it('shows the download link for a photo when the member may download', () => {
        show();
        const link = screen.getByRole('link', { name: 'Download the original file' });
        expect(link.getAttribute('href')).toBe('/web/api/v1/moments/a/file/original?download=1');
        expect(link.hasAttribute('download')).toBe(true);
    });

    it('hides the download link without the download permission', () => {
        show({ me: me(false) });
        expect(screen.queryByRole('link', { name: 'Download the original file' })).toBeNull();
    });

    it('shows the download link for a video, not for a story', () => {
        show({ startId: 'b' });
        expect(screen.getByRole('link', { name: 'Download the original file' })).toBeTruthy();
        cleanup();
        show({ startId: 'c' });
        expect(screen.queryByRole('link', { name: 'Download the original file' })).toBeNull();
    });

    it('moves with the arrow keys and reports each move', async () => {
        const user = userEvent.setup();
        const { props } = show();
        await user.keyboard('{ArrowRight}');
        expect(props.onMove).toHaveBeenLastCalledWith('b');
        await user.keyboard('{ArrowRight}');
        expect(props.onMove).toHaveBeenLastCalledWith('c');
        expect(screen.getByRole('heading', { name: 'A story' })).toBeTruthy();
        await user.keyboard('{ArrowRight}'); // the last moment: nothing after it
        expect(props.onMove).toHaveBeenCalledTimes(2);
        await user.keyboard('{ArrowLeft}');
        expect(props.onMove).toHaveBeenLastCalledWith('b');
    });

    it('closes with Esc', async () => {
        const user = userEvent.setup();
        const { props } = show();
        await user.keyboard('{Escape}');
        expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it('keeps the focus inside with Tab', async () => {
        const user = userEvent.setup();
        show();
        for (let i = 0; i < 12; i++) {
            await user.tab();
            expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
        }
    });

    it('loads a moment that is not in the list and shows it alone', async () => {
        const user = userEvent.setup();
        vi.mocked(getMoment).mockResolvedValue(moment('old', { description: 'An older photo' }));
        const { props } = show({ startId: 'old' });
        expect(getMoment).toHaveBeenCalledWith('old');
        expect(await screen.findByRole('img', { name: 'An older photo' })).toBeTruthy();
        await user.keyboard('{ArrowRight}');
        expect(props.onMove).not.toHaveBeenCalled();
    });

    it('says when a linked moment does not exist, with a close button', async () => {
        const user = userEvent.setup();
        vi.mocked(getMoment).mockRejectedValue(new ApiError(404, 'Not found'));
        const { props } = show({ startId: 'gone' });
        expect(await screen.findByText('This moment could not be found.')).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Close' }));
        expect(props.onClose).toHaveBeenCalled();
    });

    it('opens the details with the comments, and Esc closes the details first', async () => {
        const user = userEvent.setup();
        vi.mocked(getComments).mockResolvedValue([
            { id: 1, moment_id: 'a', user_id: 2, type: 'comment', content: 'So cute', user: { id: 2, name: 'Grace Hopper' }, created_at: '2025-01-16T10:00:00+00:00', updated_at: '2025-01-16T10:00:00+00:00' },
        ]);
        const { props } = show({ moments: [moment('a', { comments_count: 1 })] });
        await user.click(screen.getByRole('button', { name: '1 comment' }));
        const panel = screen.getByRole('region', { name: 'Details' });
        expect(await screen.findByText('So cute')).toBeTruthy();
        expect(panel.textContent).toContain('Grace Hopper');
        expect(panel.textContent).toContain('GH');
        expect(screen.getByRole('heading', { name: '1 Comment' })).toBeTruthy();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('region', { name: 'Details' })).toBeNull();
        expect(props.onClose).not.toHaveBeenCalled();
    });

    it('shows the empty and error states of the comments, and tries again', async () => {
        const user = userEvent.setup();
        vi.mocked(getComments).mockRejectedValueOnce(new ApiError(500, 'Oops')).mockResolvedValueOnce([]);
        show();
        await user.click(screen.getByRole('button', { name: 'Details' }));
        expect(await screen.findByText('Could not load comments.')).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(await screen.findByText('No comments yet.')).toBeTruthy();
        expect(getComments).toHaveBeenCalledTimes(2);
    });

    it('shows no write action', () => {
        show({ moments: [moment('a', { likes_count: 2, is_liked: true, comments_count: 0 })] });
        expect(screen.getByText('2 likes')).toBeTruthy();
        const names = screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);
        expect(names.filter((name) => /like|delete|edit|more/i.test(name ?? ''))).toEqual([]);
    });

    it('opens on a new startId from the caller', async () => {
        const { rerender, props } = show();
        rerender(<Viewer {...props} startId="c" />);
        expect(await screen.findByRole('heading', { name: 'A story' })).toBeTruthy();
        await waitFor(() => expect(props.onMove).not.toHaveBeenCalled());
    });
});
