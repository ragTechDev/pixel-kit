import { shadeMap, shadeWeakMap } from "../../core/light";
import { colorRamps, type ColorName } from "../../core/colors";
import { parseHex, rampFromHex, type HexColor } from "../../core/customColor";
import { composeSprites, type Layer, type Raster } from "../../core/compose";
import { SLOT, rampSlots, shadeMask, type Sprite } from "../../core/sprite";
import { rasterLayer } from "../damageTools";
import { TILE_SIZE } from "../size";
import { defaultTileTheme, resolveTheme, type TileTheme } from "../tiles/palettes";
import type { CropId, FenceCornerId, FruitId, ObjectId, VegId } from "../types";
import { damageObjectRaster, objectDamage, type ObjectDamage } from "./damage";
import { objectParts, type ObjectPart } from "./objectParts";

export { objectDamage, type ObjectDamage };
import { objectRamps, type ObjectRampId } from "./ramps";
import { bushCount, cropFieldParts, cropIds, isBushCrop, maxProduce, vegIds } from "./farm/vegetables";
import { fenceCornerIds } from "./structures/fences";
import { workshopInfo } from "./workshop/workshop";
import { families, familyIds, type FamilyId } from "./families";
import { defaultParams, paramsKey, resolveParams, type Family, type ObjectParams } from "./params";
import { isPile, pileCount, pileLimits, pileParts, rubbleInfo } from "./ruins/rubble";
import { fruitIds, maxFruit, fruitTreeParts, resolveFruitTree, type FruitTreeOptions } from "./farm/fruitTree";

/** How many pixels at the bottom of what is drawn block movement, for every standing object that does not set its own `foot`. */
export const OBJECT_FOOT = 8;

export interface ObjectInfo {
    /** Footprint width in tiles. */
    readonly width: number;
    /** Footprint height in tiles. */
    readonly height: number;
    /** "ground" objects (rugs, flowers) sit under "standing" ones and are drawn first. */
    readonly layer: "ground" | "standing";
    /** One string per tile row. `#` blocks movement, `.` is open. */
    readonly footprint: readonly string[];
    /**
     * Only the lowest this many pixels of what is drawn in the blocking cells block movement, so a character can stand right behind
     * the object, covered by it (see `mapDrawables`), and walk in behind a bush's leaves. Every standing object has the same depth,
     * `OBJECT_FOOT`, unless it sets its own here.
     */
    readonly foot?: number;
    /**
     * Hangs above a walker's head, such as a rope ("rope") or washing on it ("washing"): it may share a tile with a standing object or
     * with overhead things of another kind (a shirt on its line), and is only checked against overhead things of the same kind.
     */
    readonly overhead?: "rope" | "washing";
    /** A warp, such as a door. */
    readonly door?: true;
    /** Something you can interact across, such as a shop counter. */
    readonly counter?: true;
}

export const objectInfo: Record<ObjectId, ObjectInfo> = {
    tree: { width: 1, height: 2, layer: "standing", footprint: [".", "#"] },
    fruit_tree: { width: 2, height: 3, layer: "standing", footprint: ["..", "..", "##"] },
    ...(Object.fromEntries(fruitIds.map((id) => [id, { width: 1, height: 1, layer: "ground", footprint: ["."] }])) as unknown as Record<FruitId, ObjectInfo>),
    // A crop blocks only its base, like a tree trunk: a character stops flush against the foot of a cabbage and walks in behind its leaves, or
    // between two plants. Corn is two tiles tall and its stalk blocks at the bottom tile.
    ...(Object.fromEntries(cropIds.map((id) => [id, id === "crop_corn" ? { width: 1, height: 2, layer: "standing", footprint: [".", "#"] } : { width: 1, height: 1, layer: "standing", footprint: ["#"] }])) as unknown as Record<CropId, ObjectInfo>),
    ...(Object.fromEntries(vegIds.map((id) => [id, { width: 1, height: 1, layer: "ground", footprint: ["."] }])) as unknown as Record<VegId, ObjectInfo>),
    fence: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    // Blocks the whole tile, so a run of them is a solid wall seen from its end.
    // A corner blocks the whole tile too, so the fence has no gap where it turns.
    ...(Object.fromEntries(fenceCornerIds.map((id) => [id, { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: 16 }])) as unknown as Record<FenceCornerId, ObjectInfo>),
    fence_side: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: 16 },
    door: { width: 1, height: 1, layer: "standing", footprint: ["."], door: true },
    window: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
        counter: { width: 2, height: 1, layer: "standing", footprint: ["##"], counter: true },
    flower: { width: 1, height: 1, layer: "ground", footprint: ["."] },
    table: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    chair: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    stove: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    sink: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    fridge: { width: 2, height: 2, layer: "standing", footprint: ["##", "##"] },
    cash_register: { width: 1, height: 1, layer: "standing", footprint: ["#"], counter: true },
    // Only the lower row blocks, like a tree: the roof is open to walk behind.
    chicken_coop: { width: 2, height: 2, layer: "standing", footprint: ["..", "##"] },
    // Blocks like a counter, with its lower row.
    water_trough: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    chalkboard: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    ...workshopInfo,
    ...rubbleInfo,
    // The objects that come in more than one form (a rug, a mattress, a palm) are listed here as their default form; see `objectInfoOf`.
    ...(Object.fromEntries(familyIds.map((id) => [id, families[id].info(defaultParams(families[id]))])) as unknown as Record<FamilyId, ObjectInfo>)
};

