// Test helpers for the timeline screens: kids, moments, and the browser parts jsdom lacks.
import { vi } from 'vitest';
import type { Kid, Moment } from '../../api';

export const kid = (id: string, name: string, extra: Partial<Kid> = {}): Kid => ({
    id,
    user_id: 1,
    name,
    date_of_birth: '2024-01-01',
    due_date: null,
    avatar_color: '#5FA3C7',
    age: 0,
    age_months: 0,
    is_expecting: false,
    age_detailed: null,
    moments_count: 0,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...extra,
});

export const moment = (id: string, kidId: string, exifDate: string, extra: Partial<Moment> = {}): Moment => ({
    id,
    kid_id: kidId,
    user_id: 1,
    uploader_name: 'Sam',
    moment_type: 'photo',
    milestone_id: null,
    title: null,
    description: null,
    file_size: null,
    file_size_formatted: null,
    mime_type: 'image/jpeg',
    original_filename: null,
    device_asset_id: null,
    exif_date: exifDate,
    display_date: exifDate,
    latitude: null,
    longitude: null,
    has_location: false,
    orientation: null,
    width: 400,
    height: 300,
    camera_make: null,
    camera_model: null,
    duration: null,
    video_status: null,
    height_cm: null,
    weight_kg: null,
    head_circumference_cm: null,
    likes_count: 0,
    comments_count: 0,
    is_liked: false,
    created_at: exifDate,
    updated_at: exifDate,
    ...extra,
});

/** The IntersectionObservers made so far, to call their callbacks by hand. */
export const observers: { callback: IntersectionObserverCallback; elements: Element[] }[] = [];

/** Stubs IntersectionObserver, ResizeObserver, the modal dialog and a 400 px wide layout. */
export const stubBrowser = () => {
    observers.length = 0;
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            private entry: { callback: IntersectionObserverCallback; elements: Element[] };
            constructor(callback: IntersectionObserverCallback) {
                this.entry = { callback, elements: [] };
                observers.push(this.entry);
            }
            observe(element: Element) {
                this.entry.elements.push(element);
            }
            unobserve(element: Element) {
                this.entry.elements = this.entry.elements.filter((e) => e !== element);
            }
            disconnect() {
                this.entry.elements = [];
            }
        },
    );
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 404 });
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
    };
};

/** Tells the observers that watch `element` that it is fully visible. */
export const showElement = (element: Element) => {
    for (const { callback, elements } of observers) {
        if (!elements.includes(element)) continue;
        const entry = { target: element, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry;
        callback([entry], {} as IntersectionObserver);
    }
};
