import type { LegPose } from "../../avatar/legPoses";
import { mirrorMask, type PixelMask } from "../../core/maskUtils";
import type { Ramp } from "../../core/sprite";
import { animalInk } from "../palette";
import type { AnimalPart, AnimalTraits, AnimalView, Simple, Species } from "./types";

/** A species with no head pose, as a species: all of it is one group. */
export const simple = (species: Simple): Species => ({ ...species, groups: (view, pose, traits) => [{ name: "body", parts: species.parts(view, pose, traits) }] });

export const dot: PixelMask = ["1"];
/** An eye two pixels high, like an avatar's. */
export const eye: PixelMask = ["1", "1"];
export const flat = (mask: PixelMask, x: number, y: number, ramp: Ramp, tone: keyof Ramp): AnimalPart => ({ mask, x, y, ramp, tone });
export const shaded = (mask: PixelMask, x: number, y: number, ramp: Ramp): AnimalPart => ({ mask, x, y, ramp });
export const own = (colour: string): Ramp => ({ outline: colour, base: colour, shadow: colour, highlight: colour });
export const BEAK = own(animalInk.beak);
export const LEGS = own(animalInk.legs);
export const EYE = own(animalInk.eye);
export const NOSE = own(animalInk.nose);
export const HORN = own(animalInk.horn);

/** Where one copy of a leg goes: its left edge, and whether it is the leg mirrored (a front view's right leg is its left, flipped). */
export interface LegSpot {
    readonly x: number;
    readonly mirror?: boolean;
}

/** Which legs a step lifts, as indexes into the spots: the left side's pose lifts `left`, the right side's lifts `right`. */
export interface Lifts {
    readonly left: readonly number[];
    readonly right: readonly number[];
}

/** Pixels a lifted foot is raised. */
const LIFT = 1;

/**
 * Each leg is drawn once, and set down at every spot: legs are separate parts, so a pose can move any of them on its own. A step lifts the
 * legs `lifts` names a row (and, with a `reach`, swings the legs: see below). `contactLeft` is the animal's left foot forward, which is the viewer's left from the front and from the side, and its
 * right from behind, as for an avatar.
 */
export function standOn(leg: PixelMask, spots: readonly LegSpot[], y: number, ramp: Ramp, tone: keyof Ramp, view: AnimalView, pose: LegPose, lifts: Lifts, reach = 0): AnimalPart[] {
    const left = (pose === "contactLeft") === (view !== "back");
    const raised = pose === "neutral" ? [] : left ? lifts.left : lifts.right;
    // With a `reach`, the legs swing: a lifted leg goes `reach` forward (to the right, which is where an animal faces before it is flipped) and the legs on the
    // ground go `reach` back, as they move back under the body while it goes forward. The next pose swings them the other way.
    const swing = (i: number) => (pose === "neutral" ? 0 : raised.includes(i) ? reach : -reach);
    return spots.map((spot, i): AnimalPart => {
        const motion = { x: swing(i), y: raised.includes(i) ? -LIFT : 0 };
        return { ...flat(spot.mirror ? mirrorMask(leg) : leg, spot.x + motion.x, y + motion.y, ramp, tone), ...(motion.x || motion.y ? { motion } : {}), ...(spot.mirror ? { mirrored: true as const } : {}) };
    });
}

const swished = new WeakMap<PixelMask, Map<string, PixelMask>>();

/**
 * Bends a hanging thing, such as a tail, sideways: the top row stays where it is and each row below it is moved a share of `lean` columns,
 * so the tip goes furthest. The result has `reach` empty columns added on each side to hold the swing, so the caller draws it `reach` columns
 * further left than the straight mask (`x - reach`) to keep the root where it was. A lean of 0 is the same mask, padded.
 */
export function swish(mask: PixelMask, lean: number, reach: number): PixelMask {
    const key = `${lean}:${reach}`;
    let byKey = swished.get(mask);
    if (!byKey) swished.set(mask, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;
    const bent = mask.map((row, r) => {
        const shift = mask.length > 1 ? Math.round((lean * r) / (mask.length - 1)) : 0;
        return "0".repeat(reach + shift) + row + "0".repeat(reach - shift);
    });
    byKey.set(key, bent);
    return bent;
}
