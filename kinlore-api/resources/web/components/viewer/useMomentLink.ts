/**
 * The moment link of the address, /timeline?m=<id> (phase 4, task 4.8).
 * - `momentId`: the id in the address, or null.
 * - `open(id)`: puts ?m=<id> in the address as a new history entry, so the back button closes the viewer.
 * - `move(id)`: changes ?m=<id> without a new history entry (moving inside the viewer).
 * - `close()`: removes ?m from the address (goes back when the viewer added the entry).
 */
export type MomentLink = {
    momentId: string | null;
    open: (momentId: string) => void;
    move: (momentId: string) => void;
    close: () => void;
};

// Placeholder until phase 4.
export const useMomentLink = (): MomentLink => ({ momentId: null, open: () => {}, move: () => {}, close: () => {} });
