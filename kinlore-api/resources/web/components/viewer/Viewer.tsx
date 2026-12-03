import type { Kid, Me, Moment } from '../../api';

/**
 * The read-only viewer (phase 4). Contract between the timeline (phase 3) and the viewer (phase 4):
 * - `moments`: the list to move through: the filtered timeline, or one look-back row.
 * - `startId`: the moment to open. When it is not in `moments` (a shared link), the viewer loads it with getMoment().
 * - `kids`: every child of the family; `shownKidIds`: the children shown now (one age pill per shown child).
 * - `onMove`: called with the moment id after each move, so the caller can keep the address (?m=<id>) current.
 */
export type ViewerProps = {
    moments: Moment[];
    startId: string;
    kids: Kid[];
    shownKidIds: string[];
    me: Me;
    onMove: (momentId: string) => void;
    onClose: () => void;
};

// Placeholder until phase 4: renders nothing.
export const Viewer = (props: ViewerProps) => (props.moments.length < 0 ? null : null);
