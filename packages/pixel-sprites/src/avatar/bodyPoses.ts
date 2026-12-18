import type { Raster } from "../core/compose";

/**
 * How the body is held. `stand` is the avatar as it is drawn, on its feet. `sit` is on a seat (a stool, a chair, the edge of a bed): the thighs run
 * toward the viewer, so from the front they are short and the lower legs hang below. `sitFloor` is on the ground, with the legs `crossed` or `splayed`, which
 * is crossed with the soles of the feet shown. `lie` is on the back, seen from above, with the head to the `left` or the `right`.
 *
 * A pose is made from the avatar itself, once its hair, face, skin and clothes are drawn, so every look, outfit and growth stage has all of them.
 */
export const bodyPoses = { stand: 1, sit: 1, sitFloor: 1, lie: 1, prone: 1 } as const;
export type BodyPose = keyof typeof bodyPoses;

/** How the legs are when sitting on the floor. */
export const floorLegs = { crossed: 1, splayed: 1 } as const;
export type FloorLegs = keyof typeof floorLegs;

/** Which end of the avatar the head is at when lying down. */
export const lieSides = { left: 1, right: 1 } as const;
export type LieSide = keyof typeof lieSides;

/**
 * How a standing body leans, as it does when swaying or about to fall: the head, with its hair and scarf, and the body are each moved
 * over as a whole, to the `left` or the `right` of the picture, the head furthest (two pixels to the left, one to the right), and the legs, shoes and all, go over with the body
 * but for the bottom row, the soles, which stay where the feet stand. Only a standing body has one.
 */
export const LEAN_SHIFT = { head: 2, headRight: 1, body: 1, legs: 1 } as const;

export const leans = { none: 1, left: 1, right: 1 } as const;

/** How high the head is held when lying `prone`: `raised`, with the chin level with the top of the hands, or `ground`, with it down on the ground. */
export const headHeights = { raised: 1, ground: 1 } as const;
export type HeadHeight = keyof typeof headHeights;
export type Lean = keyof typeof leans;

/** Where something is in a picture, in pixels from its top-left corner. */
export type Point = { x: number; y: number };

/** A picture after a pose has been made of it, and where its parts went. */
export interface Posed {
    readonly raster: Raster;
    /** Where a point of the standing picture is in this one. */
    readonly at: (p: Point) => Point;
    /** The point that rests on what the avatar sits or lies on: the seat of a sitting avatar, the middle of a lying one, the feet of a standing one. */
    readonly seat: Point;
}

type Grid = number[][];

const toGrid = (r: Raster): Grid => Array.from({ length: r.height }, (_, y) => Array.from(r.px.slice(y * r.width, (y + 1) * r.width)));
const toRaster = (grid: Grid, colors: readonly string[], width: number): Raster => {
    const height = grid.length;
    const px = new Uint8Array(width * height);
    grid.forEach((row, y) => row.forEach((v, x) => (px[y * width + x] = v)));
    return { width, height, colors, px };
};
const blank = (width: number, height: number): Grid => Array.from({ length: height }, () => Array(width).fill(0));
const mirrored = (g: Grid): Grid => g.map((row) => [...row].reverse());
/** Turns a grid a quarter turn: clockwise puts the top on the right; counter-clockwise puts the top on the left. */
const turned = (g: Grid, clockwise: boolean): Grid => {
    const h = g.length;
    const w = g[0]?.length ?? 0;
    return Array.from({ length: w }, (_, y) => Array.from({ length: h }, (_, x) => (clockwise ? g[h - 1 - x][y] : g[x][w - 1 - y])));
};
/** Sets `part` down on `grid` at (x, y), growing the grid to the left and right as it needs; returns where the left edge went. */
function blit(grid: Grid, part: Grid, x: number, y: number): void {
    part.forEach((row, py) =>
        row.forEach((v, px) => {
            if (v && grid[y + py] && x + px >= 0 && x + px < grid[0].length) grid[y + py][x + px] = v;
        })
    );
}
const columnsOf = (g: Grid): [number, number] => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const row of g) row.forEach((v, x) => (v ? ((lo = Math.min(lo, x)), (hi = Math.max(hi, x))) : 0));
    return [lo, hi];
};

