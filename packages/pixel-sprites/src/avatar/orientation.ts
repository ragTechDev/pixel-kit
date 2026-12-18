import { mirrorMask, type PixelMask } from "../core/maskUtils";

export const headOrientations = { front: 1, left: 1, right: 1, back: 1 } as const;
export type HeadOrientation = keyof typeof headOrientations;

/** Turning the head alone, to the `left` or `right` of the picture, while the body stays as `headOrientation` has it (`none` turns nothing). */
export const headTurns = { none: 1, left: 1, right: 1 } as const;
export type HeadTurn = keyof typeof headTurns;

/** A part drawn once from the front and once from the side, facing right. The back view reuses the front unless it has its own. */
export interface ViewMasks {
    readonly front: PixelMask;
    readonly side: PixelMask;
    readonly back?: PixelMask;
    /** Facing left, for a part that is not the same on both sides. Left out, it is the side mask flipped. */
    readonly left?: PixelMask;
}

/** Picks the mask for an orientation. Facing left is the side mask flipped, unless the part has a mask of its own for it. */
export function maskForView(masks: ViewMasks, orientation: HeadOrientation): PixelMask {
    switch (orientation) {
        case "left":
            return masks.left ?? mirrorMask(masks.side);
        case "right":
            return masks.side;
        case "back":
            return masks.back ?? masks.front;
        default:
            return masks.front;
    }
}
