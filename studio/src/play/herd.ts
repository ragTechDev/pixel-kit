import { TILE_SIZE, animalSize, buildAnimal, animalInk, buildAnimalParts, drinkCycle, peckCycle, scratchCycle, swimCycle, dabbleCycle, earCycle, eatCycle, sleepCycle, chickenSleepCycle, tailCycle, earPerkCycle, walkCycle, type AnimalConfig, type AnimalGrass, type HeadOrientation, type Raster } from "@ragtechdev/pixel-sprites";
import type { Box } from "@ragtechdev/pixel-sprites";
import type { Direction } from "@ragtechdev/pixel-engine";
import type { Pen } from "./maps";
import { advance, pressed, resting, wingPoseOf, type WingMotion } from "../wingMotion";

/** How each kind of animal gets about: pixels a second, pixels of walking per step of the walk cycle, how often it stands (0 to 1) and for how long. */
const gait: Record<string, { speed: number; stride: number; idle: number; rest: number }> = {
    chicken: { speed: 12, stride: 3, idle: 0.5, rest: 1.6 },
    duck: { speed: 11, stride: 3, idle: 0.45, rest: 1.8 },
    // A dog trots about and hardly stops.
    // Its legs swing 2 pixels a pose from the side (`DOG_LEG_SWING`), so a pose is 2 pixels of walking and its feet stay where they are on the ground.
    dog: { speed: 16, stride: 2, idle: 0.15, rest: 0.8 },
    // A cow ambles, and stands a good while.
    // Her legs swing 2 pixels a pose (`LEG_SWING`), so a pose is 2 pixels of walking and a full step, four poses, is 8: about a second at her pace.
    cow: { speed: 7, stride: 2, idle: 0.55, rest: 3 },
    // A sheep is a little quicker on her shorter legs, and takes the same two-pixel poses as the cow.
    sheep: { speed: 8, stride: 2, idle: 0.5, rest: 2.5 }
};
/** The animals that graze, doze, blink, wiggle their ears and drink at the trough: the cow and the sheep. */
const grazer = (c: { config: AnimalConfig }) => c.config.species === "cow" || c.config.species === "sheep";
/** The animals that doze, blink and move their ears when they stand: the cow, the sheep and the dog (which does not graze, and has no trough in its part of the town). */
const dog = (c: { config: AnimalConfig }) => c.config.species === "dog";
const mammal = (c: { config: AnimalConfig }) => grazer(c) || dog(c);
/**
 * What a hen does whenever she stops, one after another and round again: pecks at the ground, shakes her tail, opens her wings, flaps them and folds them, then scratches the ground with a foot. Each hen begins at a
 * different one, so they are not all doing the same thing at once. A hen the hero speaks to flaps her wings as well.
 */
const HEN_MOTIONS = ["peck", "shake", "flap", "scratch", "sleep"] as const;
/**
 * A duck does the same when it stops on land, but eats grass where a hen pecks. Afloat it floats and bobs, shakes its tail, opens and flaps its wings, dabbles (head down into the water, tail up) and dozes, each
 * of them with the swimming of its legs and body under the water, which is what the picture shows.
 */
const DUCK_LAND_MOTIONS = ["eat", "shake", "flap", "scratch", "sleep"] as const;
const DUCK_WATER_MOTIONS = ["float", "shake", "dabble", "flap", "sleep"] as const;
type Motion = (typeof HEN_MOTIONS)[number] | (typeof DUCK_LAND_MOTIONS)[number] | (typeof DUCK_WATER_MOTIONS)[number] | "none";
/** A duck eats for a while, floats and bobs for a while, and dabbles a pose at a time through its whole dip; swimming, it takes a stroke (one bob) every few pixels, and bobs slowly when it floats still. */
const EAT_FOR = { min: 1.8, spread: 1.4 };
const FLOAT_FOR = { min: 1.4, spread: 1.6 };
const DABBLE_STEP = 0.3;
const DABBLE_FOR = { min: dabbleCycle.length * DABBLE_STEP, spread: 0.6 };
const STROKE = 3;
const BOB_STEP = 0.5;
/** A duck swims a little faster than it walks. */
const SWIM_PACE = 1.25;
/** Seconds each pose of a peck lasts (a peck is raised, lowered, level) and each pose of a shake (left, level, right, level), and how long she goes on for. */
const PECK_STEP = 0.18;
const SHAKE_STEP = 0.07;
const SCRATCH_STEP = 0.2;
const SCRATCH_FOR = { min: 1.2, spread: 1 };
/** Dozing: her eyes shut and a snot bubble grows, is held and pops, once at each side of her beak: a whole round of the cycle, and a little more. */
const DOZE_STEP = 0.5;
const DOZE_FOR = { min: 4, spread: 2 };
const PECK_FOR = { min: 1.4, spread: 1.4 };
const SHAKE_FOR = { min: 0.8, spread: 0.7 };
/** Seconds each pose of her wings opening, flapping and folding lasts, and how long she flaps for between opening and folding them. */
const FLAP_STEP = 0.1;
const FLAP_FOR = { min: 1, spread: 1 };
/** A hen: the chicken, which has a head to peck with and a tail to shake. */
const hen = (c: { config: AnimalConfig }) => c.config.species === "chicken";
/** A duck, which walks on land and swims on water, if there is any. */
const duck = (c: { config: AnimalConfig }) => c.config.species === "duck";
/** The birds that shake their tails, open and flap their wings, scratch and doze when they stop: the chicken and the duck. */
const bird = (c: { config: AnimalConfig }) => hen(c) || duck(c);
/** A chick or a juvenile is too small for the ramp of the hen house: only a grown chicken goes in. */
const grown = (c: { config: AnimalConfig }) => (c.config.chickenStage ?? "adult") === "adult";