export interface PoseOptions {
    readonly pose: BodyPose;
    readonly legs: FloorLegs;
    readonly lieSide: LieSide;
    readonly profile: "front" | "back" | "left" | "right";
    /** The first row of the legs in the standing picture, and how many rows of them the growth stage left. */
    readonly legsTop: number;
    readonly legRows: number;
    /** The first row of anything worn from the hips down (a pair of pants, a skirt) or of the legs, whichever is higher. */
    readonly hipTop: number;
    /** The last row of what is worn from the hips down (a pair of pants, a skirt), with no legs or shoes. */
    readonly lapEnd?: number;
    /** The colours of the shoes, or none when the clothes cover the feet. Cross-legged, the feet stick out flat at the ends of the legs. */
    /** Where the hands are in the standing picture, which has a filled pixel for each pixel of hand. */
    readonly hands?: { readonly width: number; readonly px: Uint8Array };
    /** The outline colour of what is worn on the legs, for the edge they rest on. */
    readonly legOutline?: string;
    readonly shoes?: { readonly outline: string; readonly base: string; readonly shadow: string; readonly highlight: string };
    /** The colours the shoes were drawn in, in the picture, when they are not their own (a shoe the colour of the dress would be taken for the dress): they are found by these and put back. */
    readonly shoeMarks?: { readonly outline: string; readonly base: string; readonly shadow: string; readonly highlight: string };
    /** The first and last column the legs, and anything worn on them, fill in the standing picture. */
    readonly legColumns: readonly [number, number];
}

const identity = (p: Point) => p;

/** How many columns the legs are spread by, each side, sitting on the floor. */
const LAP_SPREAD = 2;
/** Columns the lap is narrower than the legs and what is worn on them, each side, so the hands and the feet are clear of it. */
const LAP_INSET = 2;

/** Rows of a lap, from the hips down: the shortest the picture of a floor-sitter seen from the front is below the hips, and a calf-length lap. */
const LAP_ROWS = 3;

/** How far forward, in pixels, the feet of a floor-sitter reach in profile. */
const FLOOR_REACH = 4;

/** Takes `count` rows out of the legs, just below the first one, so the lower leg and the foot stay whole. Points below them move up. */
function foreshortened(r: Raster, o: PoseOptions, count: number): Posed {
    const grid = toGrid(r);
    const cut = Math.max(0, Math.min(count, o.legRows - 1));
    const rows = grid.filter((_, y) => y < o.legsTop + 1 || y >= o.legsTop + 1 + cut);
    const raster = toRaster(rows, r.colors, r.width);
    const [lo, hi] = columnsOf(rows);
    return {
        raster,
        at: (p) => ({ x: p.x, y: p.y >= o.legsTop + 1 + cut ? p.y - cut : p.y }),
        seat: { x: (lo + hi + 1) / 2, y: o.legsTop }
    };
}

/** Stretches the legs wider from their middle, so crossed legs and the knees reach out to each side. */
function broadened(p: Posed, from: number, by: number): Posed {
    const grid = toGrid(p.raster);
    const w = grid[0].length + by * 2;
    const out = grid.map((row, y) => {
        if (y < from) return [...Array(by).fill(0), ...row, ...Array(by).fill(0)];
        const [lo, hi] = columnsOf([row]);
        if (!Number.isFinite(lo)) return Array(w).fill(0);
        const mid = Math.floor((lo + hi) / 2);
        // What is put in the middle is a pixel of the leg beside it, so the seam between the legs (a dark line) stays one line and does not become a block.
        const left = row.slice(lo, mid);
        const right = row.slice(mid, hi + 1);
        const next = Array(w).fill(0);
        const start = lo + by - by;
        [...left, ...Array(by * 2).fill(row[Math.max(lo, mid - 1)]), ...right].forEach((v, i) => (next[start + i] = v));
        return next;
    });
    return { raster: toRaster(out, p.raster.colors, w), at: (q) => ({ x: p.at(q).x + by, y: p.at(q).y }), seat: { x: p.seat.x + by, y: p.seat.y } };
}

