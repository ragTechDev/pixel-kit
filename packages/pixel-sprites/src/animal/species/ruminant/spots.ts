import type { PixelMask } from "../../../core/maskUtils";
import { generator } from "../../random";
import type { CowSpots } from "../types";

/** How many different spot patterns there are: `spotSeed` is a whole number from 0 to one less than this. */
export const SPOT_SEEDS = 65536;

export interface SpotOptions {
    /** Only spots between these rows (inclusive) of the mask, so a face keeps its eyes and muzzle clear. Default: all of it. */
    readonly rows?: { readonly from: number; readonly to: number };
    /** Small spots (a head) or large ones (a body). Default large. */
    readonly size?: "small" | "large";
}

const cache = new WeakMap<PixelMask, Map<string, PixelMask>>();

/** The cells of a shape that are filled and have all eight neighbours filled, so a spot never reaches the outline. */
function inner(mask: PixelMask): boolean[][] {
    const on = (x: number, y: number) => mask[y]?.[x] === "1";
    return mask.map((row, y) => [...row].map((_, x) => on(x, y) && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(x + dx, y + dy)))));
}

/**
 * The spots on a shape, as a mask of the same size to paint over it, in the colour a coat's spots are. They are made from `seed` alone (the same
 * seed always gives the same spots on the same shape) and never leave the shape: `some` is one or two big irregular spots, and `many` is
 * a scatter of them with speckles between. `salt` tells the shapes of one cow apart (its side, its back, its face), so a cow's spots are the
 * same every time it is drawn but not the same on each side.
 */
export function spotsOn(shape: PixelMask, level: Exclude<CowSpots, "none">, seed: number, salt: number, options: SpotOptions = {}): PixelMask {
    const key = `${level}:${seed}:${salt}:${options.rows?.from ?? ""}-${options.rows?.to ?? ""}:${options.size ?? ""}`;
    let byKey = cache.get(shape);
    if (!byKey) cache.set(shape, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;

    const rnd = generator(Math.imul(seed + 1, 2654435761) ^ Math.imul(salt + 1, 40503) ^ (level === "many" ? 0x9e3779b9 : 0));
    const room = inner(shape);
    const from = options.rows?.from ?? 0;
    const to = Math.min(options.rows?.to ?? shape.length - 1, shape.length - 1);
    const small = options.size === "small";
    const open: [number, number][] = [];
    for (let y = from; y <= to; y += 1) for (let x = 0; x < shape[0].length; x += 1) if (room[y][x]) open.push([x, y]);
    const spot = shape.map((row) => Array<boolean>(row.length).fill(false));
    if (open.length > 0) {
        const wanted = small ? (level === "some" ? 1 : 2) : level === "some" ? 1 + Math.floor(rnd() * 2) : 4 + Math.floor(rnd() * 3);
        const centres: [number, number][] = [];
        for (let i = 0; i < wanted; i += 1) {
            // Somewhere not close to a spot already placed, trying a few times and then settling.
            let c = open[Math.floor(rnd() * open.length)];
            for (let tries = 0; tries < 30 && centres.some(([x, y]) => Math.hypot(x - c[0], y - c[1]) < (small ? 4 : 5)); tries += 1) c = open[Math.floor(rnd() * open.length)];
            centres.push(c);
            const rx = small ? 1.4 + rnd() * 0.8 : level === "some" ? 2.2 + rnd() * 1.8 : 1.6 + rnd() * 1.5;
            const ry = small ? 1.1 + rnd() * 0.7 : level === "some" ? 1.8 + rnd() * 1.4 : 1.4 + rnd() * 1.2;
            for (let y = Math.floor(c[1] - ry - 1); y <= Math.ceil(c[1] + ry + 1); y += 1) {
                for (let x = Math.floor(c[0] - rx - 1); x <= Math.ceil(c[0] + rx + 1); x += 1) {
                    // A ragged edge: the distance is nudged a little by a random amount for each cell.
                    const d = ((x - c[0]) / rx) ** 2 + ((y - c[1]) / ry) ** 2 + (rnd() - 0.5) * 0.55;
                    if (d <= 1 && room[y]?.[x] && y >= from && y <= to) spot[y][x] = true;
                }
            }
        }
        if (level === "many") {
            // Speckles: single pixels, sometimes two together, away from the spots and from each other.
            const near = (x: number, y: number) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => spot[y + dy]?.[x + dx]));
            const specks = (small ? 3 : 6) + Math.floor(rnd() * (small ? 3 : 6));
            for (let i = 0; i < specks; i += 1) {
                const [x, y] = open[Math.floor(rnd() * open.length)];
                if (near(x, y)) continue;
                spot[y][x] = true;
                if (rnd() < 0.4 && room[y]?.[x + 1] && !near(x + 1, y + 1)) spot[y][x + 1] = true;
            }
        }
    }
    const rows = spot.map((row) => row.map((on) => (on ? "1" : "0")).join(""));
    byKey.set(key, rows);
    return rows;
}
