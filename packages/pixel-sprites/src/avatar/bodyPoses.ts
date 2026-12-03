import type { Raster } from "../core/compose";

/**
 * How the body is held. `stand` is the avatar as it is drawn, on its feet. `sit` is on a seat (a stool, a chair, the edge of a bed): the thighs run
 * toward the viewer, so from the front they are short and the lower legs hang below. `sitFloor` is on the ground, with the legs `crossed` or out
 * `tucked`. `lie` is on the back, seen from above, with the head to the `left` or the `right`.
 *
 * A pose is made from the avatar itself, once its hair, face, skin and clothes are drawn, so every look, outfit and growth stage has all of them.
 */
export const bodyPoses = { stand: 1, sit: 1, sitFloor: 1, lie: 1 } as const;
export type BodyPose = keyof typeof bodyPoses;

/** How the legs are when sitting on the floor. */
export const floorLegs = { crossed: 1, tucked: 1 } as const;
export type FloorLegs = keyof typeof floorLegs;

/** Which end of the avatar the head is at when lying down. */
export const lieSides = { left: 1, right: 1 } as const;
export type LieSide = keyof typeof lieSides;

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
    /** The colours of the shoes, or none when the clothes cover the feet. Cross-legged, the feet stick out flat at the ends of the legs. */
    /** Where the hands are in the standing picture, which has a filled pixel for each pixel of hand. */
    readonly hands?: { readonly width: number; readonly px: Uint8Array };
    /** The outline colour of what is worn on the legs, for the edge they rest on. */
    readonly legOutline?: string;
    readonly shoes?: { readonly outline: string; readonly base: string; readonly shadow: string; readonly highlight: string };
    /** The first and last column the legs, and anything worn on them, fill in the standing picture. */
    readonly legColumns: readonly [number, number];
}

const identity = (p: Point) => p;

/** Takes `count` rows out of the legs, just below the first one, so the lower leg and the foot stay whole. Points below them move up. */
function foreshortened(r: Raster, o: PoseOptions, count: number, lift = false): Posed {
    const grid = toGrid(r);
    const cut = Math.max(0, Math.min(count, o.legRows - 1));
    // `lift` also takes out the row above the legs, so the legs and feet end a pixel higher.
    const up = lift ? 1 : 0;
    const rows = grid.filter((_, y) => (y < o.legsTop + 1 && !(lift && y === o.legsTop)) || y >= o.legsTop + 1 + cut);
    const raster = toRaster(rows, r.colors, r.width);
    const [lo, hi] = columnsOf(rows);
    return {
        raster,
        at: (p) => ({ x: p.x, y: p.y >= o.legsTop + 1 + cut ? p.y - cut - up : p.y }),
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
        const left = row.slice(lo, mid + 1);
        const right = row.slice(mid + 1, hi + 1);
        const next = Array(w).fill(0);
        const start = lo + by - by;
        [...left, ...Array(by * 2).fill(row[mid]), ...right].forEach((v, i) => (next[start + i] = v));
        return next;
    });
    return { raster: toRaster(out, p.raster.colors, w), at: (q) => ({ x: p.at(q).x + by, y: p.at(q).y }), seat: { x: p.seat.x + by, y: p.seat.y } };
}

/**
 * Makes the lowest row a flat edge as wide as the legs above it, so the legs, not the feet, are what touches the floor: a cross-legged avatar has its feet
 * tucked in. The row is in the outline colour, which is the colour of the old lowest row.
 */
function flatBottom(grid: Grid, colors: readonly string[], outlineColor?: string, inset = 1): Grid {
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    if (last < 1) return grid;
    const counts = new Map<number, number>();
    for (const v of grid[last]) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
    const given = outlineColor ? colors.indexOf(outlineColor) : -1;
    const outline = given > 0 ? given : [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!outline) return grid;
    // The legs are a pixel narrower than the widest thing near them (the hands), at each side.
    const [wide0, wide1] = columnsOf(grid.slice(Math.max(0, last - 2), last));
    const lo = wide0 + inset;
    const hi = wide1 - inset;
    const out = grid.slice(0, last + 1).map((row) => [...row]);
    out[last] = out[last].map((_, x) => (x >= lo && x <= hi ? outline : 0));
    // Anything of the legs beyond that is cut, and no gap is left inside them: a pixel with nothing takes what is above it, or beside it.
    for (let y = Math.max(1, last - 3); y < last; y += 1) {
        for (let x = 0; x < out[y].length; x += 1) {
            if (x < lo || x > hi) {
                if (y >= last - 1) out[y][x] = 0;
            } else if (!out[y][x]) out[y][x] = out[y - 1][x] || out[y][x - 1] || out[y][x + 1];
        }
    }
    return out;
}

