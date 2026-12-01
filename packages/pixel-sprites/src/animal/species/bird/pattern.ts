import type { PixelMask } from "../../../core/maskUtils";
import { generator } from "../../random";
import { spotsOn } from "../ruminant/spots";
import type { DuckPattern } from "../types";

const cache = new WeakMap<PixelMask, Map<string, PixelMask>>();

/** Single flecks laid on the inside of a shape, one here and one there and never touching, about one cell in five. */
function flecks(shape: PixelMask, seed: number, salt: number): PixelMask {
    const rnd = generator(Math.imul(seed + 1, 2654435761) ^ Math.imul(salt + 1, 40503) ^ 0x51ed270b);
    const on = (x: number, y: number) => shape[y]?.[x] === "1";
    const room: [number, number][] = [];
    shape.forEach((row, y) => [...row].forEach((_, x) => on(x, y) && [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => on(x + dx, y + dy))) && room.push([x, y])));
    const mark = shape.map((row) => Array<boolean>(row.length).fill(false));
    const near = (x: number, y: number) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => mark[y + dy]?.[x + dx]));
    // Cells are tried in a random order, so the flecks do not line up.
    const order = room.map((cell) => ({ cell, at: rnd() })).sort((a, b) => a.at - b.at);
    const wanted = Math.round(room.length / 5);
    let placed = 0;
    for (const { cell: [x, y] } of order) {
        if (placed >= wanted) break;
        if (near(x, y)) continue;
        mark[y][x] = true;
        placed += 1;
    }
    return mark.map((row) => row.map((m) => (m ? "1" : "0")).join(""));
}

/**
 * The markings of a duck's feathers on a shape, as a mask of the same size to paint over it, or nothing when it is plain. They are made from `seed` alone, so the same seed gives the same markings on the same shape,
 * and never leave the shape; `salt` tells the shapes of one duck apart (its side, its front), so the markings are not the same on each.
 */
export function patternOn(shape: PixelMask, pattern: DuckPattern, seed: number, salt: number): PixelMask | undefined {
    if (pattern === "none") return undefined;
    const key = `${pattern}:${seed}:${salt}`;
    let byKey = cache.get(shape);
    if (!byKey) cache.set(shape, (byKey = new Map()));
    let made = byKey.get(key);
    if (!made) {
        made = pattern === "speckled" ? flecks(shape, seed, salt) : spotsOn(shape, pattern === "patched" ? "some" : "many", seed, salt);
        byKey.set(key, made);
    }
    return made;
}
