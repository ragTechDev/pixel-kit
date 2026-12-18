import type { PixelMask } from "../core/maskUtils";
import type { HeadOrientation } from "./orientation";

/**
 * Arm gestures: raised, cheering, held out, reaching, carrying, drinking, waving, pointing and working. Each is drawn in code from a short path for the
 * arm: a shoulder, one or two bends and a hand, all in the avatar's own pixels. The arm is two pixels thick and the hand is a square of two. A sleeve is
 * the part of the arm nearest the shoulder, cut to `sleeveLength`, so every gesture has sleeves with no art of its own.
 *
 * A path is for the character's right arm from the front, which is on the viewer's left; the left arm is that path flipped. In profile there is one arm to
 * see, the one nearest the viewer, whichever side the gesture is for.
 */

/** The poses an arm can take besides the walking ones (`down`, `forward` and `back`). */
export const gesturePoses = { raised: 1, cheer: 1, out: 1, reach: 1, carry: 1, drink: 1, wave: 1, point: 1, work: 1, brow: 1, browAcross: 1, head: 1, knees: 1, fall: 1 } as const;
export type GesturePose = keyof typeof gesturePoses;
export const isGesturePose = (pose: string): pose is GesturePose => pose in gesturePoses;

/** Which arm a gesture is for: both, or the character's own left or right one. Only a gesture of one arm (`wave`, `drink`, `point`) takes one side. */
export const armSides = { both: 1, right: 1, left: 1 } as const;
export type ArmSide = keyof typeof armSides;

/** The gestures made with one arm. The others use both, and a side is ignored for them. */
export const oneArmGestures: ReadonlySet<GesturePose> = new Set<GesturePose>(["wave", "drink", "point", "brow", "browAcross"]);

type Point = readonly [number, number];
/** The path of an arm from the front and in profile (facing right), as the top-left corner of each two-pixel square along it. The last one is the hand. */
interface Paths {
    readonly front: readonly Point[];
    /** The character's left arm from the front, when it is not the right arm's path flipped. */
    readonly frontLeft?: readonly Point[];
    readonly side: readonly Point[];
    /** Whether the hand is drawn over the face and head, as it is to the mouth. */
    readonly overHead?: true;
    /** Whether the hand and forearm are in front of the body, so that from behind only the upper arm to the elbow shows and no hand. */
    readonly inFront?: true;
}

const PATHS: Record<GesturePose, Paths> = {
    raised: { front: [[1, 0], [0, -2], [-1, -4], [-1, -6]], side: [[5, 0], [8, -1], [10, -3], [11, -5]] },
    cheer: { front: [[1, 0], [-1, -2], [-3, -4], [-3, -6]], side: [[5, 0], [8, -1], [10, -3], [11, -5]] },
    out: { front: [[1, 0], [-1, 0], [-3, 1]], side: [[5, 0], [8, 0], [11, 0]] },
    reach: { front: [[1, 0], [1, 2], [3, 3]], side: [[5, 0], [8, 1], [11, 1]], inFront: true },
    carry: { front: [[1, 0], [1, 2], [5, 3]], side: [[5, 0], [6, 3], [9, 3]], inFront: true },
    drink: { front: [[1, 0], [1, 2], [3, 0], [5, -2]], side: [[5, 0], [6, 2], [8, 0], [10, -2]], overHead: true },
    wave: { front: [[1, 0], [-2, 0], [-3, -3], [-3, -5]], side: [[5, 0], [8, 0], [10, -3]] },
    point: { front: [[1, 0], [-1, 0], [-3, 0]], side: [[5, 0], [8, 0], [11, 0]] },
    work: { front: [[1, 0], [1, 2], [2, 4]], side: [[5, 0], [7, 3], [10, 4]], inFront: true },
    // The back of a hand to the forehead, as when wiping off sweat: one arm, over the head.
    brow: { front: [[1, 0], [0, -2], [2, -5], [4, -7]], side: [[5, 0], [7, -2], [9, -5], [10, -7]], overHead: true },
    // The same, with the hand drawn across the forehead towards the other temple: with `brow`, the two ends of a wipe.
    browAcross: { front: [[1, 0], [0, -2], [3, -5], [7, -7]], side: [[5, 0], [7, -2], [9, -5], [11, -7]], overHead: true },
    // Both hands holding the head at the temples, as in a headache.
    head: { front: [[1, 0], [-1, -2], [-1, -5], [1, -7]], side: [[5, 0], [8, -2], [9, -5], [8, -7]], overHead: true },
    // Hands on the knees, bent over: both arms reach down and in.
    knees: { front: [[1, 0], [0, 3], [1, 6]], side: [[5, 0], [7, 3], [9, 6]], inFront: true },
    // Going over to the left: the right arm flung out and down to the left of the picture, the left arm hanging.
    fall: { front: [[1, 1], [-1, 2], [-3, 5]], frontLeft: [[1, 1], [1, 4], [1, 6]], side: [[5, 1], [8, 2], [11, 4]] }
};

