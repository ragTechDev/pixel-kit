import type { Raster } from "../core/compose";
import { resolveTheme, tilePalettes } from "./tiles/palettes";

/**
 * The tones of a shoreline, from the land out: wet sand, then a line of foam, then shallows that deepen towards the sea.
 * `sand` and `water` list the colours that count as sand and as water in the picture, so only those are repainted and anything
 * standing on the beach or in the shallows (a rock, a pier) keeps its own look.
 */
export interface ShoreColors {
    readonly wet: string;
    readonly foam: string;
    readonly shallow: string;
    readonly mid: string;
    readonly sand: readonly string[];
    readonly water: readonly string[];
}

/** How a shoreline is drawn. */
export interface ShoreOptions {
    /** How many pixels out from the shore the water is lightened, foam included. Default 8. */
    readonly reach?: number;
    /** How many pixels of sand are wet. Default 3. */
    readonly wet?: number;
}

export const mix = (a: string, b: string, t: number): string => {
    const n = (hex: string, at: number) => Number.parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);
    const c = (at: number) =>
        Math.round(n(a, at) + (n(b, at) - n(a, at)) * t)
            .toString(16)
            .padStart(2, "0");
    return `#${c(0)}${c(1)}${c(2)}`.toUpperCase();
};

/** The shoreline tones for a tile palette (`tileThemes`): the sand and water the palette already has, and a foam made from its lightest water. */
export function shoreColors(theme?: string): ShoreColors {
    const p = tilePalettes[resolveTheme(theme)];
    return {
        wet: p.pathShade,
        foam: mix(p.waterLight, "#FFFFFF", 0.7),
        shallow: p.waterLight,
        mid: mix(p.waterLight, p.water, 0.55),
        sand: [p.path, p.pathShade, p.sand, p.sandShade, p.sandLight],
        water: [p.water, p.waterLight, p.waterShade]
    };
}

/**
 * The picture with the colours nothing uses left out, so there is room to add some: a pixel is one byte, so a picture can name 256
 * colours at most, and a map drawn in a big palette may list more than it shows.
 */
export function compact(ground: Raster): Raster {
    const used = new Uint8Array(ground.colors.length);
    for (const v of ground.px) used[v] = 1;
    used[0] = 1;
    const to = new Int16Array(ground.colors.length).fill(-1);
    const colors: string[] = [];
    for (let i = 0; i < ground.colors.length; i += 1) {
        if (!used[i]) continue;
        to[i] = colors.length;
        colors.push(ground.colors[i]);
    }
    return { width: ground.width, height: ground.height, colors, px: Uint8Array.from(ground.px, (v) => to[v]) };
}

/** A fixed pseudo-random number in [0, 1) for a pixel, so the same picture comes out every time. */
export const noise = (x: number, y: number): number => {
    let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Distance, in pixels, from each pixel to the nearest pixel of the other kind (water or land), by two passes over the picture. The
 * pixels on the border are 1. Anything farther than `limit` is left at `limit + 1`.
 */
export function distances(width: number, height: number, water: Uint8Array, limit: number): Uint8Array {
    const far = (limit + 1) * 3;
    const d = new Int32Array(width * height).fill(far);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            const me = water[i];
            if ((x > 0 && water[i - 1] !== me) || (x < width - 1 && water[i + 1] !== me) || (y > 0 && water[i - width] !== me) || (y < height - 1 && water[i + width] !== me)) d[i] = 3;
        }
    }
    const relax = (i: number, from: number, cost: number) => {
        if (d[from] + cost < d[i]) d[i] = d[from] + cost;
    };
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            if (x > 0) relax(i, i - 1, 3);
            if (y > 0) {
                relax(i, i - width, 3);
                if (x > 0) relax(i, i - width - 1, 4);
                if (x < width - 1) relax(i, i - width + 1, 4);
            }
        }
    }
    for (let y = height - 1; y >= 0; y -= 1) {
        for (let x = width - 1; x >= 0; x -= 1) {
            const i = y * width + x;
            if (x < width - 1) relax(i, i + 1, 3);
            if (y < height - 1) {
                relax(i, i + width, 3);
                if (x < width - 1) relax(i, i + width + 1, 4);
                if (x > 0) relax(i, i + width - 1, 4);
            }
        }
    }
    return Uint8Array.from(d, (v) => Math.min(limit + 1, Math.round(v / 3)));
}

/**
 * Draws a shoreline on a picture, wherever the sea meets the sand, in any shape: a straight beach, a curve, a cove, a corner. From the
 * land out: a few pixels of wet sand, a broken line of foam, light shallows that fade, with a dithered edge, into the water the picture
 * already has. `isWater(x, y)` says which pixels are the sea (in the picture's own pixels), so the coast can be a tile edge or any
 * curve. Only sand and water colours (`colors`) are repainted. Returns a new picture the same size, and the same one every time.
 */
export function paintShore(source: Raster, isWater: (x: number, y: number) => boolean, colors: ShoreColors, options?: ShoreOptions): Raster {
    const reach = Math.max(3, Math.round(options?.reach ?? 8));
    const wetDepth = Math.max(1, Math.round(options?.wet ?? 3));
    const ground = compact(source);
    const { width, height } = ground;
    const water = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) water[y * width + x] = isWater(x, y) ? 1 : 0;
    const dist = distances(width, height, water, reach);

    const palette = [...ground.colors];
    const indexOf = (hex: string): number => {
        const found = palette.indexOf(hex);
        if (found >= 0) return found;
        if (palette.length >= 256) throw new Error("paintShore: the picture has no room for more colours");
        palette.push(hex);
        return palette.length - 1;
    };
    const wet = indexOf(colors.wet);
    const foam = indexOf(colors.foam);
    const shallow = indexOf(colors.shallow);
    const mid = indexOf(colors.mid);
    const sand = new Set(colors.sand.map((c) => ground.colors.indexOf(c)).filter((i) => i >= 0));
    const sea = new Set(colors.water.map((c) => ground.colors.indexOf(c)).filter((i) => i >= 0));

    const out = new Uint8Array(ground.px);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            const d = dist[i];
            if (d > reach) continue;
            // Every threshold is moved by a little noise, so no band has a ruled edge.
            const wobble = noise(x, y) - 0.5;
            if (water[i]) {
                if (!sea.has(ground.px[i])) continue;
                if (d <= 1 + Math.round(noise(x >> 1, y >> 1) * 1.4) && noise(x, y) < 0.82) out[i] = foam;
                else if (d + wobble * 1.6 <= reach * 0.5) out[i] = shallow;
                else if (d + wobble * 2.4 <= reach) out[i] = mid;
            } else if (sand.has(ground.px[i]) && d + wobble * 1.6 <= wetDepth) out[i] = wet;
        }
    }
    return { width, height, colors: palette, px: out };
}
