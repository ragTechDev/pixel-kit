import type { PixelMask } from "../../core/maskUtils";
import { rampFromHex, type HexColor } from "../../core/customColor";
import type { Ramp } from "../../core/sprite";
import { animalCoats } from "../palette";
import { flat, own } from "./helpers";
import { generator } from "../random";
import type { AnimalPart, AnimalTraits, AnimalView } from "./types";

/** The parts of a dog a marking is painted over. */
export type MarkedPart = "body" | "head" | "snout" | "leg";

/** The colour each marking is by default: white socks and chest, tan points, a dark saddle, and dark spots, stripes and patches. A `dogMarkingColor` replaces it. */
function markingRamp(t: AnimalTraits, coat: Ramp): Ramp {
    if (t.dogMarkingColor) return rampFromHex(t.dogMarkingColor as HexColor);
    switch (t.dogMarking) {
        case "tuxedo":
            return animalCoats.white;
        case "points":
            return animalCoats.tan;
        case "brindle":
            return own(coat.outline);
        default:
            return animalCoats.black;
    }
}

/** A mask of the cells of a shape that are filled and picked, to paint over it. */
function cells(shape: PixelMask, pick: (x: number, y: number, w: number, h: number) => boolean): PixelMask {
    const w = shape[0].length;
    const h = shape.length;
    return shape.map((row, y) => [...row].map((c, x) => (c === "1" && pick(x, y, w, h) ? "1" : "0")).join(""));
}

const scattered = new WeakMap<PixelMask, Map<string, PixelMask>>();

/**
 * Small spots over a shape, as a mask of the same size: single pixels (a dalmatian's) or little patches of two to four (a merle's), each at least `spacing` apart and never on the edge of the
 * shape, so the outline stays clear. They are made from `seed` alone (the same seed is always the same spots on the same shape, and `salt` tells one shape from another).
 */
function scatter(shape: PixelMask, seed: number, salt: number, spacing: number, patch: boolean): PixelMask {
    const key = `${seed}:${salt}:${spacing}:${patch}`;
    let byKey = scattered.get(shape);
    if (!byKey) scattered.set(shape, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;
    const on = (x: number, y: number) => shape[y]?.[x] === "1";
    const room = (x: number, y: number) => on(x, y) && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(x + dx, y + dy)));
    const rnd = generator(Math.imul(seed + 1, 2654435761) ^ Math.imul(salt + 1, 40503));
    const open: [number, number][] = [];
    for (let y = 0; y < shape.length; y += 1) for (let x = 0; x < shape[0].length; x += 1) if (room(x, y)) open.push([x, y]);
    for (let i = open.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rnd() * (i + 1));
        [open[i], open[j]] = [open[j], open[i]];
    }
    const spot = shape.map((row) => Array<boolean>(row.length).fill(false));
    const centres: [number, number][] = [];
    for (const [x, y] of open) {
        if (centres.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < spacing)) continue;
        centres.push([x, y]);
        spot[y][x] = true;
        if (patch) {
            // A patch is the centre and one to three of its neighbours.
            for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (room(x + dx, y + dy) && rnd() < 0.55) spot[y + dy][x + dx] = true;
        }
    }
    const rows = spot.map((row) => row.map((v) => (v ? "1" : "0")).join(""));
    byKey.set(key, rows);
    return rows;
}

/**
 * Which cells of a part a marking covers: the feet and the muzzle for white socks and tan points, the middle of the chest, the upper half of the back for a saddle, diagonal stripes for a brindle,
 * and scattered spots from `spotSeed` (each shape its own, by `salt`) for a merle and a spotted dog. A `view` of the front shows a blaze up the face; from behind there is no chest or face to mark.
 */
function coverage(t: AnimalTraits, part: MarkedPart, shape: PixelMask, view: AnimalView, salt: number): PixelMask | undefined {
    switch (t.dogMarking) {
        case "tuxedo":
            if (part === "leg") return cells(shape, (_x, y, _w, h) => y >= h - 2);
            if (part === "snout") return cells(shape, () => true);
            if (part === "head") return view === "front" ? cells(shape, (x, y, w) => y <= 3 && (x === w / 2 - 1 || x === w / 2)) : undefined;
            if (part === "body") {
                if (view === "front") return cells(shape, (x, y, w, h) => y >= h - 4 && (x === w / 2 - 1 || x === w / 2));
                return view === "side" ? cells(shape, (x, y, w, h) => x >= w - 4 && y >= h / 2) : undefined;
            }
            return undefined;
        case "points":
            if (part === "leg") return cells(shape, (_x, y, _w, h) => y >= h - 2);
            return part === "snout" ? cells(shape, () => true) : undefined;
        case "saddle":
            if (part === "body") return cells(shape, (_x, y, _w, h) => y < Math.ceil(h / 2));
            return part === "snout" ? cells(shape, () => true) : undefined;
        case "brindle":
            return part === "snout" ? undefined : cells(shape, (x, y) => (x + y) % 4 === 0);
        case "merle":
            return part === "body" || part === "head" ? scatter(shape, t.spotSeed, salt, 2.8, true) : undefined;
        case "spotted":
            if (part === "body") return scatter(shape, t.spotSeed, salt, 2, false);
            return part === "head" ? cells(scatter(shape, t.spotSeed, salt, 2.6, false), (_x, y) => y <= 1) : undefined;
        default:
            return undefined;
    }
}

/**
 * The marking painted over a part of a dog, as flat parts in the marking's colour at the same place (none if the dog is unmarked or the marking does not reach this part). They are `grow`n, so a puppy's
 * markings scale with it. Draw them straight after the part.
 */
export function markOn(t: AnimalTraits, coat: Ramp, part: AnimalPart, kind: MarkedPart, view: AnimalView, salt: number): AnimalPart[] {
    if (t.dogMarking === "none") return [];
    const mask = coverage(t, kind, part.mask, view, salt);
    if (!mask || !mask.some((row) => row.includes("1"))) return [];
    return [{ ...flat(mask, part.x, part.y, markingRamp(t, coat), "base"), grow: true as const }];
}
