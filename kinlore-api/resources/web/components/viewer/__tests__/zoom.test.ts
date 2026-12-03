import { describe, expect, it } from 'vitest';
import { clampPan, NO_ZOOM, zoomAround } from '../PhotoPage';

// A 1000 × 500 page and a 2:1 photo: the photo fills the page exactly at 1×.
const page = { width: 1000, height: 500 };

describe('photo zoom', () => {
    it('zooms around the focal point and keeps the photo inside its edges', () => {
        expect(zoomAround(NO_ZOOM, 2.5, 0, 0, page, 2)).toEqual({ scale: 2.5, x: 0, y: 0 });
        // The point 100 px right of the centre stays under the pointer.
        expect(zoomAround(NO_ZOOM, 2, 100, 0, page, 2)).toEqual({ scale: 2, x: -100, y: 0 });
        // A far corner zoom stops at the photo's edge: at 2× it can move 500 px and 250 px.
        expect(zoomAround(NO_ZOOM, 2, 2000, 2000, page, 2)).toEqual({ scale: 2, x: -500, y: -250 });
    });

    it('limits the scale to 1–4×', () => {
        expect(zoomAround(NO_ZOOM, 9, 0, 0, page, 2).scale).toBe(4);
        expect(zoomAround({ scale: 2, x: 300, y: 0 }, 0.2, 0, 0, page, 2)).toEqual({ scale: 1, x: 0, y: 0 });
    });

    it('a tall photo cannot move sideways until it is wider than the page', () => {
        // A 1:2 photo on the page is 250 × 500: at 2× it is 500 wide, still narrower than 1000.
        expect(clampPan({ scale: 2, x: 200, y: 900 }, page, 0.5)).toEqual({ scale: 2, x: 0, y: 250 });
    });
});
