import type { Layer } from "../core/compose";
import { mirrorMask, type PixelMask } from "../core/maskUtils";
import { SLOT, type Sprite } from "../core/sprite";
import { tongueInsideMask } from "./masks/face/tongueInside.mask";
import { eyesFrontClosedMask } from "./masks/face/eyesFrontClosed.mask";
import { eyesSideClosedMask } from "./masks/face/eyesSideClosed.mask";
import { eyesFrontClosedFrownMask } from "./masks/face/eyesFrontClosedFrown.mask";
import { eyesSideClosedFrownMask } from "./masks/face/eyesSideClosedFrown.mask";
import { bubbleLargeMask } from "./masks/face/bubbleLarge.mask";
import { bubbleSmallMask } from "./masks/face/bubbleSmall.mask";
import { mouthFrontMask } from "./masks/face/mouthFront.mask";
import { mouthSideMask } from "./masks/face/mouthSide.mask";
import { tongueFrontMask } from "./masks/face/tongueFront.mask";
import { tongueSideMask } from "./masks/face/tongueSide.mask";
import { eyesFrontHappyMask } from "./masks/face/eyesFrontHappy.mask";
import { eyesFrontClosedLeftMask } from "./masks/face/eyesFrontClosedLeft.mask";
import { eyesSideHappyMask } from "./masks/face/eyesSideHappy.mask";
import { mouthFrontSmileMask } from "./masks/face/mouthFrontSmile.mask";
import { mouthFrontGrinMask } from "./masks/face/mouthFrontGrin.mask";
import { mouthFrontFrownMask } from "./masks/face/mouthFrontFrown.mask";
import { mouthFrontSurprisedMask } from "./masks/face/mouthFrontSurprised.mask";
import { mouthSideSmileMask } from "./masks/face/mouthSideSmile.mask";
import { mouthSideFrownMask } from "./masks/face/mouthSideFrown.mask";
import { mouthSideSurprisedMask } from "./masks/face/mouthSideSurprised.mask";
import { blushFrontMask } from "./masks/face/blushFront.mask";
import { blushSideMask } from "./masks/face/blushSide.mask";
import type { HeadOrientation } from "./orientation";

/**
 * An avatar's eyes: open, closed in a line (a blink or a sleep), `happy` (two small arcs, as in a smile or a laugh) or in a `wink` (the left eye seen
 * from the front closed, the other open; in profile the one eye you see is closed).
 */
export const eyePoses = { open: 1, closed: 1, happy: 1, wink: 1 } as const;
export type EyePose = keyof typeof eyePoses;
/** Its mouth: closed (which draws none, as an avatar has no mouth you see) or open, to eat or to drink. */
export const mouthPoses = { closed: 1, open: 1 } as const;
export type MouthPose = keyof typeof mouthPoses;
/** Its tongue: in, or out of the open mouth. */
export const tonguePoses = { in: 1, out: 1 } as const;
export type TonguePose = keyof typeof tonguePoses;
/** A snot bubble at the nose: none, small, or large and about to pop. */
export const snotBubbles = { none: 1, small: 1, large: 1 } as const;
export type SnotBubble = keyof typeof snotBubbles;
/** Which nostril a bubble is at, seen from the front: the left or the right one. In profile there is one nose, at the tip of the face, so it makes no difference. */
export const nostrils = { left: 1, right: 1 } as const;
export type Nostril = keyof typeof nostrils;
/** Where the head is held: level, lowered a little and forward (as in a doze or bending down to drink), or bowed right down so the face is to the ground and the back of the head shows. */
export const headPoses = { level: 1, lowered: 1, bowed: 1 } as const;
export type HeadPose = keyof typeof headPoses;

/**
 * What the mouth does when it is closed: nothing (`neutral`, which draws none), a `smile`, a `grin` (open, showing the dark of the mouth), a `frown`
 * or `surprised` (a small round mouth). An open mouth (`mouthPose`) and a tongue take over from it, as they are for eating and drinking.
 */
export const expressions = { neutral: 1, smile: 1, grin: 1, frown: 1, surprised: 1 } as const;
export type Expression = keyof typeof expressions;
/** Cheeks: none, or flushed, in a pink that follows the skin. */
export const blushes = { none: 1, flushed: 1 } as const;
export type Blush = keyof typeof blushes;

/** The fixed colours of the parts of the face that are not skin or eyes. */
export const faceInk = { mouth: "#5A2B30", tongue: "#E2607A", bubble: "#CFE9F7" } as const;

/** How far a lowered head moves, in the avatar's pixels: down, and forward in profile. */
export const loweredBy = (orientation: HeadOrientation) => ({ x: orientation === "right" ? 1 : orientation === "left" ? -1 : 0, y: 2 });

