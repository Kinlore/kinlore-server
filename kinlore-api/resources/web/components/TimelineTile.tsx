import { BookOpen, Heart, MessageCircle, Play, Ruler, Trophy } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { fileUrl, type Moment } from '../api';
import { i18n } from '../i18n';
import { formatDuration } from '../lib/date';
import { milestoneById, milestoneImageUrl } from '../lib/milestones';
import { KidAvatar } from './KidAvatar';

export type KidBadge = { name: string; color: string };

type Props = {
    moment: Moment;
    width: number;
    height: number;
    /** With several children shown: the child's initial at the top right. */
    kidBadge?: KidBadge;
    onOpen: (momentId: string) => void;
};

const number = (value: number): string => value.toLocaleString(i18n.language);

/** The screen-reader label of a tile: "Ava, Photo, Beach day, 2 likes, 0 comments, liked by you". Port of describeItem. */
const useTileLabel = (moment: Moment, kidName?: string): string => {
    const { t } = useTranslation();
    const type = {
        photo: t('tile.type.photo'),
        video: t('tile.type.video'),
        story: t('tile.type.story'),
        milestone: t('tile.type.milestone'),
        growth: t('tile.type.growth'),
    }[moment.moment_type] ?? t('tile.type.memory');
    const text = moment.title || moment.description || (moment.milestone_id ? milestoneById(moment.milestone_id)?.title : null);
    return [
        kidName,
        type,
        text,
        moment.video_status === 'processing' ? t('tile.processingLabel') : null,
        t('tile.likes', { count: moment.likes_count }),
        t('tile.comments', { count: moment.comments_count }),
        moment.is_liked ? t('tile.likedByYou') : null,
    ]
        .filter(Boolean)
        .join(t('tile.labelSeparator'));
};

const Thumbnail = ({ src, alt }: { src: string; alt: string }) => (
    <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
);

const VideoPill = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const status = moment.video_status === 'processing' ? t('tile.processing') : moment.video_status === 'failed' ? t('tile.failed') : null;
    if (!status && moment.duration == null) return null;
    return (
        <span className="absolute bottom-1.5 left-1.5 flex max-w-[70%] items-center gap-[3px] rounded-pill bg-media-canvas/60 px-1.5 py-0.5 text-micro text-on-media tabular-nums">
            {!status && <Play size={10} fill="currentColor" className="shrink-0" />}
            <span className="truncate">{status ?? formatDuration(moment.duration!)}</span>
        </span>
    );
};

const MilestoneCard = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const art = moment.milestone_id ? milestoneImageUrl(moment.milestone_id) : undefined;
    const title = (moment.milestone_id && milestoneById(moment.milestone_id)?.title) || moment.title || t('tile.type.milestone');
    return (
        <div className="relative flex size-full flex-col items-center gap-1 bg-milestone-surface p-2.5 pb-6">
            <span className="pointer-events-none absolute inset-1.5 border border-milestone-accent/60" />
            <span className="mt-1 flex min-h-0 flex-1 items-center justify-center self-stretch">
                {art ? (
                    <img src={art} alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-contain" />
                ) : (
                    <Trophy size={32} className="text-milestone-accent" />
                )}
            </span>
            <span className="line-clamp-2 text-center text-title3">{title}</span>
        </div>
    );
};

const StoryCard = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    return (
        <div className="flex size-full flex-col gap-1 bg-story-surface p-2.5 text-left">
            <BookOpen size={14} className="shrink-0 text-story-accent" />
            {moment.title && <span className="line-clamp-2 text-title3">{moment.title}</span>}
            <span className={`text-subhead text-text-secondary ${moment.title ? 'line-clamp-3' : 'line-clamp-5'}`}>{moment.description || t('tile.type.story')}</span>
        </div>
    );
};

const GrowthCard = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const values = [
        moment.height_cm != null ? { value: moment.height_cm, unit: t('tile.unitCm') } : null,
        moment.weight_kg != null ? { value: moment.weight_kg, unit: t('tile.unitKg') } : null,
        moment.head_circumference_cm != null ? { value: moment.head_circumference_cm, unit: t('tile.unitCmHead') } : null,
    ].filter((v) => v !== null);
    return (
        <div className="flex size-full flex-col justify-center gap-1 bg-growth-surface p-2.5 text-left">
            <Ruler size={14} className="shrink-0 text-growth-accent" />
            {values.length === 0 ? (
                <span className="text-title3">{t('tile.type.growth')}</span>
            ) : (
                values.map((v) => (
                    <span key={v.unit} className="flex items-baseline gap-[3px]">
                        <span className="text-title3 tabular-nums">{number(v.value)}</span>
                        <span className="text-caption text-text-secondary">{v.unit}</span>
                    </span>
                ))
            )}
        </div>
    );
};

const Counts = ({ moment, onMedia }: { moment: Moment; onMedia: boolean }) => {
    const { likes_count: likes, comments_count: comments } = moment;
    if (likes <= 0 && comments <= 0) return null;
    const color = onMedia ? 'text-on-media' : 'text-text-secondary';
    return (
        <span
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 px-2 pb-1.5 text-micro tabular-nums ${color} ${
                onMedia ? 'bg-linear-to-b from-media-canvas/0 to-media-canvas/50 pt-6' : ''
            }`}
        >
            {likes > 0 && (
                <span className="flex items-center gap-[3px]">
                    <Heart size={12} className={moment.is_liked ? 'text-error' : ''} fill={moment.is_liked ? 'currentColor' : 'none'} />
                    {number(likes)}
                </span>
            )}
            {comments > 0 && (
                <span className="flex items-center gap-[3px]">
                    <MessageCircle size={12} />
                    {number(comments)}
                </span>
            )}
        </span>
    );
};

const TileBase = ({ moment, width, height, kidBadge, onOpen }: Props) => {
    const { t } = useTranslation();
    const label = useTileLabel(moment, kidBadge?.name);
    const type = moment.moment_type;
    const onMedia = type === 'photo' || type === 'video';
    let body: ReactNode;
    if (type === 'growth') body = <GrowthCard moment={moment} />;
    else if (type === 'story') body = <StoryCard moment={moment} />;
    else if (type === 'milestone') body = <MilestoneCard moment={moment} />;
    else if (type === 'video') {
        // The server makes the thumbnail while processing; the status in the address loads it again once it is ready.
        const src = `${fileUrl(moment.id, 'thumbnail')}${moment.video_status ? `?status=${moment.video_status}` : ''}`;
        body = (
            <>
                <Thumbnail src={src} alt={label} />
                <VideoPill moment={moment} />
            </>
        );
    } else body = <Thumbnail src={fileUrl(moment.id, 'thumbnail')} alt={label} />;

    return (
        <button
            type="button"
            aria-label={label}
            aria-description={t('tile.openHint')}
            onClick={() => onOpen(moment.id)}
            // Square corners: with 2 px gaps, rounded corners cut notches where tiles meet. The focus ring sits inside the tile.
            className="relative block shrink-0 overflow-hidden bg-surface-subtle p-0 text-text-primary focus-visible:outline-offset-[-3px]"
            style={{ width, height }}
        >
            {body}
            <Counts moment={moment} onMedia={onMedia} />
            {kidBadge && <KidAvatar name={kidBadge.name} color={kidBadge.color} size={20} textClass="text-micro" ring="badge" className="absolute top-1.5 right-1.5" />}
        </button>
    );
};

/** One tile of the grid at its final size. Re-renders only when its moment, size or badge changes. Port of TimelineItems.tsx. */
export const TimelineTile = memo(TileBase);
