import type { Layer } from "../core/compose";
import type { PixelMask } from "../core/maskUtils";
import { SLOT, type Sprite } from "../core/sprite";
import { tongueInsideMask } from "./masks/face/tongueInside.mask";
import { eyesFrontClosedMask } from "./masks/face/eyesFrontClosed.mask";
import { eyesSideClosedMask } from "./masks/face/eyesSideClosed.mask";
import { bubbleLargeMask } from "./masks/face/bubbleLarge.mask";
import { bubbleSmallMask } from "./masks/face/bubbleSmall.mask";
import { mouthFrontMask } from "./masks/face/mouthFront.mask";
import { mouthSideMask } from "./masks/face/mouthSide.mask";
import { tongueFrontMask } from "./masks/face/tongueFront.mask";
import { tongueSideMask } from "./masks/face/tongueSide.mask";
import type { HeadOrientation } from "./orientation";

/** An avatar's eyes: open, or closed in a line, for a blink or a sleep. */
export const eyePoses = { open: 1, closed: 1 } as const;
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
/** Where the head is held: level, or lowered a little and forward, as in a doze or bending down to drink. */
export const headPoses = { level: 1, lowered: 1 } as const;
export type HeadPose = keyof typeof headPoses;

/** The fixed colours of the parts of the face that are not skin or eyes. */
export const faceInk = { mouth: "#5A2B30", tongue: "#E2607A", bubble: "#CFE9F7" } as const;

/** How far a lowered head moves, in the avatar's pixels: down, and forward in profile. */
export const loweredBy = (orientation: HeadOrientation) => ({ x: orientation === "right" ? 1 : orientation === "left" ? -1 : 0, y: 2 });

export interface FacePoses {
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
 * there is no face).
 */
export function closedEyes(orientation: HeadOrientation, colour: string): Layer[] {
    if (orientation === "front") return [part(eyesFrontClosedMask, colour, EYES_FRONT_X, EYES_Y)];
    if (orientation === "back") return [];
    return [part(eyesSideClosedMask, colour, orientation === "right" ? EYE_SIDE_X : across(EYE_SIDE_X, 2), EYES_Y + 1)];
}

/** The open mouth, the tongue out of it and the snot bubble, as layers over the face, for the poses given. Nothing is drawn from behind. */
export function faceLayers(poses: Pick<FacePoses, "mouthPose" | "tonguePose" | "snot" | "snotNostril">, orientation: HeadOrientation): Layer[] {
    if (orientation === "back") return [];
    const out: Layer[] = [];
    const front = orientation === "front";
    const right = orientation === "right";
    // The mouth is open when asked, and a tongue only comes out of an open mouth.
    const open = poses.mouthPose === "open" || poses.tonguePose === "out";
    if (open) {
        out.push(front ? part(mouthFrontMask, faceInk.mouth, MIDDLE - 1, 4) : part(mouthSideMask, faceInk.mouth, right ? MOUTH_SIDE_X : across(MOUTH_SIDE_X, 2), 3));
        // The tongue is in the mouth, red, a pixel at the bottom of it; with it out, it goes on from there.
        out.push(front ? part(tongueInsideMask, faceInk.tongue, MIDDLE, 5) : part(tongueInsideMask, faceInk.tongue, right ? TONGUE_INSIDE_SIDE_X : across(TONGUE_INSIDE_SIDE_X, 1), 4));
    }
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
