import { TILE_SIZE, animalSize, buildAnimal, walkCycle, type AnimalConfig, type HeadOrientation, type Raster } from "@ragtechdev/pixel-sprites";
import type { Box } from "@ragtechdev/pixel-sprites";
import type { Direction } from "@ragtechdev/pixel-engine";
import type { Pen } from "./maps";

/** Pixels per second an animal walks at. */
const SPEED = 14;
/** Pixels of walking per step of the walk cycle. */
const STRIDE = 3;

const orientation: Record<Direction, HeadOrientation> = { up: "back", down: "front", left: "left", right: "right" };
const directions: readonly Direction[] = ["up", "down", "left", "right"];
const step: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** One animal in a pen: where it is (the top-left of its picture, in pixels), and what it is doing. */
export interface Critter {
    readonly config: AnimalConfig;
    readonly width: number;
    readonly height: number;
    x: number;
    y: number;
    facing: Direction;
    /** Where it is walking, or undefined while it stands. */
    heading: Direction | undefined;
    /** Seconds until it decides again. */
    timer: number;
    travelled: number;
}

export interface Herd {
    readonly critters: readonly Critter[];
    /** Moves the animals on by `dt` seconds. `blockers` are boxes they will not walk into, such as the hero's feet. */
    update(dt: number, blockers?: readonly Box[]): void;
    /** Makes an animal stand still for `seconds`, turned to `facing`: it has been spoken to. */
    attend(critter: Critter, facing: Direction, seconds: number): void;
    /** The picture of an animal now: facing the way it walks, mid-step if it is walking. */
    frame(critter: Critter): Raster;
}

/** The row of feet along the bottom of an animal: what blocks others, and what is blocked. */
export const critterFeet = (c: Pick<Critter, "x" | "y" | "width" | "height">): Box => ({ x: c.x, y: c.y + c.height - 6, width: c.width, height: 6 });
/** What blocks one animal from another: the row of feet along the bottom of each. */
const feet = (c: Critter, x = c.x, y = c.y) => ({ x, y: y + c.height - 6, width: c.width, height: 6 });
const hits = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/**
 * The animals of a pen, wandering at random: each stands for a moment, then walks a little way in one direction, never leaving the
 * fence or walking through another animal. `random` is the source of choices (0 to 1), so a test can make it steady.
 */
export function createHerd(pen: Pen, random: () => number = Math.random): Herd {
    const bounds = { x: pen.area.x * TILE_SIZE, y: pen.area.y * TILE_SIZE, width: pen.area.width * TILE_SIZE, height: pen.area.height * TILE_SIZE };
    const critters: Critter[] = [];
    pen.animals.forEach((config, i) => {
        const { width, height } = animalSize(config.species ?? "chicken");
        // Spread along the pen to start, so none begins inside another.
        const slot = bounds.width / pen.animals.length;
        const critter: Critter = {
            config,
            width,
            height,
            x: Math.min(bounds.x + bounds.width - width, Math.round(bounds.x + i * slot + (slot - width) / 2)),
            y: Math.round(bounds.y + random() * Math.max(0, bounds.height - height)),
            facing: "down",
            heading: undefined,
            timer: random() * 2,
            travelled: 0
        };
        critters.push(critter);
    });
    const decide = (c: Critter) => {
        if (random() < 0.4) {
            c.heading = undefined;
            c.timer = 0.8 + random() * 1.6;
            return;
        }
        c.heading = directions[Math.floor(random() * directions.length)];
        c.facing = c.heading;
        c.timer = 0.5 + random() * 1.2;
    };
    return {
        critters,
        attend(c, facing, seconds) {
            c.heading = undefined;
            c.facing = facing;
            c.timer = seconds;
        },
        update(dt, blockers = []) {
            for (const c of critters) {
                c.timer -= dt;
                if (c.timer <= 0) decide(c);
                if (!c.heading) continue;
                const [dx, dy] = step[c.heading];
                const x = c.x + dx * SPEED * dt;
                const y = c.y + dy * SPEED * dt;
                const inside = x >= bounds.x && x <= bounds.x + bounds.width - c.width && y >= bounds.y && y <= bounds.y + bounds.height - c.height;
                const crowded = critters.some((o) => o !== c && hits(feet(c, x, y), feet(o))) || blockers.some((b) => hits(feet(c, x, y), b));
                if (!inside || crowded) {
                    // Stopped by the fence or a neighbour: stand a moment, then choose again.
                    c.heading = undefined;
                    c.timer = 0.2 + random() * 0.4;
                    continue;
                }
                c.x = x;
                c.y = y;
                c.travelled += SPEED * dt;
            }
        },
        frame(c) {
            const pose = c.heading ? walkCycle[Math.floor(c.travelled / STRIDE) % walkCycle.length] : "neutral";
            return buildAnimal({ ...c.config, headOrientation: orientation[c.facing], legPose: pose });
        }
    };
}
