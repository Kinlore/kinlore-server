import { memo } from 'react';

/** The month above its tiles: "January 2025" and, with one child shown, the age range. Not sticky. Port of TimelineSectionHeader.tsx. */
export const MonthHeader = memo(({ label, ageLabel }: { label: string; ageLabel: string | null }) => (
    <div className="flex flex-wrap items-baseline gap-x-2 px-4 pt-6 pb-2">
        <h2 className="text-title2">{label}</h2>
        {ageLabel && <p className="text-subhead text-text-secondary">{ageLabel}</p>}
    </div>
));
MonthHeader.displayName = 'MonthHeader';