/** The columns the arms are set about, as the arm masks are: 0 to 12. A path flipped for the other arm goes to `MIRROR - x - 1` for a square at `x`. */
const MIRROR = 12;

/** One cell of an arm: `part` is how far along the arm it is, from 0 at the shoulder to 1 at the hand. */
type Cell = { x: number; y: number; part: number };

/** Every square along a path, in steps of one pixel, each with how far along the path it is. */
function along(path: readonly Point[]): { x: number; y: number; part: number }[] {
    const steps: { x: number; y: number }[] = [];
    path.slice(1).forEach(([x1, y1], i) => {
        const [x0, y0] = path[i];
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let s = i === 0 ? 0 : 1; s <= n; s += 1) steps.push({ x: Math.round(x0 + ((x1 - x0) * s) / n), y: Math.round(y0 + ((y1 - y0) * s) / n) });
    });
    return steps.map((p, i) => ({ ...p, part: steps.length > 1 ? i / (steps.length - 1) : 0 }));
}

/** The pixels of one arm (everything but the hand, with its place along the arm) and its hand, from a path. */
function armCells(path: readonly Point[], flip: boolean, mirrored: boolean): { arm: Cell[]; hand: Cell[]; wrist: Point } {
    const steps = along(path).map((s) => (flip ? { ...s, x: MIRROR - s.x - 1 } : s));
    const last = steps[steps.length - 1];
    const square = (s: { x: number; y: number }) => [0, 1].flatMap((dy) => [0, 1].map((dx) => ({ x: s.x + dx, y: s.y + dy })));
    const handKeys = new Set(square(last).map((c) => `${c.x},${c.y}`));
    const seen = new Set<string>();
    const arm: Cell[] = [];
    for (const s of steps.slice(0, -1)) {
        for (const c of square(s)) {
            const key = `${c.x},${c.y}`;
            if (handKeys.has(key) || seen.has(key)) continue;
            seen.add(key);
            arm.push({ ...c, part: s.part });
        }
    }
    void mirrored;
    return { arm, hand: square(last).map((c) => ({ ...c, part: 1 })), wrist: [last.x + 1, last.y + 1] };
}

/** A mask set at (x, y) in the avatar's pixels, from a set of cells. */
export interface PlacedMask {
    readonly mask: PixelMask;
    readonly x: number;
    readonly y: number;
}

function maskOf(cells: readonly Cell[]): PlacedMask | undefined {
    if (cells.length === 0) return undefined;
    const x0 = Math.min(...cells.map((c) => c.x));
    const y0 = Math.min(...cells.map((c) => c.y));
    const width = Math.max(...cells.map((c) => c.x)) - x0 + 1;
    const height = Math.max(...cells.map((c) => c.y)) - y0 + 1;
    const grid = Array.from({ length: height }, () => Array<string>(width).fill("0"));
    for (const c of cells) grid[c.y - y0][c.x - x0] = "1";
    return { mask: grid.map((row) => row.join("")), x: x0, y: y0 };
}

/** How far along the arm a sleeve reaches, by sleeve length. A long sleeve goes all the way to the hand. */
const SLEEVE_REACH = { cap: 0.2, short: 0.45, long: 1 } as const;

