import { TILE_SIZE, walkCycle } from "@ragtechdev/pixel-sprites";
import type { Direction } from "./input";

/** One frame of a walk: the value of an avatar's `legPose` option. */
export type LegPoseName = (typeof walkCycle)[number] | "neutral";

/** Whatever walks: a walker or a mover both fit. Position is in world pixels. */
export interface Strider {
    readonly x: number;
    readonly y: number;
    readonly facing: Direction;
    readonly moving: boolean;
}

/**
 * The legs of a walking character for this frame, as an avatar's `legPose`. The frame comes from how far the character has travelled,
 * not from the clock, so the feet match the ground: a frame every half stride, and `stride` pixels (two tiles by default) make one full
 * step with each foot. Walking left or up the position counts down, so the cycle runs backwards to match. It is `"neutral"` when the
 * character is standing still. Use it for the hero and for anyone else who moves.
 */
export function legPoseOf({ x, y, facing, moving }: Strider, stride = 2 * TILE_SIZE): LegPoseName {
    if (!moving) return "neutral";
    const travelled = facing === "left" || facing === "up" ? -(x + y) : x + y;
    const along = ((travelled % stride) + stride) % stride;
    return walkCycle[Math.floor(along / (stride / walkCycle.length))];
}
