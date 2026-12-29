import type { LegPose } from "../../avatar/legPoses";
import { mirrorMask, type PixelMask } from "../../core/maskUtils";
import type { Ramp } from "../../core/sprite";
import { rampFromHex, type HexColor } from "../../core/customColor";
import { animalInk, chickenPlumage } from "../palette";
import { animalBubbleSmallMask } from "../masks/animal/bubbleSmall.mask";
import { animalClosedEyeMask } from "../masks/animal/closedEye.mask";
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
export const CAPYBARA_NOSE = own(animalInk.capybaraNose);
export const BLUSH = own(animalInk.blush);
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
 * so the tip goes furthest. With `from: "bottom"` it is the bottom row that stays and the top one that goes furthest, for something that stands up, such as a pointed ear. The result has `reach` empty columns added on each side to hold the swing, so the caller draws it `reach` columns
 * further left than the straight mask (`x - reach`) to keep the root where it was. A lean of 0 is the same mask, padded.
 */
export function swish(mask: PixelMask, lean: number, reach: number, from: "top" | "bottom" = "top"): PixelMask {
    const key = `${lean}:${reach}:${from}`;
    let byKey = swished.get(mask);
    if (!byKey) swished.set(mask, (byKey = new Map()));
    const hit = byKey.get(key);
    if (hit) return hit;
    // How far a row is moved is rounded the same way to either side (a half goes away from nothing), so a lean to the left is the mirror of one to the right.
    const bent = mask.map((row, r) => {
        const along = from === "top" ? r : mask.length - 1 - r;
        const shift = mask.length > 1 ? Math.sign(lean) * Math.round((Math.abs(lean) * along) / (mask.length - 1)) : 0;
        return "0".repeat(reach + shift) + row + "0".repeat(reach - shift);
    });
    byKey.set(key, bent);
    return bent;
}

/**
 * A bird's eyes and what comes from its beak (a chicken's and a duck's). Open, an eye is a dot; asleep (`eyePose: "closed"`) it is a short line a row lower, on the row of her beak, and she has a snot bubble at her beak, as a cow has at her nostril: from the side it
 * is in front of her beak; from the front it hangs from the left or the right of the two pixels of her beak (`snotNostril`). It is small (a single blue dot) and then large (the smallest ring), in the colour of a cow's bubble, for a chicken's
 * is a small thing.
 */
export function eyesOf(t: AnimalTraits, view: AnimalView, at: { open: readonly (readonly [number, number])[]; closed: readonly (readonly [number, number])[]; beak: readonly [number, number] }): AnimalPart[] {
    const parts: AnimalPart[] = t.eyePose === "closed" ? at.closed.map(([x, y]) => flat(animalClosedEyeMask, x, y, EYE, "base")) : at.open.map(([x, y]) => flat(dot, x, y, EYE, "base"));
    if (t.snot === "none") return parts;
    const [beakX, beakY] = at.beak;
    const ring = own(animalInk.bubble);
    if (view === "side") {
        parts.push(t.snot === "small" ? flat(dot, beakX + 1, beakY, ring, "base") : flat(animalBubbleSmallMask, beakX + 1, beakY - 1, ring, "base"));
    } else {
        const nx = beakX + (t.snotNostril === "left" ? 0 : 1);
        parts.push(t.snot === "small" ? flat(dot, nx, beakY + 1, ring, "base") : flat(animalBubbleSmallMask, nx - 1, beakY + 1, ring, "base"));
    }
    return parts;
}

const bent = new WeakMap<PixelMask, Map<number, { mask: PixelMask; left: number }>>();

/**
 * A tail that stands up from its root, bent sideways: the bottom row, where it joins her, stays, and each row above it is moved a share of `lean` columns, the top row the most. The
 * result has its empty columns trimmed off, and `left` is how far its left edge is from the mask\'s, so it is drawn at `x + left`.
 */
export function bend(mask: PixelMask, lean: number): { mask: PixelMask; left: number } {
    let byLean = bent.get(mask);
    if (!byLean) bent.set(mask, (byLean = new Map()));
    const hit = byLean.get(lean);
    if (hit) return hit;
    const height = mask.length;
    const pad = Math.abs(lean);
    const width = mask[0].length + 2 * pad;
    const rows = mask.map((row, i) => {
        // The bottom row is the root and does not move; the top row moves all of `lean`.
        const shift = height > 1 ? Math.round((lean * (height - 1 - i)) / (height - 1)) : 0;
        return "0".repeat(pad + shift) + row + "0".repeat(width - row.length - pad - shift);
    });
    const used = [...Array(width).keys()].filter((x) => rows.some((r) => r[x] === "1"));
    const [first, last] = [used[0], used[used.length - 1]];
    const made = { mask: rows.map((r) => r.slice(first, last + 1)), left: first - pad };
    byLean.set(lean, made);
    return made;
}