/**
 * Brings the hands in. Spreading the legs moved the hands out with the rows they are in, so they are now beyond the arms; this puts each back, `by`
 * pixels nearer the body: whatever is outside the legs' edge in the rows above the feet, which is the hand, is moved in over the leg.
 */
function handsIn(grid: Grid, by: number): Grid {
    let last = grid.length - 1;
    while (last > 0 && grid[last].every((v) => !v)) last -= 1;
    const [lo, hi] = columnsOf([grid[last]]);
    const out = grid.map((row) => [...row]);
    for (let y = Math.max(0, last - 3); y <= last - 2; y += 1) {
        const row = grid[y];
        const [rowLo, rowHi] = columnsOf([row]);
        if (!Number.isFinite(rowLo)) continue;
        for (let x = rowLo; x <= lo; x += 1) out[y][x] = 0;
        for (let x = hi; x <= rowHi; x += 1) out[y][x] = 0;
        for (let x = rowLo; x <= lo; x += 1) if (row[x]) out[y][x + by] = row[x];
        for (let x = hi; x <= rowHi; x += 1) if (row[x]) out[y][x - by] = row[x];
    }
    return out;
}

/**
 * Tucked: the legs are a row longer at the top, where they meet the body, and the legs and feet end a row higher. In the columns of the legs the first
 * row of fill is repeated and the legs begin a row higher, which takes up the row they were lowered by. The hands do not move, in any view, so they
 * are put back over the legs where they were.
 */
function raisedLegs(p: Posed, o: PoseOptions): Posed {
    const g = toGrid(p.raster);
    const y0 = Math.min(o.hipTop, g.length - 1);
    const ys = Math.min(y0 + 1, g.length - 1);
    const [a, b] = o.legColumns;
    const out = g.map((row) => [...row]);
    for (let x = a; x <= b; x += 1)
        for (let y = 1; y < g.length; y += 1) {
            const from = y < y0 - 1 ? y : y === y0 - 1 ? y0 : y <= ys ? ys : y;
            if (y >= y0 - 1) out[y][x] = g[from]?.[x] ?? 0;
        }
    const hands = o.hands;
    if (hands)
        for (let y = 0; y < g.length; y += 1)
            for (let x = 0; x < p.raster.width; x += 1) if (hands.px[y * hands.width + x]) out[y][x] = g[y][x];
    return { raster: toRaster(out, p.raster.colors, p.raster.width), at: p.at, seat: p.seat };
}

/**
 * Cross-legged, the feet are not under the legs: each is a flat shoe in line with the leg, on the floor, sticking out at the end of it. The shoes
 * that were drawn (square, under the legs) are painted over with the colour of the legs next to them, then a new shoe is put on each end of the
 * lowest row: one at each side from the front or the back, and one in front in profile.
 */
