import { fenceCornerPostMask } from "../../masks/objects/fenceCorner/post.mask";
import { fenceCornerRailsMask } from "../../masks/objects/fenceCorner/rails.mask";
import { fenceSideRailMask } from "../../masks/objects/fenceSide/rail.mask";
import type { FenceCornerId } from "../../types";
import type { ObjectPart } from "../objectParts";

// Where the fence of a pen turns. A corner is a post with the front rails running off to one side and the end rail (as in `fence_side`) to
// the other way along the picture, so a pen's four sides join up: `nw` is the top left of a pen (rails go right and down), `ne` the top
// right, and `sw` and `se` the bottom corners (the end rail goes up).

/** The corners of a fence, in the order a library lists them. */
export const fenceCorners = ["nw", "ne", "sw", "se"] as const;

export const fenceCornerIds: readonly FenceCornerId[] = fenceCorners.map((c) => `fence_corner_${c}` as const);

const part = (mask: ObjectPart["mask"], ramp: ObjectPart["ramp"], x: number, y: number): ObjectPart => ({ mask, ramp, x, y });

/** The front rails reach from the post to the edge of the tile, on the right for a left corner and the other way for a right one. */
const rails = (left: boolean) => part(fenceCornerRailsMask, "wood", left ? 7 : 0, 4);
const post = part(fenceCornerPostMask, "wood", 5, 2);
/** The end rail goes down from the post of a top corner and up from a bottom one. */
const down = part(fenceSideRailMask.slice(0, 7), "wood_light", 6, 9);
const up = part(fenceSideRailMask.slice(0, 8), "wood_light", 6, 0);

export const fenceCornerParts = {
    fence_corner_nw: [rails(true), post, down],
    fence_corner_ne: [rails(false), post, down],
    fence_corner_sw: [up, rails(true), post],
    fence_corner_se: [up, rails(false), post]
} as unknown as Record<FenceCornerId, readonly ObjectPart[]>;
