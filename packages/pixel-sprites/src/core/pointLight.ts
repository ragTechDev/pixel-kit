import type { Raster } from "./compose";
import type { Shadow } from "./shadow";

/**
 * A lamp, lantern or fire: a light with a place. `x` and `y` are where it hangs over the floor, in pixels in the same space as the
 * pictures it lights, and `height` how far above the floor it hangs. Light falls off to nothing at `radius` pixels from it.
 */
export interface PointLight {
    readonly x: number;
    readonly y: number;
    readonly height: number;
    readonly radius: number;
    /** The colour of its light, as `#rrggbb`. Default a warm lamp-yellow. */
    readonly color?: string;
}

export interface PointShadowOptions {
    readonly light: PointLight;
    /** Where the top-left corner of the picture is, in the light's space. The shadow depends on where the thing stands. */
    readonly x: number;
    readonly y: number;
    /** The row of the picture the thing stands on, from its top. Default the bottom edge. */
    readonly groundY?: number;
    /** How tall the thing really is, in pixels. Default its drawn height above the ground line. */
    readonly height?: number;
    /** The shadow's colour. Default black; draw it with some transparency. */
    readonly color?: string;
    /** The longest a shadow may stretch beyond the thing, as a multiple of its distance from the light. Default 1.5. */
    readonly maxStretch?: number;
}

const cache = new WeakMap<Raster, Map<string, Shadow | undefined>>();

/**
 * The shadow a picture casts on the floor from a lamp. A point of the picture at some height above the floor throws its shadow on the far
 * side of its foot from the lamp, further the higher the point and the nearer its height is to the lamp's, so shadows fan out from the lamp,
 * a tall thing's is long and a low thing's is short, and a thing right under the lamp casts almost none. Like `castShadow` it is built from
 * the finished picture, so it works for anything, and it is memoised per picture, place and lamp. Returns `undefined` when there is
 * nothing above the ground line.
 */
export function castPointShadow(raster: Raster, options: PointShadowOptions): Shadow | undefined {
    const { light } = options;
    const groundY = Math.max(0, Math.min(raster.height, Math.round(options.groundY ?? raster.height)));
    const height = options.height ?? groundY;
    const color = options.color ?? "#000000";
    const key = [light.x, light.y, light.height, options.x, options.y, height, groundY, color, options.maxStretch ?? 1.5].join("|");
    let byKey = cache.get(raster);
    if (!byKey) cache.set(raster, (byKey = new Map()));
    if (byKey.has(key)) return byKey.get(key);
    const made = build(raster, options, groundY, height, color);
    if (byKey.size >= 64) byKey.delete(byKey.keys().next().value as string);
    byKey.set(key, made);
    return made;
}

function build(raster: Raster, options: PointShadowOptions, groundY: number, height: number, color: string): Shadow | undefined {
    if (groundY <= 0 || height <= 0) return undefined;
    const { light } = options;
    const maxStretch = options.maxStretch ?? 1.5;
    const scale = height / groundY;
    const W = raster.width;
    const cells = new Set<number>();
    const points: { x: number; y: number }[] = [];
    // A point at height h above the floor, whose foot is (fx, fy): its shadow is the foot pushed away from the lamp by h / (lamp height - h).
    const project = (fx: number, fy: number, h: number) => {
        const stretch = h >= light.height * 0.98 ? maxStretch : Math.min(h / (light.height - h), maxStretch);
        return { x: fx + (fx - light.x) * stretch, y: fy + (fy - light.y) * stretch };
    };
    for (let y = 0; y < groundY; y += 1) {
        const above = groundY - y;
        const hi = above * scale;
        const lo = (above - 1) * scale;
        for (let x = 0; x < W; x += 1) {
            if (raster.px[y * W + x] === 0) continue;
            const fx = options.x + x + 0.5;
            const fy = options.y + groundY;
            const a = project(fx, fy, lo);
            const b = project(fx, fy, hi);
            const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2));
            for (let i = 0; i <= steps; i += 1) {
                points.push({
                    x: Math.floor(a.x + ((b.x - a.x) * i) / steps + 1e-6) - options.x,
                    y: Math.floor(a.y + ((b.y - a.y) * i) / steps + 1e-6) - options.y
                });
            }
        }
    }
    if (points.length === 0) return undefined;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of points) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
    }
    const width = maxX - minX + 1;
    const rows = maxY - minY + 1;
    const px = new Uint8Array(width * rows);
    for (const p of points) {
        const at = (p.y - minY) * width + (p.x - minX);
        if (!cells.has(at)) {
            cells.add(at);
            px[at] = 1;
        }
    }
    return { raster: { width, height: rows, colors: ["", color], px }, x: minX, y: minY };
}

