import { Award, BookOpen, Heart, Images, Ruler, Video, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { MomentType } from '../api';
import { AVATAR_INK } from '../lib/color';

export type TimelineFilter = { type: MomentType | 'all'; likedOnly: boolean };

export const ALL_MOMENTS: TimelineFilter = { type: 'all', likedOnly: false };

export const isFiltered = (filter: TimelineFilter): boolean => filter.type !== 'all' || filter.likedOnly;

type ChipProps = { label: string; selected: boolean; onClick: () => void; Icon?: LucideIcon; fillIcon?: boolean };

const Chip = ({ label, selected, onClick, Icon, fillIcon }: ChipProps) => (
    <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        className={`flex min-h-9 shrink-0 items-center gap-1 rounded-pill border px-4 text-caption ${
            selected ? 'border-primary bg-primary' : 'border-border bg-surface text-text-primary hover:bg-surface-subtle'
        }`}
        // Ink on the primary colour, as the app's contrast rule picks it in both themes.
        style={selected ? { color: AVATAR_INK } : undefined}
    >
        {Icon && <Icon size={14} fill={fillIcon && selected ? 'currentColor' : 'none'} />}
        {label}
    </button>
);

/** The type chips (one at a time) and "Liked by me" above the timeline. Not saved. Port of FilterBar.tsx. */
export const FilterBar = ({ filter, onChange }: { filter: TimelineFilter; onChange: (filter: TimelineFilter) => void }) => {
    const { t } = useTranslation();
    const types: { value: TimelineFilter['type']; label: string; Icon?: LucideIcon }[] = [
        { value: 'all', label: t('filters.all') },
        { value: 'photo', label: t('filters.photos'), Icon: Images },
        { value: 'video', label: t('filters.videos'), Icon: Video },
        { value: 'story', label: t('filters.stories'), Icon: BookOpen },
        { value: 'milestone', label: t('filters.milestones'), Icon: Award },
        { value: 'growth', label: t('filters.growth'), Icon: Ruler },
    ];
    return (
        <div role="group" aria-label={t('filters.label')} className="flex gap-2 overflow-x-auto p-2 [scrollbar-width:none]">
            {types.map(({ value, label, Icon }) => (
                <Chip
                    key={value}
                    label={label}
                    Icon={Icon}
                    selected={filter.type === value}
                    onClick={() => filter.type !== value && onChange({ ...filter, type: value })}
                />
            ))}
            <Chip label={t('filters.likedByMe')} Icon={Heart} fillIcon selected={filter.likedOnly} onClick={() => onChange({ ...filter, likedOnly: !filter.likedOnly })} />
        </div>
    );
};
