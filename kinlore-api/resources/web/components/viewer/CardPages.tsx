import { BookOpen, Ruler, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Moment } from '../../api';
import { milestoneById, milestoneImageUrl } from '../../lib/milestones';

/**
 * Story, growth and milestone pages: paper-tone cards, ported from MomentStoryCard, MomentGrowthCard and MomentMilestoneCard.
 * They show no date or age of their own: the top bar has the date, the bottom bar the ages.
 * The padding keeps the card clear of the bars (64 px top bar, 132 px bottom bar in the app).
 */
const CardScroll = ({ children }: { children: ReactNode }) => (
    <div data-viewer-scroll className="absolute inset-0 overflow-y-auto overscroll-contain bg-background [touch-action:pan-y]">
        <div className="flex min-h-full flex-col justify-center px-6 pt-16 pb-[132px]">{children}</div>
    </div>
);

const cardClass = 'mx-auto w-full max-w-[560px] rounded-[22px] border border-border-subtle shadow-md';

export const StoryPage = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const text = moment.description?.trim();
    return (
        <CardScroll>
            <article className={`${cardClass} bg-story-surface p-8 text-text-primary`}>
                <BookOpen size={18} className="text-story-accent" aria-hidden />
                {moment.title ? <h2 className="mt-6 text-title1">{moment.title}</h2> : null}
                <div aria-hidden className="mt-6 h-12 origin-top-left scale-200 text-display text-story-accent opacity-35">
                    {'“'}
                </div>
                {text ? (
                    <p className="text-body leading-[27px] whitespace-pre-line select-text">{text}</p>
                ) : (
                    <p className="text-body leading-[27px] text-text-secondary">{t('viewer.story.empty')}</p>
                )}
            </article>
        </CardScroll>
    );
};

export const GrowthPage = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const centimetres = t('viewer.growth.centimetres');
    const metrics = [
        moment.height_cm != null && { label: t('viewer.growth.height'), value: moment.height_cm, unit: 'cm', unitName: centimetres },
        moment.weight_kg != null && { label: t('viewer.growth.weight'), value: moment.weight_kg, unit: 'kg', unitName: t('viewer.growth.kilograms') },
        moment.head_circumference_cm != null && { label: t('viewer.growth.head'), value: moment.head_circumference_cm, unit: 'cm', unitName: centimetres },
    ].filter((metric) => metric !== false);

    return (
        <CardScroll>
            <article className={`${cardClass} bg-growth-surface p-8 text-text-primary`}>
                <div className="flex items-center gap-2">
                    <Ruler size={22} className="text-growth-accent" aria-hidden />
                    <h2 className="text-title2">{t('viewer.growth.title')}</h2>
                </div>
                {metrics.length > 0 ? (
                    <ul className="mt-6 flex flex-wrap gap-4">
                        {metrics.map((metric) => (
                            <li
                                key={metric.label}
                                aria-label={t('viewer.growth.metricLabel', { label: metric.label, value: metric.value, unitName: metric.unitName })}
                                className="grow basis-[40%] rounded-lg border border-border-subtle bg-surface p-4"
                            >
                                <span aria-hidden className="block text-caption text-text-secondary">
                                    {metric.label}
                                </span>
                                <span aria-hidden className="mt-1 flex flex-wrap items-baseline gap-1">
                                    <span className="text-display text-growth-accent tabular-nums">{metric.value}</span>
                                    <span className="text-callout text-text-secondary">{metric.unit}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="mt-6 text-text-secondary">{t('viewer.growth.empty')}</p>
                )}
                {moment.description ? (
                    <div className="mt-6">
                        <h3 className="text-caption text-text-secondary">{t('viewer.growth.notes')}</h3>
                        <p className="mt-1 whitespace-pre-line select-text">{moment.description}</p>
                    </div>
                ) : null}
            </article>
        </CardScroll>
    );
};

export const MilestonePage = ({ moment }: { moment: Moment }) => {
    const { t } = useTranslation();
    const id = moment.milestone_id ?? '';
    const image = milestoneImageUrl(id);
    const title = milestoneById(id)?.title || moment.title || t('viewer.milestone.fallback');

    return (
        <CardScroll>
            <article className={`${cardClass} border-2 border-milestone-accent/50 bg-milestone-surface p-2 text-text-primary`}>
                <div className="flex flex-col items-center rounded-[14px] border border-milestone-accent/30 px-6 py-8">
                    <div className="flex aspect-square w-3/5 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-surface shadow-sm">
                        {image ? (
                            <img src={image} alt="" className="h-[78%] w-[78%] object-contain" />
                        ) : (
                            <Trophy className="h-[45%] w-[45%] text-milestone-accent" strokeWidth={1.5} aria-hidden />
                        )}
                    </div>
                    <h2 className="mt-4 text-center text-title1">{title}</h2>
                    {moment.description ? (
                        <p className="mt-6 text-center whitespace-pre-line text-text-secondary select-text">{moment.description}</p>
                    ) : null}
                </div>
            </article>
        </CardScroll>
    );
};
