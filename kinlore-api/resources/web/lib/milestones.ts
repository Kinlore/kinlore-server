/**
 * Milestones from the shared source (D14): kinlore-api/resources/milestones, read directly, with no copy.
 * The build turns each PNG into a 480 px wide WebP file (vite-imagetools), because the 83 PNG files are 50 MB.
 */
import source from '../../milestones/milestones.json';

export type Milestone = { id: string; title: string; description?: string; stageKey: string; stageLabel: string };

const byId = new Map<string, Milestone>(
    source.storyMilestones.flatMap((stage) =>
        stage.milestones.map((m): [string, Milestone] => [
            m.id,
            { id: m.id, title: m.title, description: m.description, stageKey: stage.stageKey, stageLabel: stage.stageLabel },
        ]),
    ),
);

// Keys look like '../../milestones/images/first_smile.png'; values are the URLs of the built WebP files.
const images = import.meta.glob<string>('../../milestones/images/*.png', {
    eager: true,
    import: 'default',
    query: { w: '480', format: 'webp' },
});
const imageById = new Map(Object.entries(images).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.png'.length), url]));

/** The milestone with this id (title, description and stage), or undefined. */
export const milestoneById = (id: string): Milestone | undefined => byId.get(id);

/** The URL of the milestone's 480 px WebP art, or undefined when it has none (the tile then shows a trophy). */
export const milestoneImageUrl = (id: string): string | undefined => imageById.get(id);