/**
 * Makes the lowest row a flat edge as wide as the legs above it, so the legs, not the feet, are what touches the floor: a cross-legged avatar has its feet
 * tucked in. The row is in the outline colour, which is the colour of the old lowest row.
 */
function flatBottom(grid: Grid, colors: readonly string[], outlineColor?: string, inset = 1, span?: readonly [number, number]): Grid {
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    if (last < 1) return grid;
    const counts = new Map<number, number>();
    for (const v of grid[last]) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    const given = outlineColor ? colors.indexOf(outlineColor) : -1;
    const outline = given > 0 ? given : [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!outline) return grid;
    // The legs are a pixel narrower than the widest thing near them (the hands), at each side.
    // Or, given the columns the legs fill, that is the width of the lap, whatever is beside them (hair hangs down there too).
    const [wide0, wide1] = columnsOf(grid.slice(Math.max(0, last - 2), last));
    const lo = span ? span[0] : wide0 + inset;
    const hi = span ? span[1] : wide1 - inset;
    const out = grid.slice(0, last + 1).map((row) => [...row]);
    out[last] = out[last].map((_, x) => (x >= lo && x <= hi ? outline : 0));
    // Anything of the legs beyond that is cut, and no gap is left inside them: a pixel with nothing takes what is above it, or beside it.
    for (let y = Math.max(1, last - 3); y < last; y += 1) {
        for (let x = 0; x < out[y].length; x += 1) {
            if (x < lo || x > hi) {
                if (y >= last - 1) out[y][x] = 0;
            } else if (!out[y][x]) {
                // The gap between the legs takes the colour of a leg beside it, not the outline of the seam above it, so it does not fill in as a dark block.
                const near = [out[y][x - 1], out[y][x + 1], out[y - 1][x]].filter(Boolean);
                out[y][x] = near.find((v) => v !== outline) ?? near[0] ?? 0;
            }
        }
    }
    return out;
}

/**
 * Brings the hands back. Spreading the legs moved the hands out with the rows they are in, so they are beyond the arms; this puts every hand pixel back
 * where it was, `by` pixels nearer the body, found from where the hands are in the standing picture (the left hand was moved left, the right hand
 * right). What was under a hand where it was, inside the legs, takes the colour of the nearest pixel that is not a hand.
 */
function handsBack(grid: Grid, by: number, hands: NonNullable<PoseOptions["hands"]>, hipTop: number): Grid {
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    const out = grid.map((row) => [...row]);
    const moves: { y: number; from: number; to: number; v: number }[] = [];
    // The hands are only moved in the rows the legs were spread in, down to the row above the feet.
    for (let y = hipTop; y <= last - 2; y += 1) {
        for (let c = 0; c < hands.width; c += 1) {
            if (!hands.px[y * hands.width + c]) continue;
            const from = c < hands.width / 2 ? c : c + 2 * by;
            const v = grid[y][from];
            if (v) moves.push({ y, from, to: c + by, v });
        }
    }
    // Beyond the edge of the legs there is only the hands, so what is out there in these rows (the cloth the spreading carried with it) is cleared.
    const [lo, hi] = columnsOf([grid[last]]);
    for (let y = hipTop; y <= last - 2; y += 1) for (let x = 0; x < out[y].length; x += 1) if (x < lo || x > hi) out[y][x] = 0;
    const moving = new Set(moves.map((m) => `${m.y},${m.from}`));
    for (const m of moves) {
        if (m.from < lo || m.from > hi) continue;
        let fill = 0;
        for (let d = 1; d <= 3 && !fill; d += 1)
            for (const x of [m.from + d, m.from - d]) if (!fill && grid[m.y][x] && !moving.has(`${m.y},${x}`)) fill = grid[m.y][x];
        out[m.y][m.from] = fill;
    }
    for (const m of moves) out[m.y][m.to] = m.v;
    return out;
}

