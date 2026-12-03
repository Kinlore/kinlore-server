import { Fragment, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Kid } from '../api';
import { momentAgeLabel } from '../lib/date';
import { KidAvatar } from './KidAvatar';

const FLIP_MS = 100;

const reducedMotion = (): boolean => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One child: the initial and the age, which slides in over 100 ms when it changes (a fade only with reduced motion). */
const Segment = ({ kid, dateMs }: { kid: Kid; dateMs: number }) => {
    const { t } = useTranslation();
    const age = momentAgeLabel(kid, dateMs) ?? '';
    const ageRef = useRef<HTMLSpanElement>(null);
    const previous = useRef(age);

    useLayoutEffect(() => {
        if (previous.current === age) return;
        previous.current = age;
        const frames = reducedMotion()
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                  { opacity: 0, transform: 'translateY(12px)' },
                  { opacity: 1, transform: 'translateY(0)' },
              ];
        ageRef.current?.animate?.(frames, { duration: FLIP_MS, easing: 'ease-out' });
    }, [age]);

    return (
        <span className="flex items-center gap-2 px-1">
            <span className="sr-only">{t('agePill.segment', { name: kid.name, age })}</span>
            <KidAvatar name={kid.name} color={kid.avatar_color} size={24} textClass="text-micro" />
            <span aria-hidden="true" className="overflow-hidden">
                <span ref={ageRef} className="block text-callout whitespace-nowrap" data-testid="age-pill-age">
                    {age}
                </span>
            </span>
        </span>
    );
};

type Props = { kids: Kid[]; dateMs: number | null; shown: boolean };

/**
 * The floating age pill: the age of each shown child at the date of the first visible row.
 * It never catches clicks. Port of kinlore-mobile FloatingAgeIndicator.tsx.
 */
export const AgePill = ({ kids, dateMs, shown }: Props) => {
    if (kids.length === 0 || dateMs === null) return null;
    return (
        <div
            aria-hidden={!shown}
            className={`pointer-events-none flex justify-center transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                shown ? 'translate-y-0 opacity-100' : 'opacity-0 motion-safe:-translate-y-1.5'
            }`}
            data-testid="age-pill"
            data-shown={shown}
        >
            <div className="flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-y-1 rounded-pill border border-border-subtle bg-surface/94 px-2 py-1.5 shadow-md">
                {kids.map((kid, index) => (
                    <Fragment key={kid.id}>
                        {index > 0 && <span className="mx-1 h-4 w-px bg-border" />}
                        <Segment kid={kid} dateMs={dateMs} />
                    </Fragment>
                ))}
            </div>
        </div>
    );
};
