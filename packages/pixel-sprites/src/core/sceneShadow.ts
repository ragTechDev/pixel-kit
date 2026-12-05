import type { Raster } from "./compose";
import { normalizeLight, type Light } from "./light";
import type { PointLight } from "./pointLight";

/**
 * Something that stands in a lit room: a picture standing upright on a line of the floor, like a cut-out. `x` and `y` are where the top-left
 * corner of the picture is, in the room's pixels; `groundY` is the row of the picture it stands on, from its top (default its bottom edge). A
 * pixel `n` rows above that row is `n` pixels high, so a taller picture is a taller thing.
 */
export interface SceneCaster {
    readonly raster: Raster;
    readonly x: number;
    readonly y: number;
    readonly groundY?: number;
    /**
     * How far back it goes behind its foot line, in pixels (default 0: a flat cut-out). With depth it is a slab: light can pass beside it but not
     * through it, so a person standing next to a tent shades its side when the sun is low and along its width. A thing with depth also takes its
     * shadows in depth: the middle of its picture is its front, and the pixels towards its left and right edges are its sides, reaching back to its
     * back, so a sideways ray finds them.
     */
    readonly depth?: number;
    /** Throws shadows. Default true: set it false for the lamp itself, or something that is only ever lit. */
    readonly casts?: boolean;
    /** Takes shadows on its own pixels. Default true. */
    readonly receives?: boolean;
}

export interface SceneShadowOptions {
    /** The lamp, for a room. Its `height` is how far above the floor it hangs. Give this or `sun`. */
    readonly light?: PointLight;
    /** The sun, for open ground: parallel rays from `{ azimuth, elevation }` (see `sunLight`), so shadows are all the same way and a lower sun's are longer. */
    readonly sun?: Light;
    /**
     * Whether to work out the shadows on the floor and back wall. Default true. Turn it off to get only the shadows on things (`onCaster`), as
     * outdoors, where the ground already has its own (`castShadow`) and tracing every pixel of a town would be too slow.
     */
    readonly ground?: boolean;
    /** The room's size in pixels: the picture of the floor and wall that comes back is this big. */
    readonly width: number;
    readonly height: number;
    readonly casters: readonly SceneCaster[];
    /**
     * Where the back wall meets the floor, as a row of the room. The rows above it are the wall, standing upright there (a pixel `n` rows above
     * the line is `n` pixels high), and the rows from it down are the floor. Without it the whole room is floor.
     */
    readonly wallY?: number;
    /** The shadow's colour, as `#rrggbb`. Default black; draw the result with some transparency. */
    readonly color?: string;
}

export interface SceneShadows {
    /** The shadows on the floor and on the back wall: one picture of the room's size, clear where there is no shadow. `undefined` with `ground: false`. */
    readonly surface: Raster | undefined;
    /**
     * The shadows that fall on each caster, in the order they were given: a picture the caster's own size, with shadow only on its own pixels,
     * to draw over it where it is drawn. `undefined` for a caster that takes none (or does not receive).
     */
    readonly onCaster: readonly (Raster | undefined)[];
}

interface Standing {
    readonly raster: Raster;
    readonly left: number;
    /** The front of it: the row of the floor it stands on. */
    readonly depth: number;
    /** The back of it: the row of the floor it reaches back to. */
    readonly back: number;
    readonly ground: number;
}

/** How far, in pixels, the sun's rays are followed from a point: a shadow is never longer than this. */
const SUN_REACH = 256;

/**
 * The shadows in a room lit by one lamp, on the floor, on the back wall and on the things in it. Every picture is a cut-out standing upright
 * on its foot line, with real height; each pixel to be lit has a ray traced to the lamp, and it is in shadow if the ray passes through an
 * opaque pixel of another cut-out on the way. So a tall thing throws a long shadow across the floor that then climbs the wall, a box shades the
 * kettle behind it, and a person's shadow falls across the table. The floor's shadows fan out from the lamp as `castPointShadow`'s do.
 *
 * The work is about the size of the room times the number of things in it, so call it when something has moved (or every frame in a small
 * room), not for a whole town.
 */