/**
 * Cross-legged, the feet are not under the legs: each is a flat shoe in line with the leg, on the floor, sticking out at the end of it. The shoes
 * that were drawn (square, under the legs) are painted over with the colour of the legs next to them, then a new shoe is put on each end of the
 * lowest row: one at each side from the front or the back, and one in front in profile.
 */
function unshod(r: Raster, shoes: NonNullable<PoseOptions["shoeMarks"]>): Raster {
    const old = new Set([shoes.outline, shoes.base, shoes.shadow, shoes.highlight].map((c) => r.colors.indexOf(c)).filter((i) => i > 0));
    const grid = toGrid(r);
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    const out = grid.map((row, y) => {
        if (y < last - 3) return row;
        const [lo, hi] = columnsOf([row]);
        const mid = Math.floor((lo + hi) / 2);
        // Each old shoe pixel takes what is next to it, nearer the middle of the row, which is the leg.
        return row.map((v, x) => {
            if (!old.has(v)) return v;
            for (let i = x; i !== mid; i += x < mid ? 1 : -1) if (row[i] && !old.has(row[i])) return row[i];
            return 0;
        });
    });
    return toRaster(out, r.colors, r.width);
}

/** Columns a foot with its sole shown is moved in from beside the lap, so it overlaps the lap's edge by this much. */
const SOLE_CLOSER = 2;
/** Columns of room each side of the lap for a foot with its sole shown: its width less how far it is moved in. */
const SOLE_PAD = 4 - SOLE_CLOSER;
/** How far each row of such a foot, from the top, is moved in toward the middle (a negative number is out), so the foot is angled outward. */
const SOLE_LEAN = [-2, -1, -1, 0, 0] as const;

function crossedFeet(r: Raster, shoes: NonNullable<PoseOptions["shoes"]>, sides: "both" | "right", soles = false): Raster {
    const colors = [...r.colors];
    const index = (c: string) => {
        const found = colors.indexOf(c);
        if (found >= 0) return found;
        colors.push(c);
        return colors.length - 1;
    };
    let grid = toGrid(r);
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    const [lo, hi] = columnsOf([grid[last]]);
    // A foot is one pixel of shoe at the end of a leg, in the last row of the leg above the floor edge. From the front it is just outside the leg
    // at each end; in profile it is the end of the leg itself, one pixel in from there, so it is nearer the body.
    // With the soles shown, from the front each foot is a rounded block four wide and five high beside the lap, standing a row lower than it: an outline, a
    // light patch at the top and shading under it. In profile it is a bar at the end of the leg.
    const extra = soles && sides === "both" ? SOLE_PAD : sides === "both" ? 1 : 0;
    const right = soles && sides === "right" ? 2 : extra;
    const width = grid[0].length + extra + right;
    const shifted = grid.map((row) => [...Array(extra).fill(0), ...row, ...Array(right).fill(0)]);
    // The feet go a row below the lap, so the picture has a row more.
    if (soles && sides === "both") shifted.push(Array(width).fill(0));
    const base = index(shoes.base);
    const edge = index(shoes.outline);
    const shade = index(shoes.shadow);
    const light = index(shoes.highlight);
    // Feet are put down only where there is nothing, so a hand in front of one stays whole.
    const put = (y: number, x: number, v: number) => {
        if (shifted[y] && x >= 0 && x < width && !shifted[y][x]) shifted[y][x] = v;
    };
    // The soles are in front of the hands: a foot is drawn over whatever is under it.
    const over = (y: number, x: number, v: number) => {
        if (shifted[y] && x >= 0 && x < width) shifted[y][x] = v;
    };
    if (soles && sides === "both") {
        const foot = [
            [0, edge, edge, 0],
            [edge, light, base, edge],
            [edge, base, base, edge],
            [edge, base, shade, edge],
            [0, edge, edge, 0]
        ];
        foot.forEach((row, i) => {
            row.forEach((v, j) => {
                if (!v) return;
                // The feet sit close to the lap, and the top of each leans out, away from the middle.
                const lean = SOLE_LEAN[i];
                over(last - 3 + i, lo + extra - 4 + SOLE_CLOSER + lean + j, v);
                over(last - 3 + i, hi + extra + 4 - SOLE_CLOSER - lean - j, v);
            });
        });
    } else if (soles) {
        for (const y of [last - 2, last - 1, last]) {
            put(y, hi + 1, base);
            put(y, hi + 2, edge);
        }
    } else if (sides === "both") {
        shifted[last - 1][lo + extra - 1] = base;
        shifted[last - 1][hi + extra + 1] = base;
    } else shifted[last - 1][hi] = base;
    return { width, height: shifted.length, colors, px: Uint8Array.from(shifted.flat()) };
}

