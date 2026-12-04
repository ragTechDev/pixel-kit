import type { ObjectInfo } from "../objects";
import type { ObjectPart } from "../objectParts";
import type { ObjectRampId } from "../ramps";
import { byParams, type Family } from "../params";
import { Board, board, flat, LOW, solid, standing } from "../paint";

/**
 * Trees, shrubs and cacti of a warm, dry country: the date palm and the cypress, the oleander and the hibiscus, an acacia, a poinciana in flower and
 * a prickly pear. Each is one object, drawn in code from a few shapes (`paint.ts`), so a species is a few lines and not a set of masks. They look the
 * same in every season, since a palm or a cactus does not turn with them, and break like other objects (`objectDamage`).
 */


/** A fixed scatter: the same pixel always gives the same number, so a crown's flecks and flowers fall in the same places every time. */
const scatter = (x: number, y: number): number => {
    let h = (Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
};

/** The inside of a shape, one pixel in from its edge: where texture may go without breaking the outline. */
const interior = (region: Board): Board => {
    const inside = board(region.width, region.height);
    for (let y = 1; y < region.height - 1; y += 1) {
        for (let x = 1; x < region.width - 1; x += 1) {
            if (region.get(x, y) && region.get(x - 1, y) && region.get(x + 1, y) && region.get(x, y - 1) && region.get(x, y + 1)) inside.set(x, y);
        }
    }
    return inside;
};

/** Leaves, as a shaded mass with flecks of dark and light in a fixed pattern, so a crown is not one flat blob. */
const foliage = (region: Board, ramp: ObjectRampId, x: number, y: number, dark = 9, light = 11): ObjectPart[] => {
    const inside = interior(region);
    const shade = board(region.width, region.height);
    const glint = board(region.width, region.height);
    for (let j = 0; j < region.height; j += 1) {
        for (let i = 0; i < region.width; i += 1) {
            if (!inside.get(i, j)) continue;
            if (scatter(i, j) % dark === 0) shade.set(i, j);
            if (scatter(i + 91, j + 53) % light === 0) glint.set(i, j);
        }
    }
    return [(solid(region, ramp, x, y)), (flat(shade, ramp, "shadow", x, y)), (flat(glint, ramp, "highlight", x, y))];
};

/** Round blobs of flower scattered over a crown, at fixed places, drawn only where there are leaves. */
const blossoms = (region: Board, ramp: ObjectRampId, tone: "shadow" | "highlight", x: number, y: number, step = 5): ObjectPart => {
    const inside = interior(region);
    const dots = board(region.width, region.height);
    for (let j = 1; j < region.height - 1; j += 1) {
        for (let i = 1; i < region.width - 1; i += 1) {
            if (inside.get(i, j) && scatter(i, j) % (step * 2) === 0 && inside.get(i + 1, j) && inside.get(i, j + 1)) dots.rect(i, j, 2, 2);
        }
    }
    return (flat(dots, ramp, tone, x, y));
};

/** A trunk: a polygon with a few rings or bands across it, in the bark's own shade. */
const trunk = (w: number, h: number, points: readonly (readonly [number, number])[], ramp: ObjectRampId, bands = 0): ObjectPart[] => {
    const b = board(w, h).polygon(points);
    const rings = board(w, h);
    if (bands) for (let y = 2; y < h; y += bands) for (let x = 0; x < w; x += 1) if (b.get(x, y)) rings.set(x, y);
    return [solid(b, ramp, 0, 0), flat(rings.clip(interior(b)), ramp, "shadow", 0, 0)];
};

/** Fronds or spears: lines from a centre out at each angle (degrees, 0 = right, -90 = up), bowing down at their ends by `droop`. */
const spokes = (b: Board, cx: number, cy: number, angles: readonly number[], length: number, droop: number, thick: number): Board => {
    for (const degrees of angles) {
        const a = (degrees * Math.PI) / 180;
        let px = cx;
        let py = cy;
        for (let s = 1; s <= 10; s += 1) {
            const t = s / 10;
            const x = cx + Math.cos(a) * length * t;
            const y = cy + Math.sin(a) * length * t + droop * t * t;
            b.line(px, py, x, y, thick);
            px = x;
            py = y;
        }
    }
    return b;
};

const range = (from: number, to: number, step: number): number[] => {
    const out: number[] = [];
    for (let v = from; v <= to; v += step) out.push(v);
    return out;
};

// ------------------------------------------------------------------ conifers

const norfolkPine = (): ObjectPart[] => {
    const parts: ObjectPart[] = [solid(board(16, 48).rect(7, 6, 2, 40), "bark", 0, 0)];
    // Tiers of flat, drooping branches, narrowest at the top, drawn from the top down so each lower tier lies over the one above.
    parts.push((solid(board(16, 48).polygon([[8, 1], [10, 8], [6, 8]]), "leaf_pine", 0, 0)));
    for (let i = 0; i < 6; i += 1) {
        const half = 3 + i * 1.7;
        const y = 8 + i * 6.5;
        parts.push((solid(board(16, 48).oval(Math.round(8 - half), Math.round(y), Math.round(half * 2), 6), "leaf_pine", 0, 0)));
    }
    return parts;
};

const cypress = (): ObjectPart[] => {
    const crown = board(10, 42).polygon([[5, 0], [8, 5], [10, 16], [10, 32], [8, 41], [2, 41], [0, 32], [0, 16], [2, 5]]);
    return [solid(board(4, 4).rect(1, 0, 2, 4), "bark", 6, 44), ...foliage(crown, "leaf_cypress", 3, 2, 8, 12)];
};

const thuja = (): ObjectPart[] => {
    const crown = board(14, 27).polygon([[7, 0], [10, 7], [13, 19], [14, 26], [0, 26], [1, 19], [4, 7]]);
    return [solid(board(4, 4).rect(1, 0, 2, 4), "bark", 6, 28), ...foliage(crown, "leaf_thuja", 1, 1, 8, 10)];
};

const montereyCypress = (): ObjectPart[] => {
    const parts = trunk(32, 48, [[13, 47], [19, 47], [18, 34], [21, 26], [17, 28], [15, 34], [12, 28], [14, 36]], "bark");
    parts.push(solid(board(32, 48).line(16, 34, 6, 24, 3).line(16, 33, 26, 22, 3).line(16, 30, 16, 20, 3), "bark", 0, 0));
    const crown = board(30, 22);
    for (const [cx, cy, rx, ry] of [[15, 8, 14, 7], [7, 13, 7, 6], [23, 13, 7, 6], [15, 4, 8, 4], [4, 9, 4, 4], [26, 9, 4, 4]] as const) crown.oval(cx - rx, cy - ry, rx * 2, ry * 2);
    return [...parts, ...foliage(crown, "leaf_cypress", 1, 3, 8, 10)];
};

// ------------------------------------------------------------------ palms and rosettes

const datePalm = (): ObjectPart[] => {
    const parts = trunk(32, 48, [[14, 47], [18, 47], [17, 17], [15, 17]], "bark_palm", 3);
    const crown = spokes(board(32, 22), 16, 12, [-178, -155, -130, -105, -80, -55, -30, -2], 15, 9, 2).disc(16, 12, 3);
    parts.push(...foliage(crown, "leaf_palm", 0, 0, 7, 9));
    // The bunch of dates under the crown.
    parts.push(solid(board(5, 5).oval(0, 0, 5, 5), "date_fruit", 13, 14), solid(board(4, 4).oval(0, 0, 4, 4), "date_fruit", 17, 15));
    return parts;
};

const fanPalm = (): ObjectPart[] => {
    const trunkPart = trunk(32, 48, [[13, 47], [19, 47], [18, 20], [14, 20]], "bark_pale", 4);
    const skirt = board(32, 48).polygon([[11, 17], [21, 17], [22, 24], [20, 23], [20, 30], [18, 26], [16, 31], [14, 26], [12, 30], [12, 23], [10, 24]]);
    const crown = spokes(board(32, 20), 16, 12, [-170, -145, -120, -95, -70, -45, -20], 13, 8, 3).disc(16, 12, 5);
    return [...trunkPart, solid(skirt, "bark_palm", 0, 0), ...foliage(crown, "leaf_palm", 0, 0, 7, 9)];
};

const spanishDagger = (): ObjectPart[] => {
    const parts: ObjectPart[] = [solid(board(16, 32).polygon([[6, 31], [10, 31], [9, 17], [7, 17]]), "bark_pale", 0, 0), solid(board(16, 32).rect(7, 4, 2, 9), "leaf_agave", 0, 0)];
    const spears = board(16, 22);
    for (const degrees of range(-170, -10, 20)) {
        const a = (degrees * Math.PI) / 180;
        const tx = 8 + Math.cos(a) * 10;
        const ty = 14 + Math.sin(a) * 10;
        const nx = -Math.sin(a) * 1.4;
        const ny = Math.cos(a) * 1.4;
        spears.polygon([[8 + nx, 14 + ny], [8 - nx, 14 - ny], [tx, ty]]);
    }
    parts.push(...foliage(spears.disc(8, 14, 2), "leaf_agave", 0, 3, 6, 8));
    // A spike of white flowers above the rosette.
    parts.push((solid(board(6, 8).oval(0, 0, 6, 8), "bloom_white", 5, 0)));
    return parts;
};

/** Reeds and bulrushes for a bank: a fan of thin green blades from the mud, two of them carrying brown cattail heads. */
const reeds = (): ObjectPart[] => {
    const blades = board(16, 32);
    const tips: readonly (readonly [number, number])[] = [[0, 16], [3, 8], [5, 13], [7, 4], [9, 11], [11, 6], [13, 12], [15, 19]];
    for (const [tx, ty] of tips) blades.line(8 + Math.sign(tx - 8) * 2, 31, tx, ty, 2);
    const heads = board(16, 32);
    for (const [tx, ty] of [[3, 8], [11, 6]] as const) heads.oval(tx - 1, ty - 6, 3, 8);
    return [...foliage(blades, "leaf_fern", 0, 0, 6, 8), solid(heads, "bark_palm", 0, 0)];
};

const dracaena = (): ObjectPart[] => {
    const parts = trunk(32, 32, [[13, 31], [19, 31], [18, 18], [14, 18]], "bark_pale", 4);
    parts.push(solid(board(32, 32).line(16, 19, 8, 12, 3).line(16, 19, 25, 12, 3).line(16, 19, 16, 9, 3), "bark_pale", 0, 0));
    const crown = board(32, 20);
    for (const [cx, cy] of [[16, 6], [7, 9], [25, 9]] as const) spokes(crown, cx, cy, range(-165, -15, 25), 7, 0, 1).disc(cx, cy, 2);
    return [...parts, ...foliage(crown, "leaf_agave", 0, 0, 6, 8)];
};

// ------------------------------------------------------------------ flowering shrubs

const oleander = (): ObjectPart[] => {
    const mass = board(16, 24);
    for (const [cx, cy, rx, ry] of [[8, 12, 6, 11], [4, 15, 3, 7], [12, 15, 3, 7]] as const) mass.oval(cx - rx, cy - ry, rx * 2, ry * 2);
    return [
        solid(board(4, 5).rect(1, 0, 2, 5), "bark", 6, 27),
        ...foliage(mass, "leaf_palm", 0, 5, 7, 9),
        ...([[2, 8], [9, 6], [4, 14], [10, 13], [6, 19], [11, 19]] as const).map(([x, y]) => (solid(board(4, 3).oval(0, 0, 4, 3), "bloom_pink", x, y + 5)))
    ];
};

const numNum = (): ObjectPart[] => {
    const mass = board(14, 11).oval(0, 0, 14, 11);
    return [
        ...foliage(mass, "leaf_dark", 1, 4, 6, 8),
        ...([[3, 6], [9, 5], [7, 9]] as const).map(([x, y]) => (solid(board(2, 2).rect(0, 0, 2, 2), "bloom_white", x, y))),
        ...([[11, 8], [4, 10]] as const).map(([x, y]) => (solid(board(2, 2).rect(0, 0, 2, 2), "bloom_red", x, y)))
    ];
};

const hibiscus = (): ObjectPart[] => {
    const mass = board(12, 12).oval(0, 0, 12, 12);
    const flower = (x: number, y: number): ObjectPart[] => [
        (solid(board(5, 5).oval(0, 0, 5, 5), "bloom_red", x, y)),
        (flat(board(1, 2).rect(0, 0, 1, 2), "bloom_yellow", "highlight", x + 2, y + 1))
    ];
    return [...foliage(mass, "leaf_palm", 2, 3, 7, 9), ...flower(2, 3), ...flower(9, 2), ...flower(6, 8)];
};

const wintersweet = (): ObjectPart[] => {
    const twigs = board(16, 32)
        .line(8, 31, 8, 20, 2).line(8, 22, 4, 12, 2).line(8, 20, 11, 10, 2).line(8, 18, 8, 6, 1)
        .line(4, 12, 2, 8, 1).line(11, 10, 14, 6, 1).line(8, 14, 5, 7, 1);
    return [
        solid(twigs, "bark_pale", 0, 0),
        ...([[1, 6], [13, 5], [7, 3], [3, 10], [10, 8], [5, 5], [11, 13], [4, 15]] as const).map(([x, y]) => (solid(board(3, 3).oval(0, 0, 3, 3), "bloom_yellow", x, y)))
    ];
};

const plumeria = (): ObjectPart[] => {
    const wood = board(32, 32).polygon([[13, 31], [19, 31], [18, 20], [14, 20]]).line(16, 21, 7, 13, 3).line(16, 21, 25, 12, 3).line(16, 20, 16, 11, 3);
    const parts: ObjectPart[] = [solid(wood, "bark_pale", 0, 0)];
    for (const [cx, cy] of [[7, 11], [25, 10], [16, 8]] as const) parts.push(...foliage(board(10, 7).oval(0, 0, 10, 7), "leaf_fern", cx - 5, cy - 3, 7, 9));
    for (const [x, y] of [[4, 16], [11, 9], [21, 14], [27, 8], [14, 3], [18, 12]] as const) parts.push((solid(board(4, 3).oval(0, 0, 4, 3), "bloom_white", x, y)), (flat(board(1, 1).rect(0, 0, 1, 1), "bloom_yellow", "highlight", x + 1, y + 1)));
    return parts;
};

// ------------------------------------------------------------------ broad trees

/** A trunk with branches reaching into the crown, for a tree 2 tiles wide and 3 tall. */
const treeWood = (lean = 0, ramp: ObjectRampId = "bark"): ObjectPart[] => [
    solid(board(32, 48).polygon([[13, 47], [19, 47], [18 + lean, 28], [14 + lean, 28]]).line(16 + lean, 29, 8, 20, 3).line(16 + lean, 29, 25, 19, 3).line(16 + lean, 28, 16, 16, 3), ramp, 0, 0)
];

const ovals = (w: number, h: number, list: readonly (readonly [number, number, number, number])[]): Board => {
    const b = board(w, h);
    for (const [cx, cy, rx, ry] of list) b.oval(Math.round(cx - rx), Math.round(cy - ry), Math.round(rx * 2), Math.round(ry * 2));
    return b;
};

const acacia = (): ObjectPart[] => [
    solid(board(32, 48).polygon([[14, 47], [18, 47], [18, 28], [16, 20], [14, 28]]).line(16, 24, 7, 16, 2).line(16, 24, 26, 15, 2), "bark", 0, 0),
    ...foliage(ovals(30, 18, [[15, 10, 15, 5], [8, 6, 6, 4], [22, 6, 7, 4], [15, 4, 8, 3]]), "leaf_acacia", 1, 5, 8, 10)
];

const royalPoinciana = (): ObjectPart[] => {
    const crown = ovals(30, 24, [[15, 13, 14, 10], [7, 16, 7, 6], [24, 16, 7, 6], [15, 6, 9, 5]]);
    return [...treeWood(0), ...foliage(crown, "leaf_fern", 1, 3, 9, 11), blossoms(crown, "bloom_scarlet", "shadow", 1, 3, 4), blossoms(crown, "bloom_scarlet", "highlight", 1, 3, 6)];
};

const lebbeck = (): ObjectPart[] => {
    const crown = ovals(30, 24, [[15, 12, 14, 9], [6, 14, 6, 7], [25, 14, 6, 7], [10, 6, 7, 5], [21, 6, 7, 5]]);
    return [...treeWood(1), ...foliage(crown, "leaf_acacia", 1, 3, 8, 7), blossoms(crown, "pod_tan", "shadow", 1, 3, 9)];
};

const weepingWattle = (): ObjectPart[] => {
    const crown = ovals(30, 18, [[15, 8, 14, 7], [7, 9, 6, 5], [24, 9, 6, 5]]);
    // The branches hang down in strands, round the edge of the crown and part way in.
    for (const x of [2, 5, 8, 11, 14, 17, 20, 23, 26, 28]) crown.line(x, 12, x, 14 + ((x * 5) % 7) + 6, 1);
    return [...treeWood(0), ...foliage(crown, "leaf_acacia", 1, 6, 9, 9), blossoms(crown, "bloom_yellow", "highlight", 1, 6, 4)];
};

const coralTree = (): ObjectPart[] => {
    const parts = treeWood(0);
    for (const [cx, cy] of [[9, 20], [24, 19], [16, 12]] as const) parts.push(...foliage(ovals(12, 8, [[6, 4, 6, 4]]), "leaf_fern", cx - 6, cy - 4, 7, 9));
    for (const [x, y] of [[4, 11], [11, 6], [19, 3], [26, 8], [22, 14]] as const) parts.push((solid(board(3, 7).polygon([[1.5, 0], [3, 2], [3, 7], [0, 7], [0, 2]]), "bloom_red", x, y)));
    return parts;
};

const camelFoot = (): ObjectPart[] => {
    const crown = ovals(28, 22, [[14, 11, 13, 10], [6, 14, 6, 6], [22, 14, 6, 6]]);
    return [...treeWood(0), ...foliage(crown, "leaf_fern", 2, 5, 9, 11), blossoms(crown, "bloom_magenta", "highlight", 2, 5, 4), blossoms(crown, "bloom_pink", "highlight", 2, 5, 7)];
};

const rosewood = (): ObjectPart[] => {
    const crown = ovals(30, 26, [[15, 13, 14, 12], [6, 16, 6, 8], [25, 16, 6, 8]]);
    return [...treeWood(0, "bark_red"), ...foliage(crown, "leaf_dark", 1, 3, 6, 9)];
};

// ------------------------------------------------------------------ cacti

const pricklyPear = (): ObjectPart[] => {
    const pad = (x: number, y: number, w: number, h: number): ObjectPart => solid(board(w, h).oval(0, 0, w, h), "cactus_pad", x, y);
    return [
        pad(4, 8, 9, 7),
        pad(1, 2, 7, 8),
        pad(8, 1, 7, 8),
        flat(board(16, 16).set(5, 10).set(9, 11).set(3, 5).set(5, 4).set(11, 3).set(12, 6), "bloom_white", "highlight", 0, 0),
        (solid(board(2, 2).rect(0, 0, 2, 2), "bloom_pink", 2, 1)),
        (solid(board(2, 2).rect(0, 0, 2, 2), "bloom_pink", 12, 0))
    ];
};

const columnarCactus = (): ObjectPart[] => {
    const body = board(16, 32).soft(5, 5, 6, 26).plus(board(16, 32).soft(1, 14, 4, 3)).plus(board(16, 32).soft(1, 8, 3, 8)).plus(board(16, 32).soft(11, 18, 4, 3)).plus(board(16, 32).soft(12, 11, 3, 9));
    const ribs = board(16, 32).rect(7, 6, 1, 24).rect(9, 6, 1, 24).rect(2, 9, 1, 6).rect(13, 12, 1, 7);
    return [solid(body, "cactus", 0, 0), flat(ribs.clip(interior(body)), "cactus", "shadow", 0, 0), (solid(board(4, 3).oval(0, 0, 4, 3), "bloom_pink", 6, 2))];
};

const barrelCactus = (): ObjectPart[] => {
    const body = board(16, 16).oval(3, 5, 10, 10);
    return [solid(body, "cactus", 0, 0), flat(board(16, 16).rect(6, 6, 1, 8).rect(8, 6, 1, 8).rect(10, 7, 1, 6).rect(4, 8, 1, 4).clip(interior(body)), "cactus", "shadow", 0, 0), (solid(board(4, 3).oval(0, 0, 4, 3), "bloom_yellow", 6, 3))];
};

const cactusCluster = (): ObjectPart[] => [
    solid(board(4, 7).soft(0, 0, 4, 7), "cactus_pad", 2, 8),
    solid(board(4, 11).soft(0, 0, 4, 11), "cactus", 6, 4),
    solid(board(4, 6).soft(0, 0, 4, 6), "cactus_pad", 10, 9),
    flat(board(1, 7).rect(0, 0, 1, 7), "cactus", "shadow", 7, 5),
    (solid(board(3, 2).oval(0, 0, 3, 2), "bloom_pink", 6, 3))
];

// ------------------------------------------------------------------ the catalogue

const tall = (w: number, h: number): ObjectInfo => standing(w, h, [...Array.from({ length: h - 1 }, () => ".".repeat(w)), "#".repeat(w)]);
const low: ObjectInfo = standing(1, 1, ["#"], LOW + 2);

interface Species {
    readonly draw: () => ObjectPart[];
    readonly info: ObjectInfo;
}

/** One family of plants: a `species` parameter chooses the plant, and the footprint follows it. */
const kind = (species: Record<string, Species>): Family => {
    const parts = byParams((p) => species[p.species!]!.draw());
    return { params: { species: Object.keys(species) }, info: (p) => species[p.species!]!.info, parts };
};

export const plantFamilies = {
    palm: kind({ date_palm: { draw: datePalm, info: tall(2, 3) }, fan_palm: { draw: fanPalm, info: tall(2, 3) } }),
    conifer: kind({
        norfolk_pine: { draw: norfolkPine, info: tall(1, 3) },
        cypress: { draw: cypress, info: tall(1, 3) },
        thuja: { draw: thuja, info: tall(1, 2) },
        monterey_cypress: { draw: montereyCypress, info: tall(2, 3) }
    }),
    shade_tree: kind({
        acacia: { draw: acacia, info: tall(2, 3) },
        royal_poinciana: { draw: royalPoinciana, info: tall(2, 3) },
        lebbeck: { draw: lebbeck, info: tall(2, 3) },
        weeping_wattle: { draw: weepingWattle, info: tall(2, 3) },
        coral_tree: { draw: coralTree, info: tall(2, 3) },
        camel_foot: { draw: camelFoot, info: tall(2, 3) },
        rosewood: { draw: rosewood, info: tall(2, 3) }
    }),
    shrub: kind({
        oleander: { draw: oleander, info: tall(1, 2) },
        num_num: { draw: numNum, info: low },
        hibiscus: { draw: hibiscus, info: low },
        wintersweet: { draw: wintersweet, info: tall(1, 2) },
        plumeria: { draw: plumeria, info: tall(2, 2) },
        reeds: { draw: reeds, info: tall(1, 2) }
    }),
    succulent: kind({ spanish_dagger: { draw: spanishDagger, info: tall(1, 2) }, dracaena: { draw: dracaena, info: tall(2, 2) } }),
    cactus: kind({
        prickly_pear: { draw: pricklyPear, info: low },
        columnar_cactus: { draw: columnarCactus, info: tall(1, 2) },
        barrel_cactus: { draw: barrelCactus, info: low },
        cactus_cluster: { draw: cactusCluster, info: low }
    })
} as const satisfies Record<string, Family>;
export type PlantId = keyof typeof plantFamilies;