function unshod(r: Raster, shoes: NonNullable<PoseOptions["shoes"]>): Raster {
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

function crossedFeet(r: Raster, shoes: NonNullable<PoseOptions["shoes"]>, sides: "both" | "right"): Raster {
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
    const extra = sides === "both" ? 1 : 0;
    const width = grid[0].length + extra * 2;
    const shifted = grid.map((row) => [...Array(extra).fill(0), ...row, ...Array(extra).fill(0)]);
    const base = index(shoes.base);
    if (sides === "both") {
        shifted[last - 1][lo + extra - 1] = base;
        shifted[last - 1][hi + extra + 1] = base;
    } else shifted[last - 1][hi] = base;
    return { width, height: r.height, colors, px: Uint8Array.from(shifted.flat()) };
}

/**
 * Sitting in profile: the legs are short, as they are from the front, and the lower leg and the foot are moved forward of the hip, a row at a time,
 * so the knee is bent toward the way the avatar faces. On the floor the legs reach out in front, by more.
 */
function sittingInProfile(r: Raster, o: PoseOptions, onFloor: boolean): Posed {
    const facingRight = o.profile !== "left";
    const crossed = onFloor && o.legs === "crossed";
    const short = onFloor && !crossed ? o.legRows - 1 : o.legRows > 3 ? 2 : 1;
    const shortened = foreshortened(r, o, short, onFloor && !crossed);
    const folded = onFloor && !crossed ? raisedLegs(shortened, o) : shortened;
    const base = facingRight ? toGrid(folded.raster) : mirrored(toGrid(folded.raster));
    // The rows from the first leg row down step forward: one column for the lower leg, two for the foot, and more on the floor.
    const steps = onFloor && !crossed ? [1, 1, 1] : onFloor ? [1, 2, 3, 4] : [1, 1, 2];
    const legStart = o.legsTop + 1;
    const lowest = base.length - 1;
    const reach = Math.max(...steps.slice(0, Math.min(steps.length, base.length - legStart)), 0);
    const w = folded.raster.width + reach;
    const grid = base.map((row) => [...row, ...Array(reach).fill(0)]);
    for (let y = legStart; y <= lowest; y += 1) {
        const from = lowest - y; // counted up from the foot
        const step = steps[Math.min(steps.length - 1, steps.length - 1 - from)] ?? 0;
        const moved = Array(w).fill(0);
        base[y].forEach((v, x) => v && (moved[x + Math.max(0, step)] = v));
        grid[y] = moved;
    }
    const stepped = crossed && o.shoes ? toGrid(unshod(toRaster(grid, r.colors, w), o.shoes)) : grid;
    const flat = crossed ? flatBottom(stepped, r.colors, o.legOutline) : grid;
    const final = facingRight ? flat : mirrored(flat);
    const shift = facingRight ? 0 : reach;
    const seatX = facingRight ? folded.seat.x : folded.seat.x + reach;
    let raster = toRaster(final, r.colors, w);
    let extra = 0;
    if (crossed && o.shoes) {
        // The foot goes on the end that faces front: the right, or the left once flipped back.
        const turnedRight = facingRight ? raster : toRaster(mirrored(toGrid(raster)), raster.colors, raster.width);
        const footed = crossedFeet(turnedRight, o.shoes, "right");
        extra = footed.width - raster.width;
        raster = facingRight ? footed : toRaster(mirrored(toGrid(footed)), footed.colors, footed.width);
    }
    return {
        raster,
        at: (p) => ({ x: p.x + shift + (facingRight ? 0 : extra), y: folded.at(p).y }),
        seat: { x: seatX + (facingRight ? 0 : extra), y: onFloor ? final.length : o.legsTop }
    };
}

/** Lying on the back, seen from above: the whole avatar, turned a quarter, so the head is to one side and the face is up. */
function lying(r: Raster, o: PoseOptions): Posed {
    const clockwise = o.lieSide === "right";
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
    const feet = { x: standing.width / 2, y: standing.height };
    if (o.pose === "stand") return { raster: standing, at: identity, seat: feet };
    if (o.pose === "lie") return lying(standing, o);
    const inProfile = o.profile === "left" || o.profile === "right";
    if (o.pose === "sit") {
        if (inProfile) return sittingInProfile(standing, o, false);
        return foreshortened(standing, o, o.legRows > 3 ? 2 : 1);
    }
    // On the floor.
    if (inProfile) return sittingInProfile(standing, o, true);
    if (o.legs === "tucked") return raisedLegs(foreshortened(standing, o, o.legRows - 1, true), o);
    const folded = foreshortened(standing, o, o.legRows > 3 ? 2 : 1);
    const wide = broadened(folded, o.hipTop, 2);
    const bare = o.shoes ? unshod(wide.raster, o.shoes) : wide.raster;
    const flat = toRaster(handsIn(flatBottom(toGrid(bare), bare.colors, o.legOutline, 3), 2), bare.colors, bare.width);
    const raster = o.shoes ? crossedFeet(flat, o.shoes, "both") : flat;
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