/**
 * Sitting in profile: the legs are short, as they are from the front, and the lower leg and the foot are moved forward of the hip, a row at a time,
 * so the knee is bent toward the way the avatar faces. On the floor the legs reach out in front, by more.
 */
function sittingInProfile(r: Raster, o: PoseOptions, onFloor: boolean): Posed {
    const facingRight = o.profile !== "left";
    // On the floor the legs are crossed (splayed is the same, with the soles shown).
    const crossed = onFloor;
    // Cross-legged, the legs keep a row more than they do sitting on a seat.
    const short = onFloor ? (o.legRows > 3 ? 1 : 0) : o.legRows > 3 ? 2 : 1;
    const folded = foreshortened(r, o, short);
    const base = facingRight ? toGrid(folded.raster) : mirrored(toGrid(folded.raster));
    // The rows from the first leg row down step forward, evenly from one column at the hip to the reach at the foot, however many rows the legs and what is
    // worn on them have, so the legs are the same shape in a long skirt as in short pants. Sitting on a seat the lower leg and the foot step forward.
    const legStart = o.legsTop + 1;
    const lowest = base.length - 1;
    const rowsOfLeg = lowest - legStart + 1;
    const reach = onFloor ? FLOOR_REACH : 2;
    const stepOf = (y: number) => {
        if (!onFloor) return [1, 1, 2][Math.min(2, 2 - (lowest - y))] ?? 0;
        return rowsOfLeg <= 1 ? reach : 1 + Math.round(((reach - 1) * (y - legStart)) / (rowsOfLeg - 1));
    };
    const w = folded.raster.width + reach;
    const grid = base.map((row) => [...row, ...Array(reach).fill(0)]);
    for (let y = legStart; y <= lowest; y += 1) {
        const step = stepOf(y);
        const moved = Array(w).fill(0);
        base[y].forEach((v, x) => v && (moved[x + Math.max(0, step)] = v));
        grid[y] = moved;
    }
    const stepped = crossed && o.shoes ? toGrid(unshod(toRaster(grid, r.colors, w), o.shoeMarks ?? o.shoes)) : grid;
    const flat = crossed ? flatBottom(stepped, r.colors, o.legOutline) : grid;
    const final = facingRight ? flat : mirrored(flat);
    const shift = facingRight ? 0 : reach;
    const seatX = facingRight ? folded.seat.x : folded.seat.x + reach;
    let raster = toRaster(final, r.colors, w);
    let extra = 0;
    if (crossed && o.shoes) {
        // The foot goes on the end that faces front: the right, or the left once flipped back.
        const turnedRight = facingRight ? raster : toRaster(mirrored(toGrid(raster)), raster.colors, raster.width);
        const footed = crossedFeet(turnedRight, o.shoes, "right", o.legs === "splayed");
        extra = footed.width - raster.width;
        raster = facingRight ? footed : toRaster(mirrored(toGrid(footed)), footed.colors, footed.width);
    }
    return {
        raster,
        at: (p) => ({ x: p.x + shift + (facingRight ? 0 : extra), y: folded.at(p).y }),
        seat: { x: seatX + (facingRight ? 0 : extra), y: onFloor ? final.length : o.legsTop }
    };
}

