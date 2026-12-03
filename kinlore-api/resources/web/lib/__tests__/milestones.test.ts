import { describe, expect, it } from 'vitest';
import source from '../../../milestones/milestones.json';
import { milestoneById, milestoneImageUrl } from '../milestones';

describe('milestones from the shared source', () => {
    const ids = source.storyMilestones.flatMap((stage) => stage.milestones.map((m) => m.id));

    it('reads every milestone with its stage', () => {
        expect(ids.length).toBeGreaterThan(0);
        expect(milestoneById(ids[0]!)).toMatchObject({ id: ids[0], stageKey: source.storyMilestones[0]!.stageKey });
        expect(milestoneById('no_such_milestone')).toBeUndefined();
    });

    it('has a WebP image URL for every milestone', () => {
        expect(ids.filter((id) => !milestoneImageUrl(id))).toEqual([]);
        expect(milestoneImageUrl(ids[0]!)).toMatch(/imagetools|\.webp/);
        expect(milestoneImageUrl('no_such_milestone')).toBeUndefined();
    });
});
