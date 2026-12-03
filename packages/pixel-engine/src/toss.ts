import type { Point } from "./steer";

export interface TossOptions {
    /** Seconds the flight takes. Default 0.9. */
    readonly duration?: number;
    /** Pixels the item rises at the middle of its flight. Default 10. */
    readonly arc?: number;
}

/** Where to draw an item in flight now. `item` is whatever the game gave it. */
export interface Flight<T> {
    readonly item: T;
    readonly x: number;
    readonly y: number;
    /** How far along it is, from 0 up to 1. */
    readonly progress: number;
}

export interface Toss<T> {
    /** The flight now, or undefined when nothing is flying. */
    readonly flight: Flight<T> | undefined;
    /**
     * Sends `item` from one point to another in a little arc, like handing something over. `to` can be a function, so it lands in the hands of
     * someone who moves. A new toss replaces one still flying.
     */
    start(item: T, from: Point, to: Point | (() => Point)): void;
    update(dt: number): void;
}

/** An item passing between two people: the time and the arc, so the game only draws it where it is. It draws nothing and takes any item. */
export function createToss<T>({ duration = 0.9, arc = 10 }: TossOptions = {}): Toss<T> {
    if (!(duration > 0)) throw new Error("duration must be a positive number of seconds");
    let current: { item: T; from: Point; to: Point | (() => Point); left: number } | undefined;
    return {
        get flight() {
            if (!current) return undefined;
            const t = Math.min(1, Math.max(0, 1 - current.left / duration));
            const to = typeof current.to === "function" ? current.to() : current.to;
            return { item: current.item, x: current.from.x + (to.x - current.from.x) * t, y: current.from.y + (to.y - current.from.y) * t - Math.sin(t * Math.PI) * arc, progress: t };
        },
        start(item, from, to) {
            current = { item, from, to, left: duration };
        },
        update(dt) {
            if (current && (current.left -= dt) <= 0) current = undefined;
        }
    };
}