/** Columns of room each side of a lying avatar seen from the front, for the soles of its feet, which are angled outward. */
const SOLE_ROOM = 3;
/** The sole of a foot seen from below, four wide and five high: an outline, a light patch at the top and shading under it. */
const SOLE_ROWS = 5;
/** How far each row of a sole, from the top, is moved out from the middle (a negative number is in): the top leans out and the bottom is turned in, and every row is still on the leg. */
const SOLE_TILT = [0, 1, 0, -1, -1] as const;

/**
 * Lying on the back, the feet rest with their soles toward the viewer: the shoes that were drawn (square, under the legs) are painted over with the
 * colour of the leg next to them, and a sole, tilted outward, is set at the end of each leg. Returns the grid with the rows the soles need added.
 */
function soles(grid: Grid, colors: string[], shoes: NonNullable<PoseOptions["shoes"]>, marks: NonNullable<PoseOptions["shoeMarks"]>, top: number): Grid {
    const index = (c: string) => (colors.includes(c) ? colors.indexOf(c) : colors.push(c) - 1);
    const old = new Set([marks.outline, marks.base, marks.shadow, marks.highlight].map((c) => colors.indexOf(c)).filter((i) => i > 0));
    const last = grid.map((row) => row.some(Boolean)).lastIndexOf(true);
    const out = grid.map((row) => [...row]);
    const sole = [
        [1, 1, 1, 1],
        [1, 2, 3, 1],
        [1, 3, 3, 1],
        [1, 3, 4, 1],
        [0, 1, 1, 0]
    ];
    const ink = [0, index(shoes.outline), index(shoes.highlight), index(shoes.base), index(shoes.shadow)];
    for (const y of [last - 2, last - 1, last]) {
        const row = grid[y];
        const [lo, hi] = columnsOf([row]);
        const mid = Math.floor((lo + hi) / 2);
        // Each old shoe pixel takes what is next to it, nearer the middle of the row, which is the leg.
        row.forEach((v, x) => {
            if (!old.has(v)) return;
            let found = 0;
            for (let i = x; i !== mid; i += x < mid ? 1 : -1) if (row[i] && !old.has(row[i])) { found = row[i]; break; }
            out[y][x] = found;
        });
    }
    // Whatever is worn, the legs are the same length: the top row of each sole is a fixed row below the start of the legs, and anything lower (a long skirt, the old shoes) is cleared.
    const end = top;
    while (out.length < end + SOLE_ROWS) out.push(Array(grid[0].length).fill(0));
    // A long skirt is cut off here, so it is closed with a hem in its own outline colour (the outermost pixel of the row above), under whatever is above.
    const above = out[end - 1] ?? [];
    const hemInk = above[above.findIndex(Boolean)] ?? 0;
    for (let y = end; y < out.length; y += 1) out[y].fill(0);
    if (hemInk) above.forEach((v, x) => (v ? (out[end][x] = hemInk) : 0));
    // Each foot is under its leg, found as the two runs of the lowest row of the legs before the shoes were painted over (the two legs have a gap between them).
    const bottom = grid[last];
    const first = bottom.findIndex(Boolean);
    const gap = bottom.findIndex((v, x) => x > first && !v);
    const second = bottom.findIndex((v, x) => x > gap && Boolean(v));
    const lastFilled = bottom.length - 1 - [...bottom].reverse().findIndex(Boolean);
    const runs: [number, number, number][] = [[first, gap - 1, -1], [second, lastFilled, 1]];
    for (const [lo, hi, outward] of runs) {
        const centre = (lo + hi) / 2;
        // The right foot is the left one the other way round, so the light is on the outer side of each.
        sole.forEach((row, i) => (outward < 0 ? row : [...row].reverse()).forEach((v, j) => {
            if (!v) return;
            const x = Math.round(centre - 1.5) + j + outward * SOLE_TILT[i];
            const y = end + i;
            if (out[y] && x >= 0 && x < out[y].length) out[y][x] = ink[v];
        }));
    }
    return out;
}

/** How far out each of the last rows of the feet is moved, from the row above the toes down to the toes, when lying seen from the front. */
const FEET_OUT = [0, 1, 2] as const;

