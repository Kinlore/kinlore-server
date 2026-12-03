import { ChevronLeft, Download, Heart, Info, MessageCircle } from 'lucide-react';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { fileUrl, type Kid, type Moment } from '../../api';
import { avatarTextColor } from '../../lib/color';
import { mediumDate, momentAgeLabel, momentDateMs } from '../../lib/date';

/** `media`: a photo or video on the dark canvas; `paper`: a story, growth or milestone card. */
export type ChromeTone = 'media' | 'paper';

/** A child's initial in the child's colour, with the text colour that contrasts more. */
export const KidDot = ({ kid, size }: { kid: Kid; size: 16 | 20 }) => (
    <span
        aria-hidden
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${size === 16 ? 'size-4 text-[10px]' : 'size-5 text-micro'}`}
        style={{ backgroundColor: kid.avatar_color, color: avatarTextColor(kid.avatar_color) }}
    >
        {kid.name.charAt(0).toUpperCase()}
    </span>
);

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2';

/** A 44 px round button, or a pill, in the tone of the page. */
const controlClass = (tone: ChromeTone, shape: 'round' | 'pill') =>
    [
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-pill transition-transform duration-100 active:scale-97 motion-reduce:transition-none',
        focusRing,
        shape === 'pill' ? 'px-2' : '',
        tone === 'media'
            ? `text-on-media focus-visible:outline-on-media ${shape === 'round' ? 'bg-media-canvas/55 backdrop-blur-md' : 'hover:bg-on-media/12'}`
            : `text-text-primary focus-visible:outline-primary ${shape === 'round' ? 'border border-border-subtle bg-surface' : 'hover:bg-surface-pressed'}`,
    ].join(' ');

type Props = {
    moment: Moment;
    tone: ChromeTone;
    /** The bars show (a click on a photo or video hides them; cards always show them). */
    visible: boolean;
    /** The details panel is open: the bottom bar hides. */
    hideBottom: boolean;
    kids: Kid[];
    shownKidIds: string[];
    canDownload: boolean;
    onBack: () => void;
    onOpenDetails: () => void;
    /** The slot for the video's time bar, at the top of the bottom bar. */
    controlsSlotRef: Ref<HTMLDivElement>;
};

/** Top bar (back, date, child) and bottom bar (caption, ages, uploader, counts, details, download), from MomentChromeOverlay.tsx. */
export const ViewerChrome = ({ moment, tone, visible, hideBottom, kids, shownKidIds, canDownload, onBack, onOpenDetails, controlsSlotRef }: Props) => {
    const { t } = useTranslation();
    const media = tone === 'media';
    const bottomShown = visible && !hideBottom;
    const momentKid = kids.find((kid) => kid.id === moment.kid_id);
    const atMs = momentDateMs(moment);
    const dateLabel = mediumDate(atMs);
    const ages = kids
        .filter((kid) => shownKidIds.includes(kid.id))
        .flatMap((kid) => {
            const age = momentAgeLabel(kid, atMs);
            return age ? [{ kid, age }] : [];
        });
    const sub = media ? 'text-on-media' : 'text-text-secondary';
    const fade = 'transition-opacity duration-200 ease-out motion-reduce:transition-none';
    const downloadable = canDownload && (moment.moment_type === 'photo' || moment.moment_type === 'video');

    return (
        <>
            <div inert={!visible} className={`absolute inset-x-0 top-0 ${fade} ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
                {media && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[104px] bg-linear-to-b from-media-canvas/60 to-media-canvas/0" />}
                <div className="relative flex h-16 items-center gap-2 px-2">
                    <button type="button" onClick={onBack} aria-label={t('viewer.back')} className={controlClass(tone, 'round')}>
                        <ChevronLeft size={24} aria-hidden />
                    </button>
                    <div
                        className="flex min-w-0 flex-1 flex-col gap-0.5"
                        role="group"
                        aria-label={momentKid ? t('viewer.dateAndKid', { date: dateLabel, name: momentKid.name }) : dateLabel}
                    >
                        <span aria-hidden className={`truncate text-headline ${media ? 'text-on-media' : 'text-text-primary'}`}>
                            {dateLabel}
                        </span>
                        {momentKid && (
                            <span aria-hidden className="flex min-w-0 items-center gap-1">
                                <KidDot kid={momentKid} size={16} />
                                <span className={`truncate text-caption ${sub}`}>{momentKid.name}</span>
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <div inert={!bottomShown} className={`absolute inset-x-0 bottom-0 ${fade} ${bottomShown ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
                {media && <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 bottom-0 bg-linear-to-b from-media-canvas/0 to-media-canvas/75" />}
                <div className="relative mx-auto flex max-w-3xl flex-col gap-2 px-4 pb-[max(8px,env(safe-area-inset-bottom))]">
                    <div ref={controlsSlotRef} />
                    {media && !!moment.description && (
                        <button
                            type="button"
                            onClick={onOpenDetails}
                            aria-label={t('viewer.caption', { caption: moment.description })}
                            className={`rounded-md text-left text-body text-on-media focus-visible:outline-on-media ${focusRing}`}
                        >
                            <span className="line-clamp-3">{moment.description}</span>
                        </button>
                    )}
                    {ages.length > 0 && (
                        <ul className="flex flex-wrap gap-1">
                            {ages.map(({ kid, age }) => (
                                <li
                                    key={kid.id}
                                    aria-label={t('agePill.segment', { name: kid.name, age })}
                                    className={`flex items-center gap-1 rounded-pill py-1 pr-2.5 pl-1 ${media ? 'bg-media-canvas/55' : 'border border-border-subtle bg-surface'}`}
                                >
                                    <KidDot kid={kid} size={20} />
                                    <span aria-hidden className={`text-caption tabular-nums ${sub}`}>
                                        {age}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    {!!moment.uploader_name && (
                        <p className={`truncate text-caption ${sub} ${media ? 'opacity-80' : ''}`}>{t('viewer.addedBy', { name: moment.uploader_name })}</p>
                    )}
                    <div className={`-mx-2 flex items-center ${media ? 'text-on-media' : 'text-text-primary'}`}>
                        {moment.likes_count > 0 && (
                            <span className="inline-flex min-h-11 items-center gap-1 px-2 text-callout tabular-nums">
                                <Heart
                                    size={22}
                                    aria-hidden
                                    className={moment.is_liked ? 'text-error' : ''}
                                    fill={moment.is_liked ? 'currentColor' : 'none'}
                                />
                                {t('viewer.likes', { count: moment.likes_count })}
                            </span>
                        )}
                        {moment.comments_count > 0 && (
                            <button type="button" onClick={onOpenDetails} className={`${controlClass(tone, 'pill')} text-callout tabular-nums`}>
                                <MessageCircle size={22} aria-hidden />
                                {t('viewer.comments', { count: moment.comments_count })}
                            </button>
                        )}
                        <span className="flex-1" />
                        {downloadable && (
                            <a
                                href={fileUrl(moment.id, 'original', { download: true })}
                                download
                                aria-label={t('viewer.downloadLabel')}
                                className={`${controlClass(tone, 'pill')} text-callout`}
                            >
                                <Download size={22} aria-hidden />
                                {t('viewer.download')}
                            </a>
                        )}
                        <button type="button" onClick={onOpenDetails} aria-label={t('viewer.info')} className={controlClass(tone, 'pill')}>
                            <Info size={22} aria-hidden />
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};
