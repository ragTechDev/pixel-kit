import type { Direction } from "./input";
import { stepToward, type Point } from "./steer";
import type { Rect } from "./popups";

export interface WandererOptions {
    /** The area to keep to, in cells (or pixels when `cell` is 1): the wanderer picks a cell in it, walks there, rests, and picks another. */
    readonly area: Rect;
    /** Pixels in a cell. Default 1. A tile game gives its tile size, so the wanderer stops on whole tiles. */
    readonly cell?: number;
    /** Pixels a second. */
    readonly speed: number;
    /** Gives numbers from 0 up to, not including, 1. The engine has no randomness of its own: give a seeded one to make a camp wander the same way each time. */
    readonly random: () => number;
    /** Seconds between arriving and setting off again, from the first to the second (a random time between). Default `[1.5, 5.5]`. */
    readonly rest?: readonly [number, number];
    /** Seconds to wait after bumping into something before choosing again. Default `[0.6, 1.6]`. */
    readonly bump?: readonly [number, number];
    /** Seconds to stand before the first walk. Default 0. */
    readonly wait?: number;
    /** The way they face to begin with. Default "down". */
    readonly facing?: Direction;
}

export interface Wanderer {
    /** Whether they are walking this frame. */
    readonly moving: boolean;
    readonly facing: Direction;
    /**
     * Moves on by `dt` seconds from `at` and returns where they are now. `canStand(next)` says whether they can be at `next`: when it says no they
     * stop where they are and wait a moment before choosing again.
     */
    update(dt: number, at: Point, canStand: (next: Point) => boolean): Point;
    /** Stands them still this frame (talking, or the game is busy) without starting the rest over. */
    stop(): void;
    /** Faces them a way, for turning to someone. */
    face(direction: Direction): void;
}

const between = (random: () => number, [from, to]: readonly [number, number]) => from + random() * (to - from);

/**
 * Someone who strolls (or runs: just give a faster speed and shorter rests) between cells of an area, one axis at a time. It owns the walking
 * and the waiting and nothing else: the game gives where they are, and what they can stand on, and draws them.
 */
export function createWanderer({ area, cell = 1, speed, random, rest = [1.5, 5.5], bump = [0.6, 1.6], wait = 0, facing = "down" }: WandererOptions): Wanderer {
    let goal: Point | undefined;
    let waiting = wait;
    let looking = facing;
    let walking = false;
    return {
        get moving() {
            return walking;
        },
        get facing() {
            return looking;
        },
        stop() {
            walking = false;
        },
        face(direction) {
            looking = direction;
        },
        update(dt, at, canStand) {
            if (!goal) {
                walking = false;
                waiting -= dt;
                if (waiting > 0) return at;
                goal = { x: (area.x + Math.floor(random() * area.width)) * cell, y: (area.y + Math.floor(random() * area.height)) * cell };
            }
            const next = stepToward(at, goal, speed * dt, looking);
            if (next.arrived) {
                goal = undefined;
                waiting = between(random, rest);
                walking = false;
                return at;
            }
            looking = next.facing;
            if (canStand(next)) {
                walking = true;
                return { x: next.x, y: next.y };
            }
            goal = undefined;
            waiting = between(random, bump);
            walking = false;
            return at;
        }
    };
}