/** Lying on the back, seen from above: the whole avatar, turned a quarter, so the head is to one side and the face is up. */
function lying(r: Raster, o: PoseOptions): Posed {
    const clockwise = o.lieSide === "right";
    // Seen from the front, as from above a bed: the avatar is as it stands, the head at the top, the face toward the viewer, or, with the head at the `left`, turned right round.
    // The feet are let fall outward, as they do when resting, each toe a little further out than the row above, so the picture is wider by the room that takes.
    if (o.profile === "front") {
        const w = r.width;
        const pad = SOLE_ROOM;
        const wide = w + 2 * pad;
        const colors = [...r.colors];
        const grid = toGrid(r).map((row) => [...Array(pad).fill(0), ...row, ...Array(pad).fill(0)]);
        const lastRow = grid.map((row) => row.some(Boolean)).lastIndexOf(true);
        const middle = wide / 2;
        const soled = o.shoes && o.shoeMarks ? soles(grid, colors, o.shoes, o.shoeMarks, o.legsTop + Math.max(0, o.legRows - 1)) : undefined;
        if (soled) grid.splice(0, grid.length, ...soled);
        else FEET_OUT.forEach((by, i) => {
            const y = lastRow - (FEET_OUT.length - 1 - i);
            if (y < 0 || by === 0) return;
            const row = grid[y].slice();
            const moved = Array(wide).fill(0);
            row.forEach((v, x) => {
                if (v) moved[x < middle ? x - by : x + by] = v;
            });
            grid[y] = moved;
        });
        const upsideDown = !clockwise;
        return {
            raster: toRaster(upsideDown ? mirrored(grid).reverse() : grid, colors, wide),
            at: upsideDown ? (p) => ({ x: wide - 1 - (p.x + pad), y: grid.length - 1 - p.y }) : (p) => ({ x: p.x + pad, y: p.y }),
            seat: { x: wide / 2, y: grid.length / 2 }
        };
    }
    // From the side the face looks the way the avatar faces, so it is flipped, if need be, to look up once turned.
    const flip = (o.profile === "right" && clockwise) || (o.profile === "left" && !clockwise);
    const base = flip ? mirrored(toGrid(r)) : toGrid(r);
    const out = turned(base, clockwise);
    const h = r.height;
    const w = r.width;
    return {
        raster: toRaster(out, r.colors, h),
        at: (p) => {
            const x = flip ? w - 1 - p.x : p.x;
            return clockwise ? { x: h - 1 - p.y, y: x } : { x: p.y, y: w - 1 - x };
        },
        seat: { x: h / 2, y: w / 2 }
    };
}

/**
 * Puts an avatar in a body pose. The standing picture comes in, and so do the row where its legs begin and how many rows they have, since a
 * younger avatar has fewer. Standing is the picture as it is.
 */
export function poseAvatar(standing: Raster, o: PoseOptions): Posed {
    const posed = poseAvatarMarked(standing, o);
    const { shoes, shoeMarks } = o;
    if (!shoes || !shoeMarks) return posed;
    // Put the shoes' own colours back.
    const swap = new Map([[shoeMarks.outline, shoes.outline], [shoeMarks.base, shoes.base], [shoeMarks.shadow, shoes.shadow], [shoeMarks.highlight, shoes.highlight]]);
    return { ...posed, raster: { ...posed.raster, colors: posed.raster.colors.map((c) => swap.get(c) ?? c) } };
}