export function buildSceneShadows(options: SceneShadowOptions): SceneShadows {
    const { light, width, height } = options;
    if (!light && !options.sun) throw new Error("buildSceneShadows needs a light or a sun");
    const sun = options.sun ? normalizeLight(options.sun) : undefined;
    const wallY = options.wallY ?? 0;
    const color = options.color ?? "#000000";
    const standing: (Standing | undefined)[] = options.casters.map((c) => {
        if (c.casts === false) return undefined;
        const ground = Math.max(0, Math.min(c.raster.height, Math.round(c.groundY ?? c.raster.height)));
        return ground > 0 ? { raster: c.raster, left: c.x, depth: c.y + ground, back: c.y + ground - Math.max(0, c.depth ?? 0), ground } : undefined;
    });
    // For the sun: how far a ray goes sideways and up for each row of floor it goes towards the light.
    const az = sun ? (sun.azimuth * Math.PI) / 180 : 0;
    const toX = Math.sin(az);
    const toDepth = -Math.cos(az);
    const rise = sun ? Math.tan((sun.elevation * Math.PI) / 180) : 0;

    /** Whether a point at `x`, `depth` (a row of the floor) and `z` (pixels above the floor) can see the light, skipping the caster at `skip`. */
    const lit = (x: number, depth: number, z: number, skip: number, facade = 0): boolean => {
        // The ray from the point to the light, as `at(t) = point + t * direction`, for `t` from 0 to `tmax`.
        let dx: number;
        let dd: number;
        let dz: number;
        let tmax: number;
        if (sun) {
            dx = toX;
            dd = toDepth;
            dz = rise;
            tmax = SUN_REACH;
        } else {
            const l = light as PointLight;
            dx = l.x - x;
            dd = l.y - depth;
            dz = l.height - z;
            tmax = 1;
        }
        const along = Math.hypot(dx, dz) + Math.abs(dd);
        for (let i = 0; i < standing.length; i += 1) {
            const s = standing[i];
            if (!s || i === skip) continue;
            // Whatever stands within a tent's depth of its facade is walking along it, not in front of it: it shades the sides, not the front.
            if (facade && s.back < depth + facade) continue;
            // The part of the ray inside the slab, between its back and its front.
            let from: number;
            let to: number;
            if (Math.abs(dd) > 1e-9) {
                const a = (s.back - depth) / dd;
                const b = (s.depth - depth) / dd;
                from = Math.max(Math.min(a, b), 1e-6);
                to = Math.min(Math.max(a, b), tmax);
            } else {
                if (depth < s.back || depth > s.depth) continue; // along the cut-out's plane, outside it: nothing in the way
                from = 1e-6;
                to = tmax;
            }
            if (from < 0 || from > to || from >= tmax) continue;
            const steps = from === to ? 1 : Math.max(1, Math.min(96, Math.ceil((to - from) * along)));
            for (let n = 0; n < steps; n += 1) {
                const t = steps === 1 ? from : from + ((n + 0.5) / steps) * (to - from);
                const px = Math.floor(x + dx * t - s.left);
                if (px < 0 || px >= s.raster.width) continue;
                const hz = z + dz * t;
                if (hz < 0) continue;
                const py = s.ground - 1 - Math.floor(hz);
                if (py < 0 || py >= s.ground) continue;
                if (s.raster.px[py * s.raster.width + px] !== 0) return false;
            }
        }
        return true;
    };

    const surface = new Uint8Array(options.ground === false ? 0 : width * height);
    for (let y = 0; options.ground !== false && y < height; y += 1) {
        const onWall = y < wallY;
        // The wall stands at the line it meets the floor, at the height of the rows above it; the floor is at its own row.
        const depth = onWall ? wallY : y + 0.5;
        const z = onWall ? wallY - y - 0.5 : 0;
        for (let x = 0; x < width; x += 1) if (!lit(x + 0.5, depth, z, -1)) surface[y * width + x] = 1;
    }

    const onCaster = options.casters.map((c, index): Raster | undefined => {
        const s = standing[index];
        if (c.receives === false) return undefined;
        const ground = Math.max(0, Math.min(c.raster.height, Math.round(c.groundY ?? c.raster.height)));
        if (ground <= 0) return undefined;
        // A thing with depth takes its shadows in depth: its front in the middle of the picture, its sides back towards the left and right edges.
        const front = c.y + ground;
        const reach = Math.max(0, c.depth ?? 0);
        const FACADE = 0.85;
        const half = c.raster.width / 2;
        const px = new Uint8Array(c.raster.width * c.raster.height);
        let any = false;
        for (let y = 0; y < ground; y += 1) {
            for (let x = 0; x < c.raster.width; x += 1) {
                if (c.raster.px[y * c.raster.width + x] === 0) continue;
                // The facade is flat across the middle of the picture; only the outer bands lean back as its sides.
                const lean = Math.max(0, Math.min(1, (Math.abs(x + 0.5 - half) / half - FACADE) / (1 - FACADE)));
                const depth = front - reach * lean;
                if (!lit(c.x + x + 0.5, depth, ground - y - 0.5, s ? index : -1, lean === 0 ? reach : 0)) {
                    px[y * c.raster.width + x] = 1;
                    any = true;
                }
            }
        }
        return any ? { width: c.raster.width, height: c.raster.height, colors: ["", color], px } : undefined;
    });

    return { surface: options.ground === false ? undefined : { width, height, colors: ["", color], px: surface }, onCaster };
}
