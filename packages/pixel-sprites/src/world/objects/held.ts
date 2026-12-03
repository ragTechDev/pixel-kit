import type { Raster } from "../../core/compose";
import { toVariant } from "../../core/variant";
import { trimRaster } from "../../core/trim";
import type { ObjectParams } from "./params";
import { buildObject } from "./objects";
import type { ObjectId } from "../types";

/**
 * An object small enough for a hand: the object at 8 pixels a tile (the size of an avatar's world, not a map tile) with its empty edge cut away, so
 * it can be set on `avatarHandPoint` by its own middle. A kettle, a cup, a book. `theme` is the tile theme the object is drawn in; `params` its choices.
 */
export function buildHeldObject(id: ObjectId, theme?: string, params?: ObjectParams): Raster {
    return trimRaster(toVariant(buildObject(id, theme, undefined, undefined, undefined, params), { size: 8 }));
}