// ---- Light and dark -----------------------------------------------------------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A dither threshold in (0, 1) for a pixel: neighbouring pixels differ, so a smooth fall-off turns into a pixel-art stipple. */
const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** How much of a lamp's light reaches a pixel `distance` from it, from 1 at the lamp to 0 at its radius (a soft curve, not a straight line). */
const reach = (distance: number, radius: number) => {
    const t = Math.max(0, 1 - distance / radius);
    return t * t * (3 - 2 * t);
};

/**
 * How strongly a lamp lights the point `x, y` on the floor, from 1 at the lamp to 0 at its radius. With several lamps, draw each lamp's
 * shadow of a thing at this strength (times your shadow opacity) so a far or small lamp casts a fainter one than a near lamp.
 */
export const lightReach = (light: PointLight, x: number, y: number) => reach(Math.hypot(x - light.x, y - light.y), light.radius);

const hex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
/** `#rrggbb` with an opacity from 0 to 1 as `#rrggbbaa`. */
const withAlpha = (color: string, alpha: number) => `${color}${hex(alpha * 255)}`;

export interface DarknessOptions {
    /** How dark the room is where no lamp reaches, from 0 (daylight) to 1 (black). */
    readonly ambient: number;
    /** How many steps of darkness there are: the more, the smoother. Default 5. */
    readonly levels?: number;
    /** The dark's colour, as `#rrggbb`. Default a deep blue-brown. */
    readonly color?: string;
    /** How strongly the lamps light the room, from 0 (they add nothing) to 1. Default 1. */
    readonly strength?: number;
}

/**
 * The darkness of a room: a picture of `width` by `height` pixels, clear where a lamp lights it and dark where none reaches, in steps
 * that are dithered into each other so the edge of the light is a stipple, not a smooth gradient. Its colours have transparency
 * (`#rrggbbaa`), so draw it over the room and what is lit stays as it is. The pixels' light is the strongest lamp reaching them.
 * Memoised per room size, lamps and options.
 */
export function buildDarkness(width: number, height: number, lights: readonly PointLight[], options: DarknessOptions): Raster {
    const levels = Math.max(1, Math.round(options.levels ?? 5));
    const color = options.color ?? "#140f24";
    const strength = options.strength ?? 1;
    const ambient = Math.max(0, Math.min(1, options.ambient));
    const key = [width, height, levels, color, strength, ambient, ...lights.map((l) => `${l.x},${l.y},${l.height},${l.radius}`)].join("|");
    const found = darkness.get(key);
    if (found) return found;
    const px = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            let lit = 0;
            for (const l of lights) lit = Math.max(lit, reach(Math.hypot(x + 0.5 - l.x, y + 0.5 - l.y), l.radius));
            // Steps 0 (clear) to `levels` (darkest the room gets), the fraction dithered up or down.
            const step = Math.floor((1 - lit * strength) * levels + dither(x, y));
            px[y * width + x] = Math.max(0, Math.min(levels, step));
        }
    }
    const colors = ["", ...Array.from({ length: levels }, (_, i) => withAlpha(color, ((i + 1) / levels) * ambient))];
    const raster: Raster = { width, height, colors, px };
    if (darkness.size >= 32) darkness.delete(darkness.keys().next().value as string);
    darkness.set(key, raster);
    return raster;
}
const darkness = new Map<string, Raster>();

export interface GlowOptions {
    /** How bright the glow is at the lamp, from 0 to 1. Default 1. */
    readonly intensity?: number;
    /** How many bands of light there are. Default 4. */
    readonly levels?: number;
}

/**
 * The glow round a lamp: warm light in dithered bands, brightest at the lamp and fading to nothing at its radius, as a square picture
 * of side `2 * radius + 1` (draw it with its middle on the lamp: at `x - radius`, `y - radius`). Its colours have transparency, so it
 * adds warmth to what is under it. Memoised per radius, colour and options.
 */
export function buildGlow(light: PointLight, options: GlowOptions = {}): Raster {
    const radius = Math.max(1, Math.round(light.radius));
    const color = light.color ?? "#ffcf70";
    const levels = Math.max(1, Math.round(options.levels ?? 4));
    const intensity = Math.max(0, Math.min(1, options.intensity ?? 1));
    const key = [radius, color, levels, intensity].join("|");
    const found = glows.get(key);
    if (found) return found;
    const size = radius * 2 + 1;
    const px = new Uint8Array(size * size);
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const strength = reach(Math.hypot(x - radius, y - radius), radius);
            px[y * size + x] = Math.max(0, Math.min(levels, Math.floor(strength * levels + dither(x, y))));
        }
    }
    // The brightest band is a light veil, not an opaque patch: the glow tints, it does not paint over.
    const colors = ["", ...Array.from({ length: levels }, (_, i) => withAlpha(color, ((i + 1) / levels) * 0.42 * intensity))];
    const raster: Raster = { width: size, height: size, colors, px };
    if (glows.size >= 32) glows.delete(glows.keys().next().value as string);
    glows.set(key, raster);
    return raster;
}
const glows = new Map<string, Raster>();
