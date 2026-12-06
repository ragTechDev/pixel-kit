import type { Raster } from "../core/compose";
import { compact, noise, type ShoreColors } from "./shoreline";

/** How a tide and its glints move over a loop of `frames` pictures. */
export interface TideOptions {
    /** How many pictures make one full loop; frame `frames` is the same as frame 0, so the loop has no jump. */
    readonly frames: number;
    /** How far, in pixels, the waterline comes in and goes out. Default 4. */
    readonly swing?: number;
    /** How many pixels along the coast one swell is, so the water comes up the beach in rolling waves, not all at once. Default 48. */
    readonly wavelength?: number;
}

/**
 * The coast at one moment of a loop: your coast curve (`coast(y)` is the x where the water begins on pixel row `y`) with the waterline
 * moved in and out, in swells that roll along the beach. Pass the result as the sea's edge to `paintShore` for each frame. At frame 0 and
 * at `frames` it is the same line, and over the loop it moves by at most about `swing` pixels either way.
 */
export function tideCoast(coast: (y: number) => number, frame: number, options: TideOptions): (y: number) => number {
    const frames = Math.max(1, Math.round(options.frames));
    const swing = options.swing ?? 4;
    const length = Math.max(8, options.wavelength ?? 48);
    const t = (2 * Math.PI * frame) / frames;
    return (y) => coast(y) + swing * (0.75 * Math.sin(t - (2 * Math.PI * y) / length) + 0.25 * Math.sin(2 * t + (2 * Math.PI * y) / (length * 0.6)));
}

/** How the sea glistens. */
export interface GlistenOptions extends TideOptions {
    /** Which picture of the loop this is, from 0 to `frames - 1`. */
    readonly frame: number;
    /** The share of the sea that twinkles at any one time, from 0 to about 0.05. Default 0.012. */
    readonly sparkle?: number;
}

/**
 * Makes the open sea move and glisten: a few points that flash white for a frame and fade through the shallows' light colour, and faint
 * ripples that drift across the water. Only the sea's own colours (`colors.water`) are repainted, so foam, shallows, rocks and piers keep their
 * look. Call it for each frame of the loop on the picture that `paintShore` made; the loop has no jump from the last frame to the first.
 * Returns a new picture the same size, the same one every time.
 */
export function glisten(source: Raster, isWater: (x: number, y: number) => boolean, colors: ShoreColors, options: GlistenOptions): Raster {
    const frames = Math.max(2, Math.round(options.frames));
    const frame = ((Math.round(options.frame) % frames) + frames) % frames;
    const sparkle = options.sparkle ?? 0.012;
    const ground = compact(source);
    const { width, height } = ground;
    const palette = [...ground.colors];
    const indexOf = (hex: string): number => {
        const found = palette.indexOf(hex);
        if (found >= 0) return found;
        if (palette.length >= 256) throw new Error("glisten: the picture has no room for more colours");
        palette.push(hex);
        return palette.length - 1;
    };
    const foam = indexOf(colors.foam);
    const light = indexOf(colors.shallow);
    const sea = new Set(colors.water.map((c) => ground.colors.indexOf(c)).filter((i) => i >= 0));
    const ripple = 23;
    const drift = Math.floor((frame * ripple) / frames);
    const out = new Uint8Array(ground.px);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const i = y * width + x;
            if (!sea.has(ground.px[i]) || !isWater(x, y)) continue;
            const cell = noise((x >> 1) + 977, (y >> 1) + 313);
            if (cell < sparkle) {
                // each point has its own moment in the loop: a flash, then a fading glow
                const k = (frame + Math.floor(noise(x >> 1, y >> 1) * frames)) % frames;
                if (k === 0) out[i] = foam;
                else if (k === 1 || k === 2) out[i] = light;
            } else if (noise(x >> 3, y >> 2) < 0.45 && (((x >> 1) + (y >> 1) * 3 + ripple * 8 - drift) % ripple === 0 || ((x >> 1) + (y >> 1) * 3 + ripple * 8 - drift) % ripple === 1)) {
                out[i] = light;
            }
        }
    }
    return { width, height, colors: palette, px: out };
}
