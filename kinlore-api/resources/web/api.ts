/**
 * The read-only API client: GET requests on the page's apiBase (/web/api/v1) with the session cookie.
 * A 401 (session ended) sends the browser to the sign-in page. Other failures throw an ApiError.
 * Shapes follow the server: ApiResponse, Moment::toArray, Kid::toArray, AuthService::getUserInfo.
 */
import { familyToday } from './lib/familyTime';
import { page } from './lib/page';

// ---------- Types ----------

export type MomentType = 'photo' | 'video' | 'story' | 'milestone' | 'growth';
export type VideoStatus = 'processing' | 'ready' | 'failed';
export type Role = 'admin' | 'partner' | 'family';
export type FileType = 'thumbnail' | 'medium' | 'original';

export type Permissions = { add_content: boolean; comment: boolean; like: boolean; download: boolean };

/** GET /auth/me */
export type Me = {
    id: number;
    name: string;
    email: string;
    role: Role;
    is_admin: boolean;
    permissions: Permissions;
    created_at: string | null;
    email_verified_at: string | null;
    kids_count: number;
    moments_count: number;
    my_moments_count: number;
    storage_used: string;
    storage_bytes_used: number;
    storage_bytes_available: number;
};

/** A child. Dates are calendar days ('YYYY-MM-DD'). */
export type Kid = {
    id: string;
    user_id: number | null;
    name: string;
    date_of_birth: string | null;
    due_date: string | null;
    /** A hex colour, e.g. '#D4664E'. */
    avatar_color: string;
    age: number | null;
    age_months: number | null;
    is_expecting: boolean;
    age_detailed: string | null;
    moments_count: number;
    created_at: string;
    updated_at: string;
};

/** A moment. Times are ISO 8601 strings with an offset. */
export type Moment = {
    id: string;
    kid_id: string;
    user_id: number | null;
    uploader_name: string | null;
    moment_type: MomentType;
    milestone_id: string | null;
    title: string | null;
    description: string | null;
    file_size: number | null;
    file_size_formatted: string | null;
    mime_type: string | null;
    original_filename: string | null;
    device_asset_id: string | null;
    exif_date: string | null;
    display_date: string | null;
    latitude: number | null;
    longitude: number | null;
    has_location: boolean;
    orientation: string | number | null;
    /** Pixel size as displayed; null when unknown and for story, growth and milestone. */
    width: number | null;
    height: number | null;
    camera_make: string | null;
    camera_model: string | null;
    /** Video length in seconds. */
    duration: number | null;
    video_status: VideoStatus | null;
    height_cm: number | null;
    weight_kg: number | null;
    head_circumference_cm: number | null;
    likes_count: number;
    comments_count: number;
    is_liked: boolean;
    created_at: string;
    updated_at: string;
};

export type PageMeta = { current_page: number; last_page: number; per_page: number; total: number };

/** One page of moments. */
export type MomentPage = { data: Moment[]; meta: PageMeta };

/** A comment on a moment (read-only on the web). */
export type Comment = {
    id: number;
    moment_id: string;
    user_id: number;
    type: 'comment';
    content: string;
    /** Only id and name: family members see names, not email addresses. */
    user: { id: number; name: string } | null;
    created_at: string;
    updated_at: string;
};

/** GET /lookback */
export type Lookback = {
    /** Newest year first; `date` is 'YYYY-MM-DD'; at most 10 photo, video and story moments per year. */
    on_this_day: { years_ago: number; date: string; moments: Moment[] }[];
    then_and_now: { kid_id: string; kid_name: string; then: Moment; now: Moment }[];
};

/** GET /moments/{id}/playback: a signed HLS link, valid 6 hours. */
export type Playback = { hls_url: string; expires_at: string };

export type MomentQuery = {
    /** The selected kids. Empty or missing: every kid. */
    kidIds?: string[];
    /** Empty or missing: every type. */
    types?: MomentType[];
    /** true: only the moments the user liked. */
    liked?: boolean;
    page?: number;
    /** At most 100 (the server's limit). */
    perPage?: number;
};

/** A failed request: the HTTP status (0 for a network error) and the server's message when there is one. */
export class ApiError extends Error {
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

// ---------- Requests ----------

type Envelope<T> = { success: boolean; data?: T; meta?: PageMeta; message?: string };

const url = (path: string, query?: Record<string, string | number | undefined>): string => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) if (value !== undefined && value !== '') params.set(key, String(value));
    const search = params.toString();
    return `${page().apiBase}${path}${search ? `?${search}` : ''}`;
};

const get = async <T>(path: string, query?: Record<string, string | number | undefined>): Promise<Envelope<T>> => {
    let response: Response;
    try {
        response = await fetch(url(path, query), { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    } catch (error) {
        throw new ApiError(0, error instanceof Error ? error.message : String(error));
    }
    if (response.status === 401) {
        window.location.assign(page().loginUrl);
        throw new ApiError(401, 'Unauthenticated');
    }
    const body = (await response.json().catch(() => null)) as Envelope<T> | null;
    if (!response.ok || !body?.success) throw new ApiError(response.status, body?.message ?? response.statusText);
    return body;
};

const data = async <T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> => (await get<T>(path, query)).data as T;

const id = (value: string): string => encodeURIComponent(value);

/** The signed-in member, with role and permissions (permissions.download shows the download button). */
export const getMe = (): Promise<Me> => data<Me>('/auth/me');

/** Every child of the family. */
export const getKids = (): Promise<Kid[]> => data<Kid[]>('/kids');

/** One page of moments, newest first, filtered by kids, types and likes. */
export const getMoments = async ({ kidIds, types, liked, page: pageNumber, perPage }: MomentQuery = {}): Promise<MomentPage> => {
    const body = await get<Moment[]>('/moments', {
        kid_ids: kidIds?.join(','),
        moment_type: types?.join(','),
        liked: liked ? 'true' : undefined,
        page: pageNumber,
        per_page: perPage,
    });
    return { data: body.data ?? [], meta: body.meta ?? { current_page: 1, last_page: 1, per_page: body.data?.length ?? 0, total: body.data?.length ?? 0 } };
};

/** One moment (for a moment link that is not on a loaded page). */
export const getMoment = (momentId: string): Promise<Moment> => data<Moment>(`/moments/${id(momentId)}`);

/** The comments of a moment, oldest first. */
export const getComments = (momentId: string): Promise<Comment[]> => data<Comment[]>(`/moments/${id(momentId)}/comments`);

/** "On this day" and "Then and now" for a family date ('YYYY-MM-DD', default: the family's today). */
export const getLookback = (date: string = familyToday()): Promise<Lookback> => data<Lookback>('/lookback', { date });

/** A fresh signed HLS link for a ready video. Ask again each time the video page opens. */
export const getPlayback = (momentId: string): Promise<Playback> => data<Playback>(`/moments/${id(momentId)}/playback`);

/** The URL of a moment file for <img>, <video poster> or a download link. `download` asks for the original file name. */
export const fileUrl = (momentId: string, type: FileType, options: { download?: boolean } = {}): string =>
    url(`/moments/${id(momentId)}/file/${type}`, { download: options.download ? 1 : undefined });
