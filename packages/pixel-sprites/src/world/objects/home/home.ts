import { rugClothMask } from "../../masks/objects/rug/cloth.mask";
import { rugRingMask } from "../../masks/objects/rug/ring.mask";
import { deskLaptopDrawerMask } from "../../masks/objects/deskLaptop/drawer.mask";
import { deskLaptopLegMask } from "../../masks/objects/deskLaptop/leg.mask";
import { deskLaptopTopMask } from "../../masks/objects/deskLaptop/top.mask";
import { produceCrateCrateMask } from "../../masks/objects/produceCrate/crate.mask";
import { produceCrateSlatsMask } from "../../masks/objects/produceCrate/slats.mask";
import type { ObjectPart } from "../objectParts";
import { board, flat, ground, LOW, solid, standing } from "../paint";
import { byParams, clothColors, type Family, type ObjectParams } from "../params";

/**
 * Things for the floor and the furniture of a home or a tent: a rug (a pattern and a size), a mattress (a size), a stool, a tray table or a
 * folding one, and a prayer mat. Each is one item, drawn in code from whole pixels (`paint.ts`), so a rug comes in every pattern and size
 * without a mask for each.
 */

// ------------------------------------------------------------------ rugs

/** The patterns a rug can have: `ring` is the original, a gold ring on red cloth. */
export const rugPatterns = ["ring", "plain", "stripe", "diamond", "border", "check"] as const;
export type RugPattern = (typeof rugPatterns)[number];

/** The sizes of a rug, in tiles: medium is two by two, small one by one, wide two by one and large three by two. */
export const rugSizes = { medium: [2, 2], small: [1, 1], wide: [2, 1], large: [3, 2] } as const;
export type RugSize = keyof typeof rugSizes;

/** The rug's own size in pixels, a little inside its tiles, so a rug never touches its neighbour. */
const rugBox = (size: RugSize): { w: number; h: number; x: number; y: number } => {
    const [tw, th] = rugSizes[size];
    const w = tw * 16 - 4;
    const h = size === "small" ? 9 : size === "wide" ? 10 : th * 16 - 8;
    return { w, h, x: 2, y: Math.floor((th * 16 - h) / 2) };
};

const rugParts = (params: ObjectParams): ObjectPart[] => {
    const pattern = params.pattern as RugPattern;
    const size = params.size as RugSize;
    if (pattern === "ring" && size === "medium") return [{ mask: rugClothMask, ramp: "cloth_red", x: 2, y: 2 }, { mask: rugRingMask, ramp: "gold", x: 6, y: 6 }];
    const { w, h, x, y } = rugBox(size);
    const parts: ObjectPart[] = [solid(board(w, h).soft(0, 0, w, h), "cloth_red", x, y)];
    // The inside of the rug: where a pattern may be drawn, kept off the border.
    const inner = (inset: number) => board(w, h).rect(inset, inset, w - inset * 2, h - inset * 2);
    if (pattern === "ring") {
        parts.push(flat(inner(3).minus(inner(4)), "gold", "highlight", x, y));
    } else if (pattern === "plain") {
        // A fine line round the edge, nothing else.
        parts.push(flat(inner(1).minus(inner(2)), "cloth_red", "shadow", x, y));
    } else if (pattern === "stripe") {
        const b = board(w, h);
        for (let row = 2; row < h - 2; row += 4) b.rect(2, row, w - 4, 2);
        parts.push(flat(b, "cloth_white", "shadow", x, y));
    } else if (pattern === "diamond") {
        const b = board(w, h);
        const step = size === "small" ? 6 : 8;
        for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if ((i + j) % step === 0 || (i - j + 400) % step === 0) b.set(i, j);
        parts.push(flat(b.clip(inner(2)), "gold", "highlight", x, y));
    } else if (pattern === "border") {
        parts.push(flat(inner(2).minus(inner(3)), "gold", "highlight", x, y));
        if (w >= 20 && h >= 14) parts.push(flat(inner(5).minus(inner(6)), "cloth_white", "shadow", x, y));
    } else {
        const b = board(w, h);
        for (let j = 2; j < h - 2; j += 1) for (let i = 2; i < w - 2; i += 1) if ((Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0) b.set(i, j);
        parts.push(flat(b, "cloth_red", "shadow", x, y));
    }
    return parts;
};

const rug: Family = {
    params: { pattern: rugPatterns, size: Object.keys(rugSizes) },
    info: (p) => ground(rugSizes[p.size as RugSize][0], rugSizes[p.size as RugSize][1]),
    parts: byParams(rugParts),
    color: { names: clothColors, ramps: () => ["cloth_red"] }
};

// ------------------------------------------------------------------ mattresses

/** Quilting: short stitches in rows across a body, in a darker tone of the cloth. */
const stitches = (w: number, h: number, rows: readonly number[], inset = 3) => {
    const b = board(w, h);
    for (const y of rows) for (let x = inset; x < w - inset; x += 4) b.rect(x, y, 2, 1);
    return b;
};

export const mattressSizes = ["single", "double"] as const;

const mattress: Family = {
    params: { size: mattressSizes },
    info: (p) => (p.size === "double" ? ground(2, 2) : ground(1, 2)),
    parts: byParams((p) =>
        p.size === "double"
            ? [
                solid(board(30, 30).soft(0, 0, 30, 30), "cloth_red", 1, 1),
                flat(stitches(30, 30, [15, 21, 27], 3), "cloth_red", "shadow", 1, 1),
                solid(board(11, 7).oval(0, 0, 11, 7), "cloth_white", 4, 3),
                solid(board(11, 7).oval(0, 0, 11, 7), "cloth_white", 17, 3)
            ]
            : [
                solid(board(14, 30).soft(0, 0, 14, 30), "cloth_red", 1, 1),
                flat(stitches(14, 30, [13, 19, 25], 3), "cloth_red", "shadow", 1, 1),
                solid(board(10, 6).oval(0, 0, 10, 6), "cloth_white", 3, 3)
            ]),
    color: { names: clothColors, ramps: () => ["cloth_red"] }
};

// ------------------------------------------------------------------ stool, tables, prayer mat

const stool: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(2, 5).rect(0, 0, 2, 5), "wood", 3, 10),
        solid(board(2, 5).rect(0, 0, 2, 5), "wood", 11, 10),
        solid(board(12, 6).oval(0, 0, 12, 6), "wood_light", 2, 5),
        flat(board(8, 2).oval(0, 0, 8, 2), "wood_light", "highlight", 4, 6)
    ]
};

