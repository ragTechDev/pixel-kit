import type { PixelMask } from "../core/maskUtils";
import type { HeadOrientation } from "./orientation";

/** How far along growing up an avatar is. It sets the proportions: a teen's head is an adult's, and a child's is smaller. */
export const growthStages = { child: 1, teen: 1, adult: 1 } as const;
export type GrowthStage = keyof typeof growthStages;

/**
 * The rows, in the avatar's own pixels, that a stage leaves out, so a younger avatar is shorter. The head is rows -5 to 5, the
 * torso rows 6 to 12 and the legs 13 to 16. A row from the middle of each part is cut, not one at an edge: the neck, the hem, the
 * hips and the feet keep their shape. A child's head is smaller too, two rows shorter (and two columns narrower: see `headColumns`), cut from the forehead (rows -1 and 0), where
 * the head is full width and above the eyes and mouth, which are on rows 1 to 4 and so stay whole.
 */
export const droppedRows: Record<GrowthStage, readonly number[]> = {
    adult: [],
    teen: [9, 14],
    child: [-1, 0, 9, 14, 15]
};

/** How much lower a stage's eyes sit, in pixels, once its forehead is cut: a child's face is low on a small head. */
export const eyesLowerBy: Record<GrowthStage, number> = { adult: 0, teen: 0, child: 1 };

/** The columns a stage leaves out of the head and what is on it (the face, the hair), and how far the narrower head moves to stay centred on the body. */
export interface HeadColumns {
    readonly drop: readonly number[];
    readonly shift: number;
}
const NONE: HeadColumns = { drop: [], shift: 0 };

/**
 * A child's head is two columns narrower. The head is 11 columns wide from the front, with the middle one at column 6, and a
 * profile is 9 wide, between columns 2 and 10, so each view cuts symmetrically about column 6. From the front it cuts the outermost
 * columns, which keeps the eyes as far apart as they were. In profile the front of the face and the back of the head are the edge
 * columns, so it cuts two in the middle instead. The narrower head then moves one column to stay over the body.
 */
export function headColumns(stage: GrowthStage, view: HeadOrientation): HeadColumns {
    if (stage !== "child") return NONE;
    return view === "front" || view === "back" ? { drop: [2, 10], shift: 1 } : { drop: [5, 7], shift: 1 };
}

/**
 * A child's body is narrower to go with the head. From the front and the back it cuts the same two columns as the head, which takes the
 * outer column off the torso and the inner column off each arm (so the torso is 7 wide and the arms 2) and leaves the legs as they are.
 * In profile it cuts the middle column, 6: the torso, arms and legs of every pose are drawn about it, so each keeps its shape, one
 * pixel thinner, and a stride is a pixel shorter. The legs, the arms and the torso all share the cut, so clothes still sit on them.
 */
export function bodyColumns(stage: GrowthStage, view: HeadOrientation): HeadColumns {
    if (stage !== "child") return NONE;
    return view === "front" || view === "back" ? headColumns(stage, view) : { drop: [6], shift: 0 };
}

/** Where a row at `y` lands once the rows in `dropped` are gone: the number of cut rows above it, taken off. */
export function shiftedRow(y: number, dropped: readonly number[]): number {
    return y - dropped.filter((row) => row < y).length;
}

/** Where a column at `x` lands once the head's columns are gone, and the head has moved to stay centred. */
export function shiftedColumn(x: number, { drop, shift }: HeadColumns): number {
    return x - drop.filter((column) => column < x).length + shift;
}

export type Placed = { mask: PixelMask; x: number; y: number };

/**
 * A mask set down at (`x`, `y`) with the cut rows and columns taken out of it, and where it then sits. A mask with every row or
 * column cut keeps one empty cell so it stays a valid, blank mask.
 */
export function squashMask(mask: PixelMask, x: number, y: number, rows: readonly number[], columns: HeadColumns = NONE): Placed {
    if (rows.length === 0 && columns.drop.length === 0 && columns.shift === 0) return { mask, x, y };
    const kept = mask
        .filter((_, r) => !rows.includes(y + r))
        .map((row) => [...row].filter((_, c) => !columns.drop.includes(x + c)).join(""));
    const blank = kept.length === 0 || kept[0] === "";
    return { mask: blank ? ["0"] : kept, x: shiftedColumn(x, columns), y: shiftedRow(y, rows) };
}

const squashed = new WeakMap<PixelMask, Map<string, Placed>>();

/** `squashMask` for a stage, remembered, so a stage's mask keeps one identity and its shaded sprite is made once. `onHead` is a part of the head, which is also narrowed. */
export function squashCached(mask: PixelMask, x: number, y: number, stage: GrowthStage, view: HeadOrientation, onHead: boolean): Placed {
    const rows = droppedRows[stage];
    const columns = onHead ? headColumns(stage, view) : bodyColumns(stage, view);
    if (rows.length === 0 && columns.drop.length === 0) return { mask, x, y };
    const cache = squashed.get(mask) ?? new Map<string, Placed>();
    squashed.set(mask, cache);
    const key = `${stage}|${view}|${onHead}|${x}|${y}`;
    let out = cache.get(key);
    if (!out) {
        out = squashMask(mask, x, y, rows, columns);
        cache.set(key, out);
    }
    return out;
}