/** The ramp a bird's tail is drawn in: a custom hex colour, or one of the colours of feathers, or the colour of the rest of her. */
export const tailRamp = (t: AnimalTraits, coat: Ramp) =>
    t.tailColor ? rampFromHex(t.tailColor as HexColor) : t.tailPlumage !== "coat" ? chickenPlumage[t.tailPlumage] : coat;
/** A flat colour of a bird's, for one of her fixed colours or a custom hex colour. */
export const flatColour = (hex: string, fixed: string | undefined) => (hex ? own(rampFromHex(hex as HexColor).base) : fixed ? own(fixed) : undefined);
export const chestRamp = (t: AnimalTraits) => (t.chestColor ? rampFromHex(t.chestColor as HexColor) : t.chestPlumage !== "coat" ? chickenPlumage[t.chestPlumage] : undefined);
/** The ramp a part of her (her wings, her head) is drawn in: a custom hex colour, or one of the colours of feathers, or the colour of the rest of her. */
export const partRamp = (color: string, plumage: "coat" | keyof typeof chickenPlumage, coat: Ramp) => (color ? rampFromHex(color as HexColor) : plumage !== "coat" ? chickenPlumage[plumage] : coat);

/**
 * Turns parts about a point, as a head is turned down to the ground: each part's mask is turned `degrees` clockwise (to the right and down, from a view of an animal facing right) about `(cx, cy)`, a corner of a
 * pixel in the same coordinates as the parts, and drawn again from the nearest pixel of the original. A part of one pixel stays one pixel, where its middle goes. Parts together stay together, so a bill keeps its place on the head.
 */
export function tilt(parts: readonly AnimalPart[], cx: number, cy: number, degrees: number): AnimalPart[] {
    const a = (degrees * Math.PI) / 180;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    return parts.map((part) => {
        const w = part.mask[0].length;
        const h = part.mask.length;
        const toward = (x: number, y: number) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos] as const;
        const corners = [[part.x, part.y], [part.x + w, part.y], [part.x, part.y + h], [part.x + w, part.y + h]].map(([x, y]) => toward(x, y));
        const [left, top] = [Math.floor(Math.min(...corners.map((c) => c[0]))), Math.floor(Math.min(...corners.map((c) => c[1])))];
        const [right, bottom] = [Math.ceil(Math.max(...corners.map((c) => c[0]))), Math.ceil(Math.max(...corners.map((c) => c[1])))];
        const cells = Array.from({ length: bottom - top }, () => Array<boolean>(right - left).fill(false));
        if (w === 1 && h === 1) {
            const [mx, my] = toward(part.x + 0.5, part.y + 0.5);
            cells[Math.floor(my) - top][Math.floor(mx) - left] = true;
        } else {
            for (let y = top; y < bottom; y += 1) {
                for (let x = left; x < right; x += 1) {
                    // The middle of this pixel, turned back to where it was.
                    const dx = x + 0.5 - cx;
                    const dy = y + 0.5 - cy;
                    const sx = Math.floor(cx + dx * cos + dy * sin - part.x);
                    const sy = Math.floor(cy - dx * sin + dy * cos - part.y);
                    if (part.mask[sy]?.[sx] === "1") cells[y - top][x - left] = true;
                }
            }
        }
        const rows = cells.map((r) => r.map((on) => (on ? "1" : "0")).join(""));
        const used = rows.map((r, i) => (r.includes("1") ? i : -1)).filter((i) => i >= 0);
        if (used.length === 0) return { ...part, mask: ["0"], x: left, y: top };
        const [r0, r1] = [used[0], used[used.length - 1]];
        const cols = rows.flatMap((r) => [r.indexOf("1"), r.lastIndexOf("1")]).filter((i) => i >= 0);
        const [c0, c1] = [Math.min(...cols), Math.max(...cols)];
        return { ...part, mask: rows.slice(r0, r1 + 1).map((r) => r.slice(c0, c1 + 1)), x: left + c0, y: top + r0 };
    });
}