/** A table for a tent: a low round tray on iron legs, or a white folding table. */
const campTable: Family = {
    params: { style: ["tray", "folding"] },
    info: (p) => (p.style === "folding" ? standing(2, 1, ["##"]) : standing(1, 1, ["#"], LOW + 2)),
    parts: byParams((p) =>
        p.style === "folding"
            ? [
                solid(board(2, 6).rect(0, 0, 2, 6), "steel", 4, 9),
                solid(board(2, 6).rect(0, 0, 2, 6), "steel", 26, 9),
                solid(board(28, 6).soft(0, 0, 28, 6), "plastic_white", 2, 4),
                flat(board(24, 1).rect(0, 0, 24, 1), "plastic_white", "shadow", 4, 8)
            ]
            : [
                solid(board(2, 6).rect(0, 0, 2, 6), "cast_iron", 3, 9),
                solid(board(2, 6).rect(0, 0, 2, 6), "cast_iron", 11, 9),
                solid(board(14, 7).oval(0, 0, 14, 7), "copper", 1, 4),
                flat(board(10, 3).oval(0, 0, 10, 3), "copper", "highlight", 3, 6)
            ])
};

const prayerMat: Family = {
    params: {},
    info: () => ground(1, 2),
    parts: () => {
        const w = 10;
        const h = 28;
        const arch = board(w, h).polygon([[1, 9], [1, 6], [2.5, 3], [5, 1.5], [7.5, 3], [9, 6], [9, 9]]);
        const archInner = board(w, h).polygon([[2, 9], [2, 6.5], [3, 4], [5, 2.8], [7, 4], [8, 6.5], [8, 9]]);
        const ring = board(w, h).rect(1, 1, w - 2, h - 2).minus(board(w, h).rect(2, 2, w - 4, h - 4));
        return [
            solid(board(w, h).soft(0, 0, w, h), "book_green", 3, 2),
            flat(ring.copy().minus(board(w, h).rect(0, 0, w, 11)), "gold", "highlight", 3, 2),
            flat(arch.copy().minus(archInner), "gold", "highlight", 3, 5),
            flat(board(w, 2).rect(3, 0, 4, 1), "gold", "highlight", 3, 23)
        ];
    },
    color: { names: clothColors, ramps: () => ["book_green"] }
};

// ------------------------------------------------------------------ shelf, desk, crate

const woodColors = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "grey"] as const;

/**
 * A tall open shelf with three levels, empty: the same shelf is a bookshelf, a pantry or a shop's shelf, depending on what a game puts on it. The
 * level floors are at pixels 10, 19 and 28 of its 1x2 tiles.
 */
const shelf: Family = {
    params: {},
    info: () => standing(1, 2, ["#", "#"]),
    parts: () => {
        const frame = board(14, 30).rect(0, 0, 14, 30);
        const open = board(14, 30);
        for (const y of [2, 11, 20]) open.rect(1, y, 12, 7);
        return [solid(frame.copy().minus(open), "wood", 1, 1), flat(open, "wood", "shadow", 1, 1)];
    },
    color: { names: woodColors, ramps: () => ["wood"] }
};

/** A desk, with a drawer and nothing on it. Its top is at pixel 7 of its 2x1 tiles. */
const desk: Family = {
    params: {},
    info: () => standing(2, 1, ["##"]),
    parts: () => [
        { mask: deskLaptopLegMask, ramp: "wood", x: 2, y: 10 },
        { mask: deskLaptopLegMask, ramp: "wood", x: 27, y: 10 },
        { mask: deskLaptopDrawerMask, ramp: "wood", tone: "shadow", x: 4, y: 11 },
        { mask: deskLaptopTopMask, ramp: "wood_light", x: 1, y: 7 }
    ]
};

/** A wooden crate, empty: it holds fruit, vegetables or anything else a game draws in it. */
const crate: Family = {
    params: {},
    info: () => standing(1, 1, ["#"]),
    parts: () => [
        { mask: produceCrateCrateMask, ramp: "wood", x: 1, y: 7 },
        { mask: produceCrateSlatsMask, ramp: "wood", tone: "shadow", x: 1, y: 10 },
        { mask: produceCrateSlatsMask, ramp: "wood", tone: "shadow", x: 1, y: 13 }
    ]
};

export const homeFamilies = { rug, mattress, stool, camp_table: campTable, prayer_mat: prayerMat , shelf, desk, crate } as const satisfies Record<string, Family>;
export type HomeId = keyof typeof homeFamilies;
