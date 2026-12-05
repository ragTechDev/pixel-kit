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
    readonly depth: number;
    readonly ground: number;
}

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
        return ground > 0 ? { raster: c.raster, left: c.x, depth: c.y + ground, ground } : undefined;
    });
    // For the sun: how far a ray goes sideways and up for each row of floor it goes towards the light.
    const az = sun ? (sun.azimuth * Math.PI) / 180 : 0;
    const toX = Math.sin(az);
    const toDepth = -Math.cos(az);
    const rise = sun ? Math.tan((sun.elevation * Math.PI) / 180) : 0;

    /** Whether a point at `x`, `depth` (a row of the floor) and `z` (pixels above the floor) can see the light, skipping the caster at `skip`. */
    const lit = (x: number, depth: number, z: number, skip: number): boolean => {
        if (!sun && light && Math.abs(light.y - depth) < 1e-9) return true; // level with the lamp: the cut-outs, edge on, hide nothing
        for (let i = 0; i < standing.length; i += 1) {
            const s = standing[i];
            if (!s || i === skip) continue;
            let sx: number;
            let hz: number;
            if (sun) {
                if (Math.abs(toDepth) < 1e-9) continue; // the sun is along the cut-outs' planes: they hide nothing
                const t = (s.depth - depth) / toDepth; // ground travelled towards the sun to reach this plane
                if (t <= 0) continue;
                sx = x + toX * t;
                hz = z + rise * t; // the direction is a unit length, so t is also the distance along the ground
            } else {
                const l = light as PointLight;
                const t = (s.depth - depth) / (l.y - depth);
                if (t <= 0 || t >= 1) continue; // its plane is not between the point and the lamp
                sx = x + (l.x - x) * t;
                hz = z + (l.height - z) * t;
            }
            const px = Math.floor(sx - s.left);
            if (px < 0 || px >= s.raster.width) continue;
            if (hz < 0) continue;
            const py = s.ground - 1 - Math.floor(hz);
            if (py < 0 || py >= s.ground) continue;
            if (s.raster.px[py * s.raster.width + px] !== 0) return false;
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
        const depth = c.y + ground;
        const px = new Uint8Array(c.raster.width * c.raster.height);
        let any = false;
        for (let y = 0; y < ground; y += 1) {
            for (let x = 0; x < c.raster.width; x += 1) {
                if (c.raster.px[y * c.raster.width + x] === 0) continue;
                if (!lit(c.x + x + 0.5, depth, ground - y - 0.5, s ? index : -1)) {
                    px[y * c.raster.width + x] = 1;
                    any = true;
                }
            }
        }
        return any ? { width: c.raster.width, height: c.raster.height, colors: ["", color], px } : undefined;
    });

    return { surface: options.ground === false ? undefined : { width, height, colors: ["", color], px: surface }, onCaster };
}