/** How far a bowed head moves: further down than a lowered one, and forward in profile. */
export const bowedBy = (orientation: HeadOrientation) => ({ x: orientation === "right" ? 1 : orientation === "left" ? -1 : 0, y: 4 });

export interface FacePoses {
    readonly expression: Expression;
    readonly blush: Blush;
    readonly eyePose: EyePose;
    readonly mouthPose: MouthPose;
    readonly tonguePose: TonguePose;
    readonly snot: SnotBubble;
    readonly snotNostril: Nostril;
}

const sprites = new WeakMap<PixelMask, Sprite>();
const spriteOf = (mask: PixelMask): Sprite => {
    let sprite = sprites.get(mask);
    if (!sprite) {
        const width = mask[0].length;
        const px = new Uint8Array(width * mask.length);
        mask.forEach((row, y) => [...row].forEach((ch, x) => ch === "1" && (px[y * width + x] = SLOT.base)));
        sprite = { width, height: mask.length, originX: 0, originY: 0, px };
        sprites.set(mask, sprite);
    }
    return sprite;
};
const part = (mask: PixelMask, colour: string, x: number, y: number): Layer => ({ sprite: spriteOf(mask), slots: ["", colour, colour, colour, colour], x, y });

/** The centre column of the head, which the front-view parts are set about. */
const MIDDLE = 6;
/** The eyes' row in the head, the same in every view: closed, they are a line on the row below it in profile. */
export const EYES_Y = 1;
/** The left column of the open and closed eyes seen from the front. */
export const EYES_FRONT_X = 3;
/** The left column of the eye in a right-facing profile, open or closed: the eye sits near the face side of the head. */
export const EYE_SIDE_X = 8;
/** The left column of the open eye in a left-facing profile (the open and closed masks differ in width, so this is not `across(EYE_SIDE_X, 2)`). */
export const EYE_SIDE_LEFT_X = 4;
/** The left column of the mouth in a right-facing profile. */
const MOUTH_SIDE_X = 8;
/** The column of the tongue inside the mouth in a right-facing profile. */
const TONGUE_INSIDE_SIDE_X = 9;
/** The left column of the tongue out of the mouth in a right-facing profile. */
const TONGUE_OUT_SIDE_X = 10;
/** The column of the tip of the nose in a right-facing profile, where a snot bubble sits. */
const NOSE_TIP_X = 10;
/** Face parts are mirrored across the middle for an avatar facing left: a part at columns a..b goes to 2 * MIDDLE - b..a. */
const across = (x: number, width: number) => 2 * MIDDLE - x - width + 1;

/**
 * The closed eyes, in `colour` (the outline of the skin, not the colour of the eyes). They replace the open ones, so the caller leaves those out. Each
 * is a line on the place of its open eye, reaching outward, so the two are as far apart as the open eyes were. Front and in profile only (from behind
 * there is no face). A `frowning` pair has a pixel above, one in from the inner end of each eye (the end nearest the nose), so the lids slant down toward it; the frown then has no mouth.
 */
export function closedEyes(orientation: HeadOrientation, colour: string, frowning = false): Layer[] {
    if (orientation === "front") return [part(frowning ? eyesFrontClosedFrownMask : eyesFrontClosedMask, colour, EYES_FRONT_X, EYES_Y)];
    if (orientation === "back") return [];
    // In profile the frowning eye has a pixel above it, at the end nearest the nose, so it is a row taller and starts a row higher.
    if (frowning) return [part(orientation === "right" ? eyesSideClosedFrownMask : mirrorMask(eyesSideClosedFrownMask), colour, orientation === "right" ? EYE_SIDE_X : across(EYE_SIDE_X, 3), EYES_Y)];
    return [part(eyesSideClosedMask, colour, orientation === "right" ? EYE_SIDE_X : across(EYE_SIDE_X, 2), EYES_Y + 1)];
}

/** Happy eyes: two small arcs, in the skin's outline colour, in the place of the open eyes. Front and in profile only. */
export function happyEyes(orientation: HeadOrientation, colour: string): Layer[] {
    if (orientation === "front") return [part(eyesFrontHappyMask, colour, EYES_FRONT_X, EYES_Y)];
    if (orientation === "back") return [];
    return [part(eyesSideHappyMask, colour, orientation === "right" ? EYE_SIDE_X - 1 : across(EYE_SIDE_X - 1, 3), EYES_Y)];
}

