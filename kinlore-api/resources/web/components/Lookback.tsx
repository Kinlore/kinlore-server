import { BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fileUrl, getLookback, type Kid, type Lookback as LookbackData, type Moment } from '../api';
import { fullDate, mediumDate, momentAgeLabel, momentDateMs } from '../lib/date';

type Props = {
    /** The ids of the shown children: only their moments appear. */
    kidIds: string[];
    /** The one shown child: "Then and now" captions show its age at each photo. */
    kid?: Kid;
    /** Changes on Refresh, so the card loads again (the family date may have changed). */
    version: number;
    /** Opens `momentId` in the viewer; `row` is the list to move through. */
    onOpen: (row: Moment[], momentId: string) => void;
};

const frame = 'overflow-hidden rounded-md border border-border-subtle bg-surface-subtle shadow-sm';

/** "On this day" and "Then and now" at the top of the timeline. Renders nothing while loading, when empty or on error. Port of LookbackCard.tsx. */
export const Lookback = ({ kidIds, kid, version, onOpen }: Props) => {
    const { t } = useTranslation();
    const [data, setData] = useState<LookbackData | null>(null);

    useEffect(() => {
        let active = true;
        getLookback()
            .then((result) => active && setData(result))
            .catch(() => active && setData(null)); // a server error hides the card
        return () => {
            active = false;
        };
    }, [version]);

    if (!data) return null;
    const years = data.on_this_day
        .map((year) => ({ ...year, moments: year.moments.filter((m) => kidIds.includes(m.kid_id)) }))
        .filter((year) => year.moments.length > 0);
    const pairs = data.then_and_now.filter((pair) => kidIds.includes(pair.kid_id));
    if (years.length === 0 && pairs.length === 0) return null;

    const openLabel = (m: Moment) => t('lookback.openMoment', { date: mediumDate(momentDateMs(m)) });

    return (
        <section className="mx-4 my-2 flex flex-col gap-4">
            {years.map((year) => (
                <div key={year.date} className="flex flex-col gap-2">
                    <div>
                        <h2 className="text-title3">{t('lookback.onThisDay', { count: year.years_ago })}</h2>
                        <p className="text-subhead text-text-secondary">{fullDate(year.date)}</p>
                    </div>
                    <div className="flex gap-2 overflow-x-auto py-1 [scrollbar-width:none]">
                        {year.moments.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => onOpen(year.moments, m.id)}
                                aria-label={openLabel(m)}
                                className={`${frame} size-18 shrink-0 active:opacity-80`}
                            >
                                {m.moment_type === 'story' ? (
                                    <span className="flex size-full flex-col gap-0.5 bg-story-surface p-1.5 text-left">
                                        <BookOpen size={14} className="shrink-0 text-story-accent" />
                                        <span className="line-clamp-3 text-micro text-text-secondary">{m.description}</span>
                                    </span>
                                ) : (
                                    <img src={fileUrl(m.id, 'thumbnail')} alt={openLabel(m)} loading="lazy" decoding="async" className="size-full object-cover" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            ))}

            {pairs.map((pair) => {
                const row = [pair.then, pair.now];
                return (
                    <div key={pair.kid_id} className="flex flex-col gap-2">
                        <div>
                            <h2 className="text-title3">{t('lookback.thenAndNow', { name: pair.kid_name })}</h2>
                            <p className="text-subhead text-text-secondary">
                                {t('lookback.pairDates', { then: mediumDate(momentDateMs(pair.then)), now: mediumDate(momentDateMs(pair.now)) })}
                            </p>
                        </div>
                        {/* Capped, so the two 3:4 images stay photo-sized on a wide screen. */}
                        <div className="flex max-w-xl gap-2">
                            {row.map((m) => (
                                <button key={m.id} type="button" onClick={() => onOpen(row, m.id)} aria-label={openLabel(m)} className="flex min-w-0 flex-1 flex-col gap-1 rounded-md active:opacity-80">
                                    <span className={`${frame} block aspect-3/4 w-full`}>
                                        <img src={fileUrl(m.id, 'medium')} alt={openLabel(m)} loading="lazy" decoding="async" className="size-full object-cover" />
                                    </span>
                                    <span className="w-full text-center text-caption text-text-secondary">
                                        {(kid && momentAgeLabel(kid, momentDateMs(m))) || mediumDate(momentDateMs(m))}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                );
            })}
        </section>
    );
};
