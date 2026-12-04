/**
 * Streams and ponds as shapes, not tiles: a winding line with a width that changes along it, and uneven pools. Each answers
 * `isWater(x, y)` for the pixels of a picture, so a map can lay water over its ground along any curve and then draw the banks with
 * `paintShore`. Everything is a plain function of position, so the same inputs always give the same water.
 */

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** 0 before `from`, 1 after `to`, and a smooth S between: the way a stream fills out, or a thread of water begins. */
export function ramp(x: number, from: number, to: number): number {
    if (to === from) return x < from ? 0 : 1;
    return smooth(Math.min(1, Math.max(0, (x - from) / (to - from))));
}

/** One wave of a meander: how far it swings, how fast (radians a pixel) and where it starts. */
export type Wave = readonly [amplitude: number, frequency: number, phase: number];

/**
 * A winding line: `base` plus the sum of some sine waves, as a function of x. Two or three waves of different lengths look like a
 * stream wandering across flat ground.
 */
export function meander(base: number, waves: readonly Wave[]): (x: number) => number {
    return (x) => base + waves.reduce((sum, [amplitude, frequency, phase]) => sum + amplitude * Math.sin(x * frequency + phase), 0);
}

/** A small pond: an oval of radii `rx` and `ry` about (`x`, `y`), its edge pushed in and out so it is never a clean oval. */
export interface Pool {
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
}

/** Whether a pixel is in a pool. */
export function inPool(pool: Pool, x: number, y: number): boolean {
    const dx = (x - pool.x) / pool.rx;
    const dy = (y - pool.y) / pool.ry;
    const angle = Math.atan2(dy, dx);
    const edge = 1 + 0.22 * Math.sin(angle * 3 + 1) + 0.1 * Math.sin(angle * 5);
    return dx * dx + dy * dy < edge * edge;
}

export interface WaterwayOptions {
    /** The stream's middle line: the y of its centre at each x. See `meander`. */
    readonly centre: (x: number) => number;
    /** Half the stream's width at each x. See `ramp`, to start it as a thread and open it out into a mouth. */
    readonly reach: (x: number) => number;
    /** The first x it flows at: nothing further upstream is water, except the pools. */
    readonly from: number;
    /** Pools, such as the spring it rises from. */
    readonly pools?: readonly Pool[];
    /** Stretches of x that are dry, where a bridge or a ford crosses it. */
    readonly dry?: readonly (readonly [number, number])[];
}

/** The water of a stream and its pools, as a test for each pixel of the picture. */
export function waterway(options: WaterwayOptions): (x: number, y: number) => boolean {
    const { centre, reach, from, pools = [], dry = [] } = options;
    return (x, y) => {
        if (dry.some(([a, b]) => x >= a && x < b)) return false;
        if (pools.some((p) => inPool(p, x, y))) return true;
        return x >= from && Math.abs(y - centre(x)) < reach(x);
    };
}