/** The parameters of each object that comes in more than one form, with each one's values (the first is the default): `objectParams.rug.pattern`. */
export const objectParams: Readonly<Record<FamilyId, Readonly<Record<string, readonly string[]>>>> = Object.fromEntries(familyIds.map((id) => [id, families[id].params])) as never;

const isFamily = (id: ObjectId): id is FamilyId => id in families;

/** The footprint of an object for one choice of its parameters (`objectParams`): a larger rug covers more tiles. Objects with no parameters have one footprint. */
export function objectInfoOf(id: ObjectId, params?: ObjectParams): ObjectInfo {
    return isFamily(id) ? families[id].info(resolveParams(families[id], params)) : objectInfo[id];
}

export const objectIds = Object.keys(objectInfo) as ObjectId[];

/** A sprite with every pixel of the mask in one slot, with no outline round it. */
function flatSprite(mask: ObjectPart["mask"], slot: number): Sprite {
    const width = mask[0]?.length ?? 0;
    const px = new Uint8Array(width * mask.length);
    mask.forEach((r, y) => [...r].forEach((c, x) => c === "1" && (px[y * width + x] = slot)));
    return { width, height: mask.length, originX: 0, originY: 0, px };
}

const partSprites = shadeWeakMap<ObjectPart, Sprite>();

function partSprite(part: ObjectPart): Sprite {
    let sprite = partSprites.get(part);
    if (!sprite) {
        sprite = part.tone ? flatSprite(part.mask, SLOT[part.tone]) : shadeMask(part.mask);
        partSprites.set(part, sprite);
    }
    return sprite;
}

const campColors: Partial<Record<ObjectId, readonly ColorName[]>> = Object.fromEntries(familyIds.filter((id) => (families[id] as Family).color).map((id) => [id, (families[id] as Family).color!.names]));

/** The common colours each object can be shown in, replacing its main colour (the paint, leaves, cloth or petals). */
export const objectColors: Partial<Record<ObjectId, readonly ColorName[]>> = {
    tree: ["orange", "red", "yellow", "pink", "purple"],
    door: ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "grey"],
    window: ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "grey"],
    fence: ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "white", "grey"],
    table: ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "grey"],
    flower: ["orange", "pink", "purple", "blue", "white"],
    ...campColors
};

/** The ramps of an object that `color` replaces. */
const accents: Partial<Record<ObjectId, readonly ObjectRampId[]>> = {
    tree: ["leaf"],
    door: ["wood"],
    window: ["wood"],
    fence: ["wood"],
    table: ["cloth_white"],
    flower: ["flower_red", "flower_yellow"]
};

/** The most fruit, flowers, tomatoes, cobs or pieces of rubble an object can show with `count`. More are not drawn. */
export const produceLimits: Partial<Record<ObjectId, number>> = { fruit_tree: maxFruit, crop_tomato: maxProduce, crop_corn: maxProduce, ...pileLimits };

/** The objects with a main colour you can change with `color`. */
export const colorableObjectIds = objectIds.filter((id) => objectColors[id]);

/** The objects whose colours change with the season (the others look the same all year). */
export const seasonalObjectIds = objectIds.filter((id) => objectParts[id].some((part) => part.seasonal));