function poseAvatarMarked(standing: Raster, o: PoseOptions): Posed {
    const feet = { x: standing.width / 2, y: standing.height };
    if (o.pose === "stand") return { raster: standing, at: identity, seat: feet };
    if (o.pose === "lie") return lying(standing, o);
    // Lying prone is drawn whole by the avatar, from its parts, so the picture comes through.
    if (o.pose === "prone") return { raster: standing, at: identity, seat: feet };
    const inProfile = o.profile === "left" || o.profile === "right";
    if (o.pose === "sit") {
        if (inProfile) return sittingInProfile(standing, o, false);
        return foreshortened(standing, o, o.legRows > 3 ? 2 : 1);
    }
    // On the floor.
    if (inProfile) return sittingInProfile(standing, o, true);
    const cut = o.legRows > 3 ? 1 : 0;
    const folded = foreshortened(standing, o, cut);
    const wide = broadened(folded, o.hipTop, LAP_SPREAD);
    const unshoed = o.shoes ? unshod(wide.raster, o.shoeMarks ?? o.shoes) : wide.raster;
    // The legs are folded under the lap, so nothing of them shows below it, whatever is on the feet (a sandal leaves the leg bare, and it would show as skin between the feet).
    // The lap is at least a calf's length, which is as low as the picture goes with the feet covered.
    // A lap that ends in the row that was cut ends in the row above it.
    const lapRow = (o.lapEnd ?? 0) > o.legsTop ? (o.lapEnd ?? 0) - cut : (o.lapEnd ?? 0);
    const keep = Math.max(lapRow, o.hipTop + LAP_ROWS);
    const bare = o.lapEnd === undefined ? unshoed : toRaster(toGrid(unshoed).map((row, y) => (y > keep ? row.map(() => 0) : row)), unshoed.colors, unshoed.width);
    // The legs are as wide in every avatar, so the lap is too: the legs, less two columns at each side, the right side being two columns on from the legs it was spread from. The feet are put by it.
    const lap = [o.legColumns[0] + LAP_INSET, o.legColumns[1] + 2 * LAP_SPREAD - LAP_INSET] as const;
    const squared = o.hands ? handsBack(flatBottom(toGrid(bare), bare.colors, o.legOutline, 3, lap), 2, o.hands, o.hipTop) : flatBottom(toGrid(bare), bare.colors, o.legOutline, 3, lap);
    // The hips are not outlined: the row where the legs begin takes the colour of the row under it, so no dark line runs across level with the hands.
    const outline = o.legOutline ? bare.colors.indexOf(o.legOutline) : -1;
    const hip = o.hipTop;
    if (outline > 0 && squared[hip + 1]) squared[hip] = squared[hip].map((v, x) => (v === outline && squared[hip + 1][x] && squared[hip + 1][x] !== outline ? squared[hip + 1][x] : v));
    const flat = toRaster(squared, bare.colors, bare.width);
    const raster = o.shoes ? crossedFeet(flat, o.shoes, "both", o.legs === "splayed" && o.profile === "front") : flat;
    const grown = (raster.width - flat.width) / 2;
    return { raster, at: (q) => ({ x: wide.at(q).x + grown, y: wide.at(q).y }), seat: { x: wide.seat.x + grown, y: raster.height } };
}

/**
 * Sets a small picture (an emote) down on a picture with its bottom-middle at (x, y), growing the picture upward, left or right if it hangs over.
 * The two have their own colours, which are joined. Returns the picture and where a point of the old one is in it.
 */
export function withMark(r: Raster, mark: Raster, x: number, y: number): { raster: Raster; at: (p: Point) => Point } {
    const left = Math.round(x - mark.width / 2);
    const top = Math.round(y - mark.height);
    const padLeft = Math.max(0, -left);
    const padTop = Math.max(0, -top);
    const width = Math.max(r.width + padLeft, left + padLeft + mark.width);
    const height = r.height + padTop;
    const colors = [...r.colors];
    const index = (c: string) => {
        const found = colors.indexOf(c);
        if (found >= 0) return found;
        colors.push(c);
        return colors.length - 1;
    };
    const px = new Uint8Array(width * height);
    for (let yy = 0; yy < r.height; yy += 1) for (let xx = 0; xx < r.width; xx += 1) px[(yy + padTop) * width + xx + padLeft] = r.px[yy * r.width + xx];
    for (let yy = 0; yy < mark.height; yy += 1)
        for (let xx = 0; xx < mark.width; xx += 1) {
            const v = mark.px[yy * mark.width + xx];
            if (v) px[(top + padTop + yy) * width + left + padLeft + xx] = index(mark.colors[v]);
        }
    return { raster: { width, height, colors, px }, at: (p) => ({ x: p.x + padLeft, y: p.y + padTop }) };
}