/** What an arm gesture draws, in one view: the bare arm, the hand, the sleeve for each length and where the hand is. */
export interface GestureFigure {
    readonly arm: PlacedMask | undefined;
    readonly hand: PlacedMask | undefined;
    readonly sleeves: Readonly<Record<keyof typeof SLEEVE_REACH, PlacedMask | undefined>>;
    /** The hand is over the face and head, as it is when drinking. */
    readonly overHead: boolean;
    /** Where each hand is, in the avatar's pixels: the middle of the hand, by the character's own side. */
    readonly hands: { readonly left?: Point; readonly right?: Point };
}

/** Which arms a gesture uses, as the character's own sides, in a view. */
function sidesOf(pose: GesturePose, side: ArmSide): ("left" | "right")[] {
    return oneArmGestures.has(pose) ? [side === "left" ? "left" : "right"] : ["right", "left"];
}

const figures = new Map<string, GestureFigure>();

/**
 * The arms of a gesture seen from a view. From the front the character's right arm is on the viewer's left; from behind it is on the right. In profile
 * (facing right, or flipped for left) there is one arm, the near one, and a gesture of the far side is shown on it.
 */
export function gestureFigure(pose: GesturePose, side: ArmSide, view: HeadOrientation): GestureFigure {
    const key = `${pose}|${side}|${view}`;
    let figure = figures.get(key);
    if (figure) return figure;
    const profile = view === "left" || view === "right";
    const arms: { arm: Cell[]; hand: Cell[]; wrist: Point; own: "left" | "right" }[] = [];
    // From behind, a hand held in front of the body is not seen: the arm stops at the elbow and has no hand.
    const behind = view === "back" && PATHS[pose].inFront === true;
    if (profile) {
        // One arm, facing right as drawn; facing left it is flipped across the middle.
        const cells = armCells(PATHS[pose].side, view === "left", false);
        arms.push({ ...cells, own: "right" });
    } else {
        for (const own of sidesOf(pose, side)) {
            // The right arm is the path as it is from the front (the viewer's left), and the viewer's right from behind.
            const onViewersLeft = (own === "right") === (view === "front");
            const path = own === "left" ? (PATHS[pose].frontLeft ?? PATHS[pose].front) : PATHS[pose].front;
            const cells = armCells(behind ? path.slice(0, 2) : path, !onViewersLeft, false);
            arms.push({ ...(behind ? { ...cells, arm: [...cells.arm, ...cells.hand], hand: [] } : cells), own });
        }
    }
    const mask = (select: (c: Cell) => boolean) => maskOf(arms.flatMap((a) => [...a.arm, ...a.hand].filter(select)));
    const bare = maskOf(arms.flatMap((a) => a.arm));
    const hand = maskOf(arms.flatMap((a) => a.hand));
    const sleeve = (reach: number) => maskOf(arms.flatMap((a) => a.arm.filter((c) => c.part <= reach)));
    void mask;
    const centre = (a: { hand: Cell[] }): Point => [Math.min(...a.hand.map((c) => c.x)) + 1, Math.min(...a.hand.map((c) => c.y)) + 1];
    const hands = Object.fromEntries(arms.filter((a) => a.hand.length > 0).map((a) => [a.own, centre(a)])) as GestureFigure["hands"];
    figure = { arm: bare, hand, sleeves: { cap: sleeve(SLEEVE_REACH.cap), short: sleeve(SLEEVE_REACH.short), long: sleeve(SLEEVE_REACH.long) }, overHead: PATHS[pose].overHead === true, hands };
    figures.set(key, figure);
    return figure;
}

/**
 * The room every gesture needs in a view, as a box in the avatar's pixels: the avatar is made big enough for all of them whichever it is in, so it
 * does not change size as it moves from one to the next.
 */
export function gestureRoom(view: HeadOrientation): { x0: number; y0: number; x1: number; y1: number } {
    const boxes = (Object.keys(gesturePoses) as GesturePose[]).flatMap((pose) =>
        (["both", "left", "right"] as const).flatMap((side) => {
            const f = gestureFigure(pose, side, view);
            return [f.arm, f.hand].filter((m): m is PlacedMask => m !== undefined);
        })
    );
    return {
        x0: Math.min(...boxes.map((m) => m.x)),
        y0: Math.min(...boxes.map((m) => m.y)),
        x1: Math.max(...boxes.map((m) => m.x + m.mask[0].length)),
        y1: Math.max(...boxes.map((m) => m.y + m.mask.length))
    };
}