/** Internal: the layers of an object placed with its top-left corner at pixel (px, py). */
export function objectLayers(id: ObjectId, px: number, py: number, theme: TileTheme = defaultTileTheme, color?: ColorName | HexColor, damage: ObjectDamage = "none", grow?: FruitTreeOptions, params?: ObjectParams): Layer[] {
    const family = isFamily(id) ? families[id] : undefined;
    const chosenParams = family ? resolveParams(family, params) : undefined;
    const parts = family ? family.parts(chosenParams!) : id === "fruit_tree" ? fruitTreeParts(grow) : isBushCrop(id) ? cropFieldParts(id, bushCount(grow)) : isPile(id) ? pileParts(id, pileCount(id, grow)) : objectParts[id];
    if (!parts) throw new Error(`Unknown object: ${String(id)}`);
    if (objectDamage.includes(damage) && damage !== "none") return [{ ...rasterLayer(buildObject(id, theme, color, damage, grow, params)), x: px, y: py }];
    return parts.flatMap((part) => (part.seasonal?.[theme] === null ? [] : [{
        sprite: partSprite(part),
        slots: rampSlots(color && (family?.color ? family.color.ramps(chosenParams!) : accents[id])?.includes(part.ramp) ? (color.startsWith("#") ? rampFromHex(color as HexColor) : colorRamps[color as ColorName]) : objectRamps[part.seasonal?.[theme] || part.ramp]),
        x: px + part.x,
        y: py + part.y
    }]));
}

const built = shadeMap<string, Raster>();

/**
 * Returns the (memoised) raster for an object, sized to its tile footprint. Trees and flowers
 * change with the season (`seasonalObjectIds`); `theme` is a season as in `tileThemes`, and
 * unknown values fall back to summer. `color` is one of the object's common colours
 * (`objectColors`) or any hex colour such as `"#e8873a"`; anything else is ignored. `damage` is `"half"` or
 * `"ruin"` for a broken or burnt object (see `objectDamage`); anything else is the object as it was made. `grow` is the stage, bearing and
 * crop of a `fruit_tree` (see `FruitTreeOptions`). `params` chooses the form of an object that has them (`objectParams`): `{ pattern: "stripe", size: "large" }` for a rug; a missing or unknown value is the default. For a bush crop (`bushVegetables`) only `bearing` and `count` count, and `"none"` is the bare plant. It is ignored for other objects.
 */
export function buildObject(id: ObjectId, theme?: string, color?: ColorName | HexColor, damage?: ObjectDamage, grow?: FruitTreeOptions, params?: ObjectParams): Raster {
    const season = resolveTheme(theme);
    const chosen = objectColors[id] && color ? (objectColors[id]!.includes(color as ColorName) ? (color as ColorName) : parseHex(color)) : undefined;
    // A colour replaces the season's colour for the same part, so it does not need a season in its key.
    const level = damage === "half" || damage === "ruin" ? damage : "none";
    // A tree is drawn from its options; a bush crop is ripe, or bare once picked (`bearing: "none"`).
    const shape: FruitTreeOptions | undefined = id === "fruit_tree" ? resolveFruitTree(grow) : isBushCrop(id) ? { bearing: "fruit", count: bushCount(grow) } : isPile(id) ? { count: pileCount(id, grow) } : undefined;
    const family = isFamily(id) ? families[id] : undefined;
    const choice = family ? resolveParams(family, params) : undefined;
    const kind = family ? `${id}[${paramsKey(choice!)}]` : id === "fruit_tree" ? `${id}:${shape!.stage}:${shape!.bearing}:${shape!.crop}:${shape!.count}` : isBushCrop(id) || isPile(id) ? `${id}:${shape!.count}` : id;
    const whole = chosen ? `${kind}:${season}:${chosen}` : seasonalObjectIds.includes(id) ? `${kind}:${season}` : kind;
    const key = level === "none" ? whole : `${whole}!${level}`;
    let raster = built.get(key);
    if (!raster) {
        const { width, height } = objectInfoOf(id, choice);
        const bounds = { x: 0, y: 0, width: width * TILE_SIZE, height: height * TILE_SIZE };
        raster = level === "none" ? composeSprites(objectLayers(id, 0, 0, season, chosen, "none", shape, choice), bounds) : damageObjectRaster(id, buildObject(id, season, chosen, undefined, shape, choice), level, key);
        built.set(key, raster);
    }
    return raster;
}
