import type { CSSProperties } from 'react';
import { avatarTextColor } from '../lib/color';

type Props = {
    name: string;
    /** The kid colour; the initial takes the text colour that contrasts more with it. */
    color: string;
    /** Outer diameter in px, ring included. */
    size: number;
    /** The type scale class of the initial, e.g. 'text-headline'. */
    textClass: string;
    /** A ring in the kid colour with a gap in the page colour (header), or a thin surface ring (tile badge). */
    ring?: 'header' | 'badge';
    className?: string;
    style?: CSSProperties;
};

/** A child's initial in a circle of the kid colour. Ported from kinlore-mobile components/kids/KidAvatar.tsx. Decorative. */
export const KidAvatar = ({ name, color, size, textClass, ring, className = '', style }: Props) => {
    const initial = name.trim().charAt(0).toUpperCase();
    const circle = 'flex shrink-0 items-center justify-center rounded-full';
    if (ring === 'header') {
        // A 2 px ring in the kid colour, then a 2 px gap in the page colour, around the circle.
        return (
            <span aria-hidden="true" className={`${circle} border-2 bg-background p-[2px] ${className}`} style={{ width: size, height: size, borderColor: color, ...style }}>
                <span className={`${circle} size-full ${textClass}`} style={{ backgroundColor: color, color: avatarTextColor(color) }}>
                    {initial}
                </span>
            </span>
        );
    }
    return (
        <span
            aria-hidden="true"
            className={`${circle} ${textClass} ${ring === 'badge' ? 'border-[1.5px] border-surface' : ''} ${className}`}
            style={{ width: size, height: size, backgroundColor: color, color: avatarTextColor(color), ...style }}
        >
            {initial}
        </span>
    );
};
