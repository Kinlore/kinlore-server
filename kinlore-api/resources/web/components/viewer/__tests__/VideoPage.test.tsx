// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlayback } from '../../../api';
import { VideoPage } from '../VideoPage';
import { moment } from './fixtures';

const hls = vi.hoisted(() => {
    const instances: { loadSource: (url: string) => void; attachMedia: (media: HTMLMediaElement) => void; destroy: () => void; fire: (data: object) => void }[] = [];
    class FakeHls {
        static isSupported = () => true;
        static Events = { ERROR: 'hlsError' };
        static ErrorTypes = { NETWORK_ERROR: 'networkError' };
        listener: ((event: string, data: object) => void) | null = null;
        loadSource = vi.fn();
        attachMedia = vi.fn();
        destroy = vi.fn();
        on = (_event: string, listener: (event: string, data: object) => void) => {
            this.listener = listener;
        };
        fire = (data: object) => this.listener?.('hlsError', data);
        constructor() {
            instances.push(this);
        }
    }
    return { FakeHls, instances };
});

vi.mock('hls.js', () => ({ default: hls.FakeHls }));
vi.mock('../../../api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../../../api')>()),
    getPlayback: vi.fn(),
}));

const video = moment('v1', { moment_type: 'video', video_status: 'ready', duration: 65 });
const URL_1 = 'https://example.test/v1/master.m3u8?signature=1';

beforeEach(() => {
    hls.instances.length = 0;
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.mocked(getPlayback).mockResolvedValue({ hls_url: URL_1, expires_at: '2025-01-15T16:00:00+00:00' });
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const show = (m = video) => render(<VideoPage moment={m} onToggleChrome={() => {}} controlsSlot={null} />);

describe('VideoPage', () => {
    it('uses hls.js when the browser cannot play HLS itself, and destroys it on unmount', async () => {
        vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
        const { container, unmount } = show();
        await waitFor(() => expect(hls.instances).toHaveLength(1));
        expect(getPlayback).toHaveBeenCalledWith('v1');
        const instance = hls.instances[0]!;
        expect(instance.loadSource).toHaveBeenCalledWith(URL_1);
        expect(instance.attachMedia).toHaveBeenCalledWith(container.querySelector('video'));
        unmount();
        expect(instance.destroy).toHaveBeenCalled();
    });

    it('plays HLS natively in Safari, without hls.js', async () => {
        vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('maybe');
        const { container } = show();
        await waitFor(() => expect(container.querySelector('video')?.getAttribute('src')).toBe(URL_1));
        expect(hls.instances).toHaveLength(0);
        expect(container.querySelector('video')?.getAttribute('poster')).toBe('/web/api/v1/moments/v1/file/medium');
    });

    it('asks for a new link once after a fatal network error, then offers Try again', async () => {
        const user = userEvent.setup();
        vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
        show();
        await waitFor(() => expect(hls.instances).toHaveLength(1));
        act(() => hls.instances[0]!.fire({ fatal: true, type: 'networkError' }));
        await waitFor(() => expect(hls.instances).toHaveLength(2));
        expect(getPlayback).toHaveBeenCalledTimes(2);
        act(() => hls.instances[1]!.fire({ fatal: true, type: 'networkError' }));
        expect(await screen.findByText('Could not play this video.')).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(getPlayback).toHaveBeenCalledTimes(3));
    });

    it('shows the processing and failed states without asking for a link', () => {
        show(moment('p', { moment_type: 'video', video_status: 'processing' }));
        expect(screen.getByText('Processing your video…')).toBeTruthy();
        expect(screen.getByText('It will be ready in a few minutes.')).toBeTruthy();
        cleanup();
        show(moment('f', { moment_type: 'video', video_status: 'failed' }));
        expect(screen.getByText('This video could not be processed.')).toBeTruthy();
        expect(getPlayback).not.toHaveBeenCalled();
    });

    it('offers Try again when the link cannot be loaded', async () => {
        vi.mocked(getPlayback).mockRejectedValueOnce(new Error('offline'));
        show();
        expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy();
    });
});
