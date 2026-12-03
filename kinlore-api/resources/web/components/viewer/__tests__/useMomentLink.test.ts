// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useMomentLink } from '../useMomentLink';

const search = () => window.location.search;

beforeEach(() => window.history.replaceState(null, '', '/timeline'));
afterEach(cleanup);

describe('useMomentLink', () => {
    it('reads the moment of the initial address', () => {
        window.history.replaceState(null, '', '/timeline?m=abc');
        const { result } = renderHook(() => useMomentLink());
        expect(result.current.momentId).toBe('abc');
    });

    it('opens with a new history entry, moves in place, and closes by going back', async () => {
        const { result } = renderHook(() => useMomentLink());
        const length = window.history.length;
        act(() => result.current.open('a'));
        expect(result.current.momentId).toBe('a');
        expect(search()).toBe('?m=a');
        expect(window.history.length).toBe(length + 1);

        act(() => result.current.move('b'));
        expect(search()).toBe('?m=b');
        expect(window.history.length).toBe(length + 1);

        act(() => result.current.close());
        expect(result.current.momentId).toBeNull();
        await waitFor(() => expect(search()).toBe(''));
    });

    it('closes a shared link in place (there is no entry of ours to go back to)', () => {
        window.history.replaceState(null, '', '/timeline?m=shared&x=1');
        const { result } = renderHook(() => useMomentLink());
        act(() => result.current.close());
        expect(result.current.momentId).toBeNull();
        expect(search()).toBe('?x=1');
    });

    it('follows the back and forward buttons', async () => {
        const { result } = renderHook(() => useMomentLink());
        act(() => result.current.open('a'));
        act(() => window.history.back());
        await waitFor(() => expect(result.current.momentId).toBeNull());
        act(() => window.history.forward());
        await waitFor(() => expect(result.current.momentId).toBe('a'));
    });
});
