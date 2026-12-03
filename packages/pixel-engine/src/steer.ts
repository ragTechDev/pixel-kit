import type { Direction } from "./input";

/** A point in world pixels. */
export interface Point {
    readonly x: number;
    readonly y: number;
}

/** Where a step toward a goal ends up. */
export interface Step extends Point {
    /** The way the step went, or the facing it was given when it did not move. */
    readonly facing: Direction;
    /** True when the point was already within `tolerance` of the goal on both axes. */
    readonly arrived: boolean;
}

/**
 * One step of up to `distance` pixels from `from` toward `goal`, along one axis at a time (across first, then up or down), the way a person
 * walks between tents. It checks nothing in the world: the caller tests where it would land and decides whether to take it. `tolerance` is how
 * near, in pixels on each axis, counts as there (default 1). Use it for a scripted walk (follow a list of points by moving on to the next
 * when `arrived`) or inside a wanderer.
 */
export function stepToward(from: Point, goal: Point, distance: number, facing: Direction = "down", tolerance = 1): Step {
    const dx = goal.x - from.x;
    const dy = goal.y - from.y;
    if (Math.abs(dx) <= tolerance && Math.abs(dy) <= tolerance) return { x: from.x, y: from.y, facing, arrived: true };
    const across = Math.abs(dx) > tolerance;
    const remaining = Math.abs(across ? dx : dy);
    const sign = Math.sign(across ? dx : dy);
    const step = Math.min(Math.max(0, distance), remaining);
    return {
        x: across ? from.x + sign * step : from.x,
        y: across ? from.y : from.y + sign * step,
        facing: across ? (sign < 0 ? "left" : "right") : sign < 0 ? "up" : "down",
        arrived: false
    };
}
