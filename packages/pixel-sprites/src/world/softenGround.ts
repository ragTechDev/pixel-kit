import type { Raster } from "../core/compose";
import { compact, mix, noise } from "./shoreline";

/** How the boundaries between kinds of ground are drawn. */
export interface SoftenOptions {
    /** How round the boundaries are, in pixels: corners are rounded off to about this size. Default 3. */
    readonly radius?: number;
    /** How far a boundary wanders from the tile edge, from 0 (not at all) to about 0.4. Default 0.18. */
    readonly wander?: number;
    /** How much the lower ground is darkened along its rim, from 0 to 1. Default 0.4. */
    readonly rim?: number;
    /** How much the upper ground is lightened along its edge, from 0 to 1. Default 0.2. */
    readonly light?: number;
    /** The most colours the picture may end up with (a picture can name 256), so a game can keep room to add its own. Default 256. */
    readonly maxColors?: number;
    /** A different number gives a different, equally steady wander. Default 0. */
    readonly seed?: number;
}

const hex = (c: string): [number, number, number] | undefined =>
    /^#[0-9a-fA-F]{6}$/.test(c) ? [Number.parseInt(c.slice(1, 3), 16), Number.parseInt(c.slice(3, 5), 16), Number.parseInt(c.slice(5, 7), 16)] : undefined;

/** A smooth fixed noise in [0, 1): value noise on a lattice of `cell` pixels, so a boundary moves in gentle bends and not in grain. */
const smoothNoise = (x: number, y: number, cell: number, seed: number): number => {
    const gx = x / cell;
    const gy = y / cell;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => noise(i + seed * 7919, j - seed * 104729);
    const top = at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx;
    const bottom = at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx;
    return top * (1 - sy) + bottom * sy;
};

/** Box blur of a field, `r` pixels each way, by two running-sum passes. */
function blur(field: Float32Array, width: number, height: number, r: number): Float32Array {
    const tmp = new Float32Array(field.length);
    const out = new Float32Array(field.length);
    const size = 2 * r + 1;
    for (let y = 0; y < height; y += 1) {
        let sum = 0;
        for (let x = -r; x <= r; x += 1) sum += field[y * width + Math.min(width - 1, Math.max(0, x))];
        for (let x = 0; x < width; x += 1) {
            tmp[y * width + x] = sum / size;
            sum += field[y * width + Math.min(width - 1, x + r + 1)] - field[y * width + Math.max(0, x - r)];
        }
    }
    for (let x = 0; x < width; x += 1) {
        let sum = 0;
        for (let y = -r; y <= r; y += 1) sum += tmp[Math.min(height - 1, Math.max(0, y)) * width + x];
        for (let y = 0; y < height; y += 1) {
            out[y * width + x] = sum / size;
            sum += tmp[Math.min(height - 1, y + r + 1) * width + x] - tmp[Math.max(0, y - r) * width + x];
        }
    }
    return out;
}

/**
 * Takes the tile-grid look off the boundaries between kinds of ground (a path against scorched earth, paving against dirt): each boundary
 * is rounded, wanders a little, and gets a darker rim on the lower ground and a lighter edge on the higher, so a path looks worn into the
 * earth. Only the ground changes: anything standing on it (a building, a tent, a rock) keeps its own pixels.
 *
 * - `source` is the finished picture, objects and all; `ground` is the same picture of the ground alone (the map with no objects). A
 *   pixel that is the same in both is ground and may change; any other pixel is something standing there and is left alone.
 * - `kindOf(x, y)` says which kind of ground a pixel is, as an index into `ranks`, or -1 to leave it alone (the sea, say).
 * - `ranks[kind]` says how high it lies: where two kinds meet, the one with the lower rank gets the rim.
 *
 * Returns a new picture the same size, and the same one every time.
 */
