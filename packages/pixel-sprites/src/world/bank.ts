import type { Raster } from "../core/compose";
import { compact, distances, mix, noise } from "./shoreline";

/** How a bank is drawn. */
export interface BankOptions {
    /** How many pixels of the ground beside the water are the dark earth wall. Default 2. */
    readonly depth?: number;
    /** How much the wall is darkened, from 0 to 1. Default 0.45. */
    readonly rim?: number;
    /** How much the pixel of ground just above the wall is lightened, from 0 to 1. Default 0.18. */
    readonly light?: number;
}

/**
 * Cuts a bank along the edge of the water: a few pixels of darker earth where the ground drops to the water, and a lighter line along
 * the top of it, so a stream or a pond looks sunk into the ground, not laid on it. Draw it after `paintShore`.
 *
 * - `source` is the finished picture and `ground` the picture of the ground alone: a pixel that is the same in both is ground and may
 *   change; anything else (a bridge, a rock, a reed) keeps its own pixels.
 * - `isWater(x, y)` says which pixels are the water this bank is round, in the picture's own pixels.
 *
 * Returns a new picture the same size, and the same one every time.
 */
export function paintBank(source: Raster, ground: Raster, isWater: (x: number, y: number) => boolean, options?: BankOptions): Raster {
    const depth = Math.max(1, Math.round(options?.depth ?? 2));
    const rim = options?.rim ?? 0.45;
    const light = options?.light ?? 0.18;
    const picture = compact(source);
    const { width, height } = picture;
    const water = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) water[y * width + x] = isWater(x, y) ? 1 : 0;
    const dist = distances(width, height, water, depth + 1);
    const palette = [...picture.colors];
    const px = new Uint8Array(picture.px);
    const find = (color: string): number => {
        const at = palette.indexOf(color);
        if (at >= 0) return at;
        if (palette.length >= 256) return -1;
        palette.push(color);
        return palette.length - 1;
    };
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            const d = dist[i];
            if (water[i] || d > depth + 1) continue;
            if (picture.colors[picture.px[i]] !== ground.colors[ground.px[i]]) continue;
            if (!/^#[0-9a-fA-F]{6}$/.test(picture.colors[picture.px[i]])) continue;
            const keep = noise(x + 5, y + 19) < 0.92;
            if (!keep) continue;
            const next = d <= depth ? find(mix(picture.colors[picture.px[i]], "#000000", rim)) : find(mix(picture.colors[picture.px[i]], "#FFFFFF", light));
            if (next >= 0) px[i] = next;
        }
    }
    return { width, height, colors: palette, px };
}
