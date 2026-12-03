import { Ruler, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getComments, type Comment, type Kid, type Moment } from '../../api';
import { growthSummary, mediumDate, momentDateMs, relativeTime } from '../../lib/date';

type Load = { state: 'loading' } | { state: 'ready'; comments: Comment[] } | { state: 'error' };

/** "Ada Lovelace" → "AL", "ada" → "A", "" → "?" (MomentDetailSheet.tsx). */
export const initials = (name?: string | null): string => {
    const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
    const first = words[0];
    if (!first) return '?';
    const last = words.length > 1 ? words[words.length - 1] : undefined;
    return (first.charAt(0) + (last?.charAt(0) ?? '')).toUpperCase();
};

const CommentRow = ({ comment }: { comment: Comment }) => {
    const { t } = useTranslation();
    return (
        <li className="flex gap-3 py-3">
            <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-caption text-text-secondary">
                {initials(comment.user?.name)}
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-callout">{comment.user?.name || t('details.unknownUser')}</p>
                <p className="break-words whitespace-pre-line select-text">{comment.content}</p>
                <p className="text-caption text-text-secondary">{relativeTime(comment.created_at)}</p>
            </div>
        </li>
    );
};

/**
 * The read-only details of a moment, from MomentDetailSheet.tsx: child, date, uploader, caption, growth values and
 * the comments (loading, error with "Try again", empty). Nothing can be edited and there is no comment field.
 * A panel at the right on wide screens, a sheet at the bottom on narrow ones.
 */
export const DetailsPanel = ({ moment, kids, onClose }: { moment: Moment; kids: Kid[]; onClose: () => void }) => {
    const { t } = useTranslation();
    const [attempt, setAttempt] = useState(0);
    const [load, setLoad] = useState<Load & { id: string; attempt: number }>({ state: 'loading', id: moment.id, attempt });
    const closeRef = useRef<HTMLButtonElement>(null);
    const kid = kids.find((k) => k.id === moment.kid_id);

    useEffect(() => {
        let active = true;
        getComments(moment.id).then(
            (comments) => active && setLoad({ state: 'ready', comments, id: moment.id, attempt }),
            () => active && setLoad({ state: 'error', id: moment.id, attempt }),
        );
        return () => {
            active = false;
        };
    }, [moment.id, attempt]);

    useEffect(() => closeRef.current?.focus(), []);

    // A result for another moment or an older try is still loading for this one.
    const current: Load = load.id === moment.id && load.attempt === attempt ? load : { state: 'loading' };
    const comments = current.state === 'ready' ? current.comments : [];
    const count = Math.max(comments.length, moment.comments_count);

    return (
        <section
            aria-label={t('details.label')}
            className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-sheet bg-surface text-text-primary shadow-lg sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[400px] sm:rounded-none"
        >
            <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-2">
                <h2 className="flex-1 text-headline">{t('details.label')}</h2>
                <button
                    ref={closeRef}
                    type="button"
                    onClick={onClose}
                    aria-label={t('details.close')}
                    className="inline-flex size-11 items-center justify-center rounded-full hover:bg-surface-pressed focus-visible:outline-2 focus-visible:outline-primary"
                >
                    <X size={22} aria-hidden />
                </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
                <div className="flex flex-wrap items-center gap-2">
                    {kid && (
                        <span className="inline-flex items-center gap-2 rounded-pill bg-surface-subtle px-3 py-1.5 text-callout">
                            <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: kid.avatar_color }} />
                            {kid.name}
                        </span>
                    )}
                    <span className="inline-flex items-center rounded-pill bg-surface-subtle px-3 py-1.5 text-callout">
                        <span className="sr-only">{t('details.date')}</span>
                        {mediumDate(momentDateMs(moment))}
                    </span>
                </div>
                {moment.uploader_name ? <p className="mt-3 text-caption text-text-secondary">{t('details.addedBy', { name: moment.uploader_name })}</p> : null}
                {moment.description ? <p className="mt-3 whitespace-pre-line select-text">{moment.description}</p> : null}
                {moment.moment_type === 'growth' && (
                    <p className="mt-3 flex items-center gap-2 rounded-lg bg-growth-surface p-3 text-body-medium">
                        <Ruler size={18} className="shrink-0 text-growth-accent" aria-hidden />
                        {growthSummary(moment)}
                    </p>
                )}

                <h3 className="mt-6 text-title3">{count === 0 ? t('details.comments') : t('details.commentsCount', { count })}</h3>
                {current.state === 'loading' && (
                    <div role="status" aria-label={t('details.loadingComments')} className="mt-2 space-y-4 motion-safe:animate-pulse">
                        {[0, 1, 2].map((row) => (
                            <div key={row} aria-hidden className="flex gap-3">
                                <span className="size-9 rounded-full bg-surface-subtle" />
                                <span className="h-12 flex-1 rounded-md bg-surface-subtle" />
                            </div>
                        ))}
                    </div>
                )}
                {current.state === 'error' && (
                    <div role="alert" className="mt-2 flex items-center gap-3">
                        <p className="flex-1 text-text-secondary">{t('details.loadError')}</p>
                        <button
                            type="button"
                            onClick={() => setAttempt((n) => n + 1)}
                            className="min-h-11 rounded-pill border border-border px-4 text-callout hover:bg-surface-pressed focus-visible:outline-2 focus-visible:outline-primary"
                        >
                            {t('common.tryAgain')}
                        </button>
                    </div>
                )}
                {current.state === 'ready' &&
                    (comments.length === 0 ? (
                        <p className="mt-2 text-text-secondary">{t('details.empty')}</p>
                    ) : (
                        <ul className="divide-y divide-border-subtle">
                            {comments.map((comment) => (
                                <CommentRow key={comment.id} comment={comment} />
                            ))}
                        </ul>
                    ))}
            </div>
        </section>
    );
};