export function softenGround(
    source: Raster,
    ground: Raster,
    kindOf: (x: number, y: number) => number,
    ranks: readonly number[],
    options?: SoftenOptions
): Raster {
    const radius = Math.max(1, Math.round(options?.radius ?? 3));
    const wander = options?.wander ?? 0.18;
    const rim = options?.rim ?? 0.4;
    const light = options?.light ?? 0.2;
    const seed = options?.seed ?? 0;
    const maxColors = Math.min(256, Math.round(options?.maxColors ?? 256));
    const picture = compact(source);
    const { width, height } = picture;
    const n = ranks.length;
    const old = new Int8Array(width * height);
    const fields: Float32Array[] = Array.from({ length: n }, () => new Float32Array(width * height));
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const k = kindOf(x, y);
            old[y * width + x] = k;
            if (k >= 0 && k < n) fields[k][y * width + x] = 1;
        }
    }
    const blurred = fields.map((f) => blur(f, width, height, radius));

    const palette = [...picture.colors];
    const find = (color: string): number => {
        const at = palette.indexOf(color);
        if (at >= 0) return at;
        if (palette.length < maxColors) {
            palette.push(color);
            return palette.length - 1;
        }
        // The picture is full: the nearest colour it already has.
        const want = hex(color);
        let best = 1;
        let far = Infinity;
        for (let i = 1; i < palette.length; i += 1) {
            const have = hex(palette[i]);
            if (!want || !have) continue;
            const d = (want[0] - have[0]) ** 2 + (want[1] - have[1]) ** 2 + (want[2] - have[2]) ** 2;
            if (d < far) {
                far = d;
                best = i;
            }
        }
        return best;
    };
    const colorOf = (r: Raster, i: number): string => r.colors[r.px[i]] ?? "";

    // The ground's own picture, to take a colour from when a pixel changes kind.
    const reach = radius * 2 + 2;
    const borrow = (x: number, y: number, kind: number): string | undefined => {
        for (let d = 0; d <= reach; d += 1) {
            for (let dy = -d; dy <= d; dy += 1) {
                for (let dx = -d; dx <= d; dx += 1) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
                    const px = x + dx;
                    const py = y + dy;
                    if (px < 0 || py < 0 || px >= width || py >= height) continue;
                    if (old[py * width + px] === kind) return colorOf(ground, py * width + px);
                }
            }
        }
        return undefined;
    };

    const now = new Int8Array(old);
    const px = new Uint8Array(picture.px);
    const loose = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            if (old[i] < 0 || colorOf(picture, i) !== colorOf(ground, i)) continue;
            loose[i] = 1;
            let best = old[i];
            let top = -Infinity;
            for (let k = 0; k < n; k += 1) {
                const v = blurred[k][i] + wander * (smoothNoise(x, y, 5, seed * 13 + k + 1) - 0.5) * 2;
                if (v > top) {
                    top = v;
                    best = k;
                }
            }
            if (best === old[i]) continue;
            const color = borrow(x, y, best);
            if (color === undefined) continue;
            now[i] = best;
            px[i] = find(color);
        }
    }

    const out = new Uint8Array(px);
    const shade = (i: number, toward: string, t: number) => {
        const c = palette[px[i]];
        if (hex(c)) out[i] = find(mix(c, toward, t));
    };
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            if (!loose[i] || now[i] < 0) continue;
            const me = ranks[now[i]];
            // How near the closest lower and higher ground is, up to two pixels: the rim is full strength at one and half at two.
            let lower = 0;
            let upper = 0;
            for (const [dx, dy] of [
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1]
            ]) {
                for (let d = 1; d <= 2; d += 1) {
                    const nx = x + dx * d;
                    const ny = y + dy * d;
                    if (nx < 0 || ny < 0 || nx >= width || ny >= height) break;
                    const k = now[ny * width + nx];
                    if (k < 0 || k === now[i]) continue;
                    const strength = d === 1 ? 1 : 0.5;
                    if (ranks[k] > me) lower = Math.max(lower, strength);
                    else if (ranks[k] < me) upper = Math.max(upper, strength);
                    break;
                }
            }
            const keep = noise(x + 11, y + 7) < 0.9;
            if (lower && keep) shade(i, "#000000", rim * lower);
            else if (upper && keep) shade(i, "#FFFFFF", light * upper);
        }
    }
    return { width, height, colors: palette, px: out };
}
