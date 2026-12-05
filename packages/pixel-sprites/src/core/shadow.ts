import type { Raster } from "./compose";
import { lightKey, shadowVector, type Light } from "./light";

export interface ShadowOptions {
    readonly light: Light;
    /**
     * How tall the thing really is, in pixels. By default the height of its picture above the ground line, so a tall tree throws a long
     * shadow and a stool a short one; pass it to make something look taller or shorter than it is drawn.
     */
    readonly height?: number;
    /**
     * The row of the picture the thing stands on: pixels from the top. Default the bottom edge. Pixels below it are underfoot and cast
     * nothing; the shadow starts here.
     */
    readonly groundY?: number;
    /** The shadow's colour. Default black; draw it with some transparency (`SHADOW_ALPHA`). */
    readonly color?: string;
    /** The longest a shadow may be, as a multiple of the height. Default 2: shadows ease towards it as the light sinks, so a low sun is long but never a stripe. */
    readonly maxLength?: number;
}

/** A shadow as a one-colour picture, and where its top-left corner is from the top-left corner of the picture that casts it (it may be negative). */
export interface Shadow {
    readonly raster: Raster;
    readonly x: number;
    readonly y: number;
}

/** How opaque a shadow reads best when drawn over the ground (0 to 1). */
export const SHADOW_ALPHA = 0.32;

const cache = new WeakMap<Raster, Map<string, Shadow | undefined>>();

/**
 * The shadow a picture casts on the ground. Every pixel of the picture is a point at a height above the ground line; the light carries it
 * along the ground, further the higher it is and the lower the light stands, and the flat shape that results is the shadow. It is built
 * from the finished picture, so it works for anything: a character, an object, a building. The result is memoised per picture and light.
 *
 * Draw the shadow on the ground before the things that stand on it, with `SHADOW_ALPHA`. Returns `undefined` when the picture has nothing
 * above the ground line.
 */
export function castShadow(raster: Raster, options: ShadowOptions): Shadow | undefined {
    const groundY = Math.max(0, Math.min(raster.height, Math.round(options.groundY ?? raster.height)));
    const height = options.height ?? groundY;
    const color = options.color ?? "#000000";
    const key = [lightKey(options.light), height, groundY, color, options.maxLength ?? 2].join("|");
    let byKey = cache.get(raster);
    if (!byKey) cache.set(raster, (byKey = new Map()));
    if (byKey.has(key)) return byKey.get(key);
    const made = build(raster, groundY, height, color, options);
    // A moving sun makes many lights: keep the latest few for each picture.
    if (byKey.size >= 64) byKey.delete(byKey.keys().next().value as string);
    byKey.set(key, made);
    return made;
}

function build(raster: Raster, groundY: number, height: number, color: string, options: ShadowOptions): Shadow | undefined {
    if (groundY <= 0 || height <= 0) return undefined;
    // The shadow of one pixel of height, in pixels along the ground; a point `r` rows above the ground moves by `r * scale` of it.
    const unit = shadowVector(options.light, 1, options.maxLength);
    const scale = height / groundY;
    const cells = new Set<number>();
    const points: { x: number; y: number }[] = [];
    const W = raster.width;
    for (let y = 0; y < groundY; y += 1) {
        const above = groundY - y;
        // The top and the bottom edge of this row of pixels, as heights above the ground.
        const hi = above * scale;
        const lo = (above - 1) * scale;
        for (let x = 0; x < W; x += 1) {
            if (raster.px[y * W + x] === 0) continue;
            const ax = x + 0.5 + unit.x * lo;
            const ay = groundY + unit.y * lo;
            const bx = x + 0.5 + unit.x * hi;
            const by = groundY + unit.y * hi;
            // A short walk from the bottom edge to the top edge, so a long shadow has no gaps.
            const steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2));
            for (let i = 0; i <= steps; i += 1) {
                const px = Math.floor(ax + ((bx - ax) * i) / steps + 1e-6);
                const py = Math.floor(ay + ((by - ay) * i) / steps + 1e-6);
                points.push({ x: px, y: py });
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