/** A calf, a lamb or a puppy: the small stage of the cow, the sheep and the dog. */
const young = (c: { config: AnimalConfig }) => c.config.stage === "calf" || c.config.sheepStage === "lamb" || c.config.dogStage === "puppy";
/**
 * How the animal gets about. A calf or a lamb is a little slower on legs that swing a pixel a pose (the cow\'s and the sheep\'s swing of two is scaled down with her), so a step of hers
 * is half as far and her feet stay where they are on the ground.
 */
const walk = (c: { config: AnimalConfig }) => {
    const g = gait[c.config.species ?? "chicken"];
    return young(c) ? { ...g, speed: g.speed * 0.85, stride: Math.max(1, Math.round(g.stride * 0.62)) } : g;
};
/** Seconds each pose of eating grass lasts: a bite, then the chews. */
const EAT_STEP = 0.3;
/** Seconds each pose of an idle tail swish lasts, and of a dog's wag, which is quick. */
const SWISH_STEP = 0.5;
const WAG_STEP = 0.16;
/** A cow wiggles her ears now and then: a burst this many seconds long, a pose every `WIGGLE_STEP`, and a rest of a few seconds between. */
const WIGGLE_TIME = 0.9;
const WIGGLE_STEP = 0.12;
const WIGGLE_REST = { min: 3, spread: 5 };
/** A cow blinks now and then: her eyes shut for `BLINK_TIME` seconds, then stay open for a few. */
const BLINK_TIME = 0.14;
const BLINK_GAP = { min: 2, spread: 4 };
/** Sleeping: how long a nap lasts, how long each frame of the snot bubble shows, and how close the hero can come before she wakes. */
const SLEEP_FOR = { min: 8, spread: 6 };
const SLEEP_STEP = 0.6;
const WAKE_DISTANCE = 28;
/** Drinking: how long she drinks for, and how long each lap of the tongue takes. */
const DRINK_FOR = { min: 6, spread: 4 };
const DRINK_STEP = 0.2;
/** How long she waits for the way to her goal to clear before giving up on it, in seconds. */
const WAIT_FOR = 4;
/** A hen goes in to the hen house for this many seconds. */
const INSIDE_FOR = { min: 3, spread: 3 };
/** The chance, each time a hen stops and chooses, that she goes in to the hen house. */
const COOP_CHANCE = 0.1;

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
    /** Whether a cow is asleep (standing, head down, eyes shut, a snot bubble), and for how many more seconds, and how long she has slept, which times the bubble. */
    sleeping: boolean;
    sleepFor: number;
    sleepClock: number;
    /** Whether a duck is on the water, floating and swimming, with its legs and the lower part of its body under it. */
    swimming: boolean;
    /** Whether she is drinking at the water, how many more seconds, and the clock that times the laps of her tongue. */
    drinking: boolean;
    drinkFor: number;
    drinkClock: number;
    /** Where she is walking to, in pixels (the top-left of her picture), and what she does when she gets there. Only a cow with water to go to has one. */
    goal: { x: number; y: number; then: "drink" | "rest" | "enter" | "hide" | "leave" } | undefined;
    /** A hen that has gone into the hen house, and how many more seconds she stays there. She is not drawn, and not in anyone's way, until she comes out. */
    inside: boolean;
    insideFor: number;
    /** Which of the trough's places (`Pen.drink.spots`) she is going to or drinking at. Only meaningful while she is. */
    spot: number;
    /** Seconds she has been held up on the way to her goal by another animal in her way. She gives up the goal after a few. */
    waited: number;
    /** Seconds into a blink (0 when her eyes are open), and until the next one. */
    blink: number;
    blinkIn: number;
    /** Whether a cow standing still is eating grass, which she does for a stretch whenever she stops, and not while she walks or is being petted. */
    grazing: boolean;
    /** Where a cow holds its head: raised when it has been spoken to. Other animals have no head pose. */
    headPose: "level" | "raised" | "lowered";
    /** Seconds it has been standing, which times the swish of its tail while it idles. Zero again when it walks. */
    idle: number;
    /** Seconds into an ear wiggle, or 0 when the ears are at rest. Only a cow wiggles. */
    wiggle: number;
    /** Seconds until the next wiggle. */
    wiggleIn: number;
    /** A hen's motion now (pecking, shaking her tail, or neither), how long she has been at it, and which of her motions is next. Only a chicken has them. */
    motion: Motion;
    motionClock: number;
    motionNext: number;
    /** Her wings: at rest, or opening, flapping, finishing a flap or folding (see `wingMotion`), the time to the next pose, and how long she flaps for. */
    wings: WingMotion;
    wingClock: number;
    flapFor: number;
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
    frame(critter: Critter, grass?: AnimalGrass): Raster;
    /** The picture of an animal in two parts on one canvas, her body and her head, to be drawn one over the other at the same place, or with something between them. */
    parts(critter: Critter, grass?: AnimalGrass): { body: Raster; head: Raster };
    /** While a cow is drinking, the line to sort her head on, which is in front of the trough she drinks from, so her head and tongue show over it and her body stays behind it. Otherwise undefined. */
    headLine(critter: Critter): number | undefined;
    /** The line to sort an animal's body on while it is going to, at or leaving the trough and over it, which is behind the trough; otherwise undefined and it is sorted on its bottom edge. */
    bodyLine(critter: Critter): number | undefined;
    /** The row of feet along the bottom of what is drawn, which blocks the hero and the other animals: as wide as the animal looks from where it is facing, not as the whole canvas. */
    feetOf(critter: Critter): Box;
    /** Everything that is drawn of an animal, for telling whether the hero is in front of it. */
    bodyOf(critter: Critter): Box;
}

