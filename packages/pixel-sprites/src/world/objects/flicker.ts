import type { PlacedObject, TileMap } from "../map";
import { TILE_SIZE } from "../size";
import { fireCycle } from "./fire";
import { buildObject } from "./objects";
import type { Raster } from "../../core/compose";

/** The objects that have a fire to flicker. */
export const burningIds = ["brick_stove", "lantern"] as const;

/** Seconds each frame of a flicker shows, unless asked otherwise. */
export const FLICKER_STEP = 0.14;

/** A fire drawn over its object: the picture, and its top-left corner in pixels on the map. */
export interface Flame {
    readonly raster: Raster;
    readonly x: number;
    readonly y: number;
    /** The tile row below the object, in pixels: where to sort it with whatever is drawn in front or behind. */
    readonly sortY: number;
}

/** The stoves and lanterns a map holds. */
export function burningObjects(map: TileMap): readonly PlacedObject[] {
    return map.objects.filter((o) => (burningIds as readonly string[]).includes(o.id));
}

/**
 * The fire of a placed stove or lantern at `seconds` into the game: the object drawn at the frame of `fireCycle` it is on, to draw over the object
 * the map shows. Each fire is a little out of step with its neighbours, so a row of lanterns does not flicker as one. The pictures are the
 * cache of `buildObject`, so the loop costs nothing to draw. Undefined for any other object.
 */
export function flameAt(object: PlacedObject, seconds: number, theme?: string, step = FLICKER_STEP): Flame | undefined {
    if (!(burningIds as readonly string[]).includes(object.id)) return undefined;
    const frame = fireCycle[Math.floor(seconds / step + object.x * 2 + object.y) % fireCycle.length]!;
    const raster = buildObject(object.id, theme, object.color, object.damage, undefined, { ...object.params, fire: frame });
    return { raster, x: object.x * TILE_SIZE, y: object.y * TILE_SIZE, sortY: (object.y + 1) * TILE_SIZE };
}