/** The pink of flushed cheeks on a skin colour (`#rrggbb`): the skin, a good part of the way to a warm red, so it reads on light and dark skin alike. */
export function blushColour(skin: string): string {
    const mix = (from: number, to: number) => Math.round(from + (to - from) * 0.45).toString(16).padStart(2, "0");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(skin.slice(i, i + 2), 16));
    return `#${mix(r, 0xd8)}${mix(g, 0x50)}${mix(b, 0x5a)}`;
}

/** The closed left eye of a wink seen from the front: a line, in `colour`. The right eye is drawn open by the caller. */
export const winkLid = (colour: string): Layer[] => [part(eyesFrontClosedLeftMask, colour, EYES_FRONT_X, EYES_Y)];

/** Flushed cheeks, in `colour`, on the face. */
export function blushLayers(orientation: HeadOrientation, colour: string): Layer[] {
    if (orientation === "back") return [];
    return [orientation === "front" ? part(blushFrontMask, colour, EYES_FRONT_X, 3) : part(blushSideMask, colour, orientation === "right" ? 6 : across(6, 2), 3)];
}

/** What a closed mouth shows for an expression (nothing for neutral). */
function expressionLayers(expression: Expression, orientation: HeadOrientation): Layer[] {
    if (expression === "neutral" || orientation === "back") return [];
    const front = orientation === "front";
    const right = orientation === "right";
    const frontMasks = { smile: mouthFrontSmileMask, grin: mouthFrontGrinMask, frown: mouthFrontFrownMask, surprised: mouthFrontSurprisedMask } as const;
    const sideMasks = { smile: mouthSideSmileMask, grin: mouthSideMask, frown: mouthSideFrownMask, surprised: mouthSideSurprisedMask } as const;
    if (front) return [part(frontMasks[expression], faceInk.mouth, expression === "surprised" ? MIDDLE : expression === "smile" || expression === "frown" ? MIDDLE - 1 : MIDDLE - 2, expression === "frown" ? 3 : 4)];
    const mask = sideMasks[expression];
    const x = expression === "surprised" ? MOUTH_SIDE_X + 1 : MOUTH_SIDE_X;
    return [part(mask, faceInk.mouth, right ? x : across(x, mask[0].length), 3)];
}

/** The open mouth, the tongue out of it and the snot bubble, as layers over the face, for the poses given. Nothing is drawn from behind. */
export function faceLayers(poses: Pick<FacePoses, "mouthPose" | "tonguePose" | "snot" | "snotNostril"> & Partial<Pick<FacePoses, "expression" | "blush" | "eyePose">>, orientation: HeadOrientation, blushColour = "#e08a8a"): Layer[] {
    if (orientation === "back") return [];
    const out: Layer[] = poses.blush === "flushed" ? blushLayers(orientation, blushColour) : [];
    const front = orientation === "front";
    const right = orientation === "right";
    // The mouth is open when asked, and a tongue only comes out of an open mouth.
    const open = poses.mouthPose === "open" || poses.tonguePose === "out";
    if (open) {
        out.push(front ? part(mouthFrontMask, faceInk.mouth, MIDDLE - 1, 4) : part(mouthSideMask, faceInk.mouth, right ? MOUTH_SIDE_X : across(MOUTH_SIDE_X, 2), 3));
        // The tongue is in the mouth, red, a pixel at the bottom of it; with it out, it goes on from there.
        out.push(front ? part(tongueInsideMask, faceInk.tongue, MIDDLE, 5) : part(tongueInsideMask, faceInk.tongue, right ? TONGUE_INSIDE_SIDE_X : across(TONGUE_INSIDE_SIDE_X, 1), 4));
    }
    // A frown with the eyes closed is shown by the eyes alone, with no mouth.
    else if (poses.expression && !(poses.expression === "frown" && poses.eyePose === "closed")) out.push(...expressionLayers(poses.expression, orientation));
    if (poses.tonguePose === "out") out.push(front ? part(tongueFrontMask, faceInk.tongue, MIDDLE, 5) : part(tongueSideMask, faceInk.tongue, right ? TONGUE_OUT_SIDE_X : across(TONGUE_OUT_SIDE_X, 1), 4));
    if (poses.snot !== "none") {
        const small = poses.snot === "small";
        const mask = small ? bubbleSmallMask : bubbleLargeMask;
        const width = mask[0].length;
        if (front) {
            // At one nostril or the other, either side of the middle.
            const nostril = poses.snotNostril === "left" ? MIDDLE - 1 : MIDDLE + 1;
            out.push(part(mask, faceInk.bubble, nostril - Math.floor(width / 2), 3));
        } else {
            // At the tip of the nose, in front of the face.
            const x = NOSE_TIP_X;
            out.push(part(mask, faceInk.bubble, right ? x : across(x, width), small ? 2 : 1));
        }
    }
    return out;
}
