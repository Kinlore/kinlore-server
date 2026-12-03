import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, fileUrl, getMoments } from '../api';

afterEach(() => vi.unstubAllGlobals());

const stubFetch = (status: number, body: unknown) => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
};

describe('api client', () => {
    it('sends the moment filters as the server expects, with the cookie', async () => {
        const meta = { current_page: 2, last_page: 3, per_page: 100, total: 250 };
        const fetchMock = stubFetch(200, { success: true, data: [], meta });
        const result = await getMoments({ kidIds: ['a', 'b'], types: ['photo', 'video'], liked: true, page: 2, perPage: 100 });
        expect(result.meta).toEqual(meta);
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('/web/api/v1/moments?kid_ids=a%2Cb&moment_type=photo%2Cvideo&liked=true&page=2&per_page=100');
        expect(init.credentials).toBe('same-origin');
        expect(init.headers).toEqual({ Accept: 'application/json' });
    });

    it('sends the browser to the sign-in page on 401', async () => {
        stubFetch(401, { message: 'Unauthenticated.' });
        const assign = vi.fn();
        vi.stubGlobal('window', { location: { assign } });
        await expect(getMoments()).rejects.toBeInstanceOf(ApiError);
        expect(assign).toHaveBeenCalledWith('/login');
    });

    it('throws the server message on other errors', async () => {
        stubFetch(403, { success: false, message: 'Forbidden' });
        await expect(getMoments()).rejects.toMatchObject({ status: 403, message: 'Forbidden' });
    });

    it('builds file URLs, with the download flag for originals', () => {
        expect(fileUrl('m1', 'thumbnail')).toBe('/web/api/v1/moments/m1/file/thumbnail');
        expect(fileUrl('m1', 'original', { download: true })).toBe('/web/api/v1/moments/m1/file/original?download=1');
    });
});