/** Rows of feet along the bottom of an animal that block: what it stops others walking into. */
const FEET = 6;

/** Where the visible pixels of a picture are: all of them, and the bottom rows alone, which are the feet. The canvas has empty margins that change with the view. */
interface Visible {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
    readonly feetLeft: number;
    readonly feetRight: number;
}
const seen = new WeakMap<Raster, Visible>();
function visible(r: Raster): Visible {
    let found = seen.get(r);
    if (found) return found;
    let [left, right, top, bottom] = [r.width, 0, r.height, 0];
    for (let y = 0; y < r.height; y += 1) {
        for (let x = 0; x < r.width; x += 1) {
            if (!r.px[y * r.width + x]) continue;
            left = Math.min(left, x);
            right = Math.max(right, x + 1);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y + 1);
        }
    }
    let [feetLeft, feetRight] = [r.width, 0];
    for (let y = Math.max(top, bottom - FEET); y < bottom; y += 1) {
        for (let x = 0; x < r.width; x += 1) {
            if (!r.px[y * r.width + x]) continue;
            feetLeft = Math.min(feetLeft, x);
            feetRight = Math.max(feetRight, x + 1);
        }
    }
    found = { left, right, top, bottom, feetLeft, feetRight };
    seen.set(r, found);
    return found;
}
const hits = (a: { x: number; y: number; width: number; height: number }, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const tips = new Map<string, number>();

/** How far down her picture the tip of her tongue goes when it is out as far as it goes in a drink: the lowest row of the tongue\'s colour in the longest of the drinking frames. */
function tongueTip(c: { config: AnimalConfig }, orientation: HeadOrientation): number {
    const key = `${JSON.stringify(c.config)}|${orientation}`;
    let tip = tips.get(key);
    if (tip === undefined) {
        tip = 0;
        for (const frame of drinkCycle) {
            const r = buildAnimal({ ...c.config, headOrientation: orientation, legPose: "neutral", ...frame });
            for (let y = r.height - 1; y > tip; y -= 1) {
                if ([...Array(r.width).keys()].some((x) => r.colors[r.px[y * r.width + x]]?.toLowerCase() === animalInk.tongue.toLowerCase())) {
                    tip = y;
                    break;
                }
            }
        }
        tips.set(key, tip);
    }
    return tip;
}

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
            x: Math.max(bounds.x, Math.min(bounds.x + bounds.width - width, Math.round(bounds.x + i * slot + (slot - width) / 2))),
            y: Math.round(bounds.y + random() * Math.max(0, bounds.height - height)),
            facing: "down",
            headPose: "level",
            grazing: false,
            swimming: false,
            sleeping: false,
            sleepFor: 0,
            sleepClock: 0,
            drinking: false,
            drinkFor: 0,
            drinkClock: 0,
            goal: undefined,
            inside: false,
            insideFor: 0,
            spot: 0,
            waited: 0,
            blink: 0,
            blinkIn: BLINK_GAP.min + random() * BLINK_GAP.spread,
            idle: random() * 2,
            wiggle: 0,
            wiggleIn: WIGGLE_REST.min + random() * WIGGLE_REST.spread,
            motion: "none",
            motionClock: 0,
            motionNext: Math.floor(random() * HEN_MOTIONS.length),
            wings: resting,
            wingClock: 0,
            flapFor: 0,
            heading: undefined,
            timer: random() * 2,
            travelled: 0
        };
        critters.push(critter);
    });
    // Where her picture goes to drink at a place: in profile her muzzle is at the water\'s edge, facing us the middle of her is at the place, and either way the tip of her tongue, when it is
    // out as far as it goes, reaches the row of the water that the place says. Whatever the size of her head, she touches the water and no more.
    const drinkSpot = (c: Critter, spot: number) => {
        const at = pen.drink!.spots[spot];
        const orientation: HeadOrientation = at.facing === "right" ? "right" : "front";
        const v = visible(buildAnimal({ ...c.config, headOrientation: orientation, legPose: "neutral", ...drinkCycle[0] }));
        return { x: Math.round(at.facing === "right" ? at.x - v.right : at.x - (v.left + v.right) / 2), y: Math.round(at.tongue - tongueTip(c, orientation)) };
    };
    // The places at the trough that are free: nobody is going to or drinking at one, or at one that would be in the way of it.
    const freeSpots = (c: Critter) => {
        const spots = pen.drink!.spots;
        const taken = critters.filter((o) => o !== c && (o.drinking || o.goal?.then === "drink")).map((o) => o.spot);
        return spots.map((_, i) => i).filter((i) => !taken.some((t) => t === i || spots[i].blocks?.includes(t) || spots[t].blocks?.includes(i)));
    };
    // A hen starts to flap: her wings open from rest, flap for a moment and fold, and she is not asked what to do next until they have.
    const startFlap = (c: Critter) => {
        c.motion = "flap";
        c.motionClock = 0;
        c.wings = pressed(resting);
        c.wingClock = 0;
        c.flapFor = FLAP_FOR.min + random() * FLAP_FOR.spread;
        c.timer = 1e6;
    };
    // Where a picture goes so her feet are at (x, y), as she is seen from behind or the front.
    const pictureAt = (c: Critter, x: number, y: number) => {
        const v = visible(buildAnimal({ ...c.config, headOrientation: "back", legPose: "neutral" }));
        return { x: Math.round(x - (v.left + v.right) / 2), y: Math.round(y - v.bottom) };
    };
    // Somewhere in her pen to walk back to.
    const restGoal = (c: Critter) => ({ x: Math.min(Math.max(c.x, bounds.x), bounds.x + bounds.width - c.width), y: Math.round(bounds.y + random() * Math.max(0, bounds.height - c.height)), then: "rest" as const });
    const within = (c: Critter) => c.x >= bounds.x && c.x <= bounds.x + bounds.width - c.width && c.y >= bounds.y && c.y <= bounds.y + bounds.height - c.height;
    // The middle of the water, to walk towards from the land, found once from the water in the pen.
    const pond = (() => {
        if (!pen.water) return undefined;
        const found: [number, number][] = [];
        for (let y = bounds.y; y < bounds.y + bounds.height; y += 4) for (let x = bounds.x; x < bounds.x + bounds.width; x += 4) if (pen.water(x, y)) found.push([x, y]);
        return found.length > 0 ? { x: found.reduce((a, f) => a + f[0], 0) / found.length, y: found.reduce((a, f) => a + f[1], 0) / found.length } : undefined;
    })();
    // Whether a duck is on the water: its feet, as it stands (the bottom of its picture when it is not swimming), are on a water tile.
    const afloat = (c: Critter) => {
        if (!pen.water) return false;
        const v = visible(buildAnimal({ ...c.config, headOrientation: "back", legPose: "neutral" }));
        return pen.water(c.x + (v.left + v.right) / 2, c.y + v.bottom - 1);
    };
    // Where a duck walks next: from the land, towards the water more often than not; on the water, the other way now and then (up to the shore), or anywhere.
    const duckHeading = (c: Critter): Direction => {
        if (pond && !c.swimming && random() < 0.5) {
            const dx = pond.x - (c.x + c.width / 2);
            const dy = pond.y - (c.y + c.height);
            return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        }
        if (c.swimming && random() < 0.25) return "up";
        return directions[Math.floor(random() * directions.length)];
    };
    const decide = (c: Critter) => {
        const g = walk(c);
        if (hen(c) && !within(c)) {
            // A hen that was stopped on the ramp (spoken to) walks back to her run.
            c.heading = undefined;
            c.goal = restGoal(c);
            c.timer = 1e6;
            return;
        }
        // Now and then a hen goes up the ramp and in to the hen house, one at a time.
        if (hen(c) && grown(c) && pen.coop && random() < COOP_CHANCE && !critters.some((o) => o.inside || (o.goal && o.goal.then !== "rest"))) {
            c.heading = undefined;
            c.motion = "none";
            c.headPose = "level";
            c.goal = { ...pictureAt(c, pen.coop.foot.x, pen.coop.foot.y), then: "enter" };
            c.timer = 1e6;
            return;
        }
        if (mammal(c)) {
            const roll = random();
            // Now and then she goes to the water to drink, or dozes off where she stands.
            // The trough has room for two, each at its own place; one that finds both places taken does something else.
            const free = pen.drink ? freeSpots(c) : [];
            if (free.length > 0 && roll < 0.12) {
                c.heading = undefined;
                c.grazing = false;
                c.headPose = "level";
                c.spot = free[Math.floor(random() * free.length)];
                c.goal = { ...drinkSpot(c, c.spot), then: "drink" };
                c.timer = 1e6;
                return;
            }
            if (roll < 0.2) {
                c.heading = undefined;
                c.grazing = false;
                c.headPose = "level";
                c.sleeping = true;
                c.sleepClock = 0;
                c.sleepFor = SLEEP_FOR.min + random() * SLEEP_FOR.spread;
                c.timer = 1e6;
                return;
            }
        }
        if (random() < g.idle) {
            c.heading = undefined;
            // A cow that stops often puts her head down to graze.
            c.headPose = "level";
            c.grazing = grazer(c) && random() < 0.7;
            c.timer = 0.4 + random() * g.rest;
            if (bird(c)) {
                // She goes through her motions in turn, and stays at each a moment. A duck on the water has its own, and on land eats where a hen pecks.
                const motions: readonly Motion[] = duck(c) ? (c.swimming ? DUCK_WATER_MOTIONS : DUCK_LAND_MOTIONS) : HEN_MOTIONS;
                c.motion = motions[c.motionNext % motions.length];
                c.motionNext += 1;
                c.motionClock = 0;
                if (c.motion === "flap") startFlap(c);
                else {
                    const span =
                        c.motion === "peck" ? PECK_FOR : c.motion === "eat" ? EAT_FOR : c.motion === "float" ? FLOAT_FOR : c.motion === "dabble" ? DABBLE_FOR : c.motion === "scratch" ? SCRATCH_FOR : c.motion === "sleep" ? DOZE_FOR : SHAKE_FOR;
                    c.timer = span.min + random() * span.spread;
                }
            }
            return;
        }
        c.headPose = "level";
        c.grazing = false;
        c.motion = "none";
        c.heading = duck(c) ? duckHeading(c) : directions[Math.floor(random() * directions.length)];
        c.facing = c.heading;
        c.timer = 0.5 + random() * 1.2;
    };
    // What a cow's face and head are doing: asleep (head down, eyes shut, a snot bubble growing and popping), drinking (head down, eyes shut, the
    // tongue lapping), or awake, where her eyes shut for a moment now and then.
    const mood = (c: Critter): Partial<AnimalConfig> => {
        if (c.motion === "sleep") return chickenSleepCycle[Math.floor(c.motionClock / DOZE_STEP) % chickenSleepCycle.length];
        if (c.sleeping) return sleepCycle[Math.floor(c.sleepClock / SLEEP_STEP) % sleepCycle.length];
        if (c.drinking) return drinkCycle[Math.floor(c.drinkClock / DRINK_STEP) % drinkCycle.length];
        return c.blink > 0 ? { eyePose: "closed" } : {};
    };
    const configOf = (c: Critter, grass?: AnimalGrass): AnimalConfig => ({
            ...c.config,
            headOrientation: orientation[c.facing],
            legPose: c.heading ? walkCycle[Math.floor(c.travelled / walk(c).stride) % walkCycle.length] : "neutral",
            // A pecking hen lowers and raises her head, and a shaking one wags her tail; the others hold their heads as they are and swish theirs slowly while they stand.
            headPose: c.motion === "peck" ? peckCycle[Math.floor(c.motionClock / PECK_STEP) % peckCycle.length] : c.headPose,
            ...(c.motion === "scratch" ? { scratchPose: scratchCycle[Math.floor(c.motionClock / SCRATCH_STEP) % scratchCycle.length] } : {}),
            ...(bird(c) && c.wings.phase !== "rest" ? { wingPose: wingPoseOf(c.wings) } : {}),
            // A duck on the water swims: it bobs a stroke at a time as it goes and a little while it floats, and dips its head and tail through a dabble.
            ...(c.swimming
                ? { swimPose: c.motion === "dabble" ? dabbleCycle[Math.floor(c.motionClock / DABBLE_STEP) % dabbleCycle.length] : swimCycle[Math.floor((c.heading ? c.travelled / STROKE : c.idle / BOB_STEP)) % swimCycle.length] }
                : {}),
            tailPose: bird(c) ? (c.motion === "shake" ? tailCycle[Math.floor(c.motionClock / SHAKE_STEP) % tailCycle.length] : "level") : c.heading || c.sleeping ? "level" : dog(c) ? tailCycle[Math.floor(c.idle / WAG_STEP) % tailCycle.length] : tailCycle[Math.floor(c.idle / SWISH_STEP) % tailCycle.length],
            // A cow wiggles her ears; a dog perks one, then the other.
            earPose: c.wiggle > 0 && !c.sleeping ? (dog(c) ? earPerkCycle : earCycle)[Math.floor(c.wiggle / WIGGLE_STEP) % (dog(c) ? earPerkCycle : earCycle).length] : "level",
            eatPose: duck(c) ? (!c.swimming && c.motion === "eat" ? eatCycle[Math.floor(c.motionClock / EAT_STEP) % eatCycle.length] : "none") : c.grazing && !c.heading ? eatCycle[Math.floor(c.idle / EAT_STEP) % eatCycle.length] : "none",
            ...(grass ? { grass } : {}),
            ...mood(c)
        });
    const picture = (c: Critter, grass?: AnimalGrass) => buildAnimal(configOf(c, grass));
    // The feet of an animal as it would be at (x, y): along the bottom of the visible pixels of what is drawn now.
    const feetAt = (c: Critter, x: number, y: number): Box => {
        const v = visible(picture(c));
        return { x: x + v.feetLeft, y: y + v.bottom - FEET, width: v.feetRight - v.feetLeft, height: FEET };
    };
    // Whether feet at `there` would be in another animal's way. An animal she is already overlapping does not count, so two that end up on top of one another (leaving the trough
    // together) can walk apart and are not stuck for good.
    const atTrough = (c: Critter) => c.drinking || c.goal?.then === "drink";
    const tooClose = (c: Critter, there: Box) => {
        const now = feetAt(c, c.x, c.y);
        return critters.some((o) => {
            if (o === c || o.inside) return false;
            // Two animals at the trough, each at its own place, are not in one another\'s way: they are close, one behind the other.
            if (atTrough(c) && atTrough(o)) return false;
            const feet = feetAt(o, o.x, o.y);
            return hits(there, feet) && !hits(now, feet);
        });
    };
    // Animals that share a pen start apart: one that began with its feet in another's would be stuck there, so it starts at the top or the bottom of the pen instead.
    critters.forEach((c, i) => {
        // Its own height, then heights down the pen from the top to the bottom, until it is clear of those before it.
        for (const y of [c.y, ...Array.from({ length: 7 }, (_, k) => bounds.y + (k / 6) * Math.max(0, bounds.height - c.height))]) {
            c.y = y;
            if (!critters.slice(0, i).some((o) => hits(feetAt(c, c.x, c.y), feetAt(o, o.x, o.y)))) break;
        }
    });
    return {
        critters,
        feetOf: (c) => feetAt(c, c.x, c.y),
        bodyOf(c) {
            const v = visible(picture(c));
            return { x: c.x + v.left, y: c.y + v.top, width: v.right - v.left, height: v.bottom - v.top };
        },
        attend(c, facing, seconds) {
            c.heading = undefined;
            c.facing = facing;
            c.timer = seconds;
            // Spoken to, she lifts her head and her ears prick up at once.
            c.headPose = "raised";
            c.grazing = false;
            c.motion = "none";
            c.wings = resting;
            // She wakes, or stops drinking, and looks up.
            c.sleeping = false;
            c.drinking = false;
            c.goal = undefined;
            if (mammal(c)) c.wiggle = Math.max(c.wiggle, 1e-3);
            // A hen that is spoken to flaps her wings at the hero, while she stands facing them.
            if (bird(c)) startFlap(c);
        },
        update(dt, blockers = []) {
            for (const c of critters) {
                if (c.inside) {
                    // In the hen house: out of sight until the time is up, and then she comes out at the top of the ramp and walks down it.
                    c.insideFor -= dt;
                    if (c.insideFor <= 0 && pen.coop) {
                        c.inside = false;
                        c.facing = "down";
                        ({ x: c.x, y: c.y } = pictureAt(c, pen.coop.door.x, pen.coop.door.y));
                        c.goal = { ...pictureAt(c, pen.coop.foot.x, pen.coop.foot.y), then: "leave" };
                    }
                    continue;
                }
                if (duck(c)) c.swimming = afloat(c);
                if (c.motion !== "none") c.motionClock += dt;
                if (c.motion === "flap") {
                    // Her wings go on a pose at a time: open, flap, and when she has flapped long enough, finish the flap and fold.
                    c.wingClock += dt;
                    while (c.wingClock >= FLAP_STEP) {
                        c.wingClock -= FLAP_STEP;
                        c.wings = advance(c.wings);
                    }
                    if (c.wings.phase === "flapping" && c.motionClock >= c.flapFor) c.wings = pressed(c.wings);
                    if (c.wings.phase === "rest") {
                        c.motion = "none";
                        c.timer = 0.3 + random() * 0.5;
                    }
                }
                if (mammal(c)) {
                    // Every few seconds, for a moment, she flicks her ears up and down.
                    if (c.wiggle > 0) c.wiggle = c.wiggle + dt >= WIGGLE_TIME ? 0 : c.wiggle + dt;
                    else {
                        c.wiggleIn -= dt;
                        if (c.wiggleIn <= 0) {
                            c.wiggle = dt;
                            c.wiggleIn = WIGGLE_REST.min + random() * WIGGLE_REST.spread;
                        }
                    }
                }
                if (mammal(c) || c.goal) {
                    // Her eyes shut for a moment every few seconds.
                    if (c.blink > 0) c.blink = c.blink + dt >= BLINK_TIME ? 0 : c.blink + dt;
                    else {
                        c.blinkIn -= dt;
                        if (c.blinkIn <= 0) {
                            c.blink = dt;
                            c.blinkIn = BLINK_GAP.min + random() * BLINK_GAP.spread;
                        }
                    }
                    if (c.sleeping) {
                        // Asleep she does not move. She wakes when the nap is over, or when someone comes close.
                        c.sleepClock += dt;
                        c.sleepFor -= dt;
                        const body = visible(picture(c));
                        const near = (b: Box) => b.x < c.x + body.right + WAKE_DISTANCE && b.x + b.width > c.x + body.left - WAKE_DISTANCE && b.y < c.y + body.bottom + WAKE_DISTANCE && b.y + b.height > c.y + body.top - WAKE_DISTANCE;
                        if (c.sleepFor <= 0 || blockers.some(near)) {
                            c.sleeping = false;
                            c.timer = 0.6 + random();
                        }
                        c.idle += dt;
                        continue;
                    }
                    if (c.drinking) {
                        // Drinking, her head down at the water, until she has had enough, and then she walks back into her pen.
                        c.drinkClock += dt;
                        c.drinkFor -= dt;
                        c.idle += dt;
                        if (c.drinkFor <= 0) {
                            c.drinking = false;
                            c.goal = { x: Math.min(c.x, bounds.x + bounds.width - c.width), y: Math.min(Math.max(c.y, bounds.y), bounds.y + bounds.height - c.height), then: "rest" };
                        }
                        continue;
                    }
                    if (c.goal) {
                        // Walking to the water (or back from it): along one way and then the other, in step with her walk, stopping for anything in her way.
                        // Coming back from the water, she is done as soon as she is inside her pen again.
                        if (c.goal.then === "rest" && c.x >= bounds.x && c.x <= bounds.x + bounds.width - c.width && c.y >= bounds.y && c.y <= bounds.y + bounds.height - c.height) {
                            c.goal = undefined;
                            c.heading = undefined;
                            c.waited = 0;
                            c.timer = 0.5 + random();
                            continue;
                        }
                        const dx = c.goal.x - c.x;
                        const dy = c.goal.y - c.y;
                        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
                            [c.x, c.y] = [c.goal.x, c.goal.y];
                            c.heading = undefined;
                            if (c.goal.then === "drink") {
                                c.drinking = true;
                                c.drinkClock = 0;
                                c.drinkFor = DRINK_FOR.min + random() * DRINK_FOR.spread;
                                c.facing = pen.drink!.spots[c.spot].facing === "right" ? "right" : "down";
                            } else if (c.goal.then === "enter" && pen.coop) {
                                // At the foot of the ramp: she goes up it to the hole.
                                c.goal = { ...pictureAt(c, pen.coop.door.x, pen.coop.door.y), then: "hide" };
                                continue;
                            } else if (c.goal.then === "hide") {
                                c.inside = true;
                                c.insideFor = INSIDE_FOR.min + random() * INSIDE_FOR.spread;
                                c.waited = 0;
                                c.goal = undefined;
                                continue;
                            } else if (c.goal.then === "leave") {
                                c.goal = restGoal(c);
                                continue;
                            } else c.timer = 0.5 + random();
                            c.goal = undefined;
                            continue;
                        }
                        // She goes to the water up or down first and then across, so she is never walking across the front of the trough; coming back she goes across first.
                        const across = Math.abs(dx) >= 0.5 && !(c.goal.then !== "rest" && Math.abs(dy) >= 0.5);
                        const toward: Direction = across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
                        const speed = walk(c).speed;
                        const [sx, sy] = step[toward];
                        const along = Math.min(speed * dt, Math.abs(toward === "left" || toward === "right" ? dx : dy));
                        const x = c.x + sx * along;
                        const y = c.y + sy * along;
                        const there = feetAt(c, x, y);
                        if (tooClose(c, there) || blockers.some((b) => hits(there, b))) {
                            c.heading = undefined;
                            c.idle += dt;
                            // Held up for too long (the way is taken by a neighbour dozing there), she gives up and wanders instead.
                            c.waited += dt;
                            if (c.waited > WAIT_FOR) {
                                c.waited = 0;
                                // She gives up on the water, or on the spot she was walking back to, and picks another spot in her pen: near the trough she is outside it, and has to get in.
                                c.goal = restGoal(c);
                            }
                            continue;
                        }
                        c.waited = 0;
                        c.heading = toward;
                        c.facing = toward;
                        c.idle = 0;
                        [c.x, c.y] = [x, y];
                        c.travelled += along;
                        continue;
                    }
                }
                c.timer -= dt;
                if (c.timer <= 0) decide(c);
                // Standing, the idle clock runs and swishes a cow's tail; walking, the steps do and the clock starts again.
                if (!c.heading) {
                    c.idle += dt;
                    continue;
                }
                c.idle = 0;
                const [dx, dy] = step[c.heading];
                const speed = walk(c).speed * (c.swimming ? SWIM_PACE : 1);
                const x = c.x + dx * speed * dt;
                const y = c.y + dy * speed * dt;
                const inside = x >= bounds.x && x <= bounds.x + bounds.width - c.width && y >= bounds.y && y <= bounds.y + bounds.height - c.height;
                const there = feetAt(c, x, y);
                const crowded = tooClose(c, there) || blockers.some((b) => hits(there, b));
                if (!inside || crowded) {
                    // Stopped by the fence or a neighbour: stand a moment, then choose again.
                    c.heading = undefined;
                    c.timer = 0.2 + random() * 0.4;
                    continue;
                }
                c.x = x;
                c.y = y;
                c.travelled += speed * dt;
            }
        },
        frame: picture,
        parts: (c, grass) => buildAnimalParts(configOf(c, grass)),
        bodyLine(c) {
            // Going to the trough, drinking at it, or coming away from it, an animal that is over it is behind it: sorted on the line her feet are on at her place.
            // Going up the ramp to the hole, or coming down it, a hen is in front of the hen house though her feet are higher than its bottom edge.
            if (pen.coop && (c.goal?.then === "hide" || c.goal?.then === "leave")) return pen.coop.foot.y;
            const drink = pen.drink;
            if (!drink || !(c.drinking || c.goal)) return undefined;
            const over = c.x + visible(picture(c)).right > drink.left;
            return c.drinking || (over && (c.goal?.then === "drink" || c.goal?.then === "rest")) ? drink.spots[c.spot].y - 0.5 : undefined;
        },
        // Her head is drawn after the trough, so it dips over it, and of two drinkers the one nearer to us last.
        headLine: (c) => (c.drinking && pen.drink ? pen.drink.over + 0.5 + pen.drink.spots[c.spot].y / 1000 : undefined)
    };
}
