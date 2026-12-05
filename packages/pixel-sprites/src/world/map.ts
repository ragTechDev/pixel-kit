import { castShadow } from "../core/shadow";
import { lightKey, normalizeLight, shadeKey, type Light } from "../core/light";
import type { ObjectParams } from "./objects/params";
import type { ColorName } from "../core/colors";
import { composeSprites, layerBounds, type Layer, type Raster } from "../core/compose";
import { parseHex, type HexColor } from "../core/customColor";
import { buildingBox, buildingFootprint, buildingLayers } from "./buildings/draw";
import { resolveBuildingConfig, type BuildingConfig } from "./buildings/config";
import { resolveTentConfig, tentBox, tentFootprint, tentLayers, type TentConfig } from "./buildings/tent";
import { objectColors, objectDamage, objectIds, objectInfoOf, objectLayers, type ObjectDamage } from "./objects/objects";
import { TILE_SIZE } from "./size";
import { paintShore, shoreColors } from "./shoreline";
import { resolveTileEdges, softenTiles, type TileEdges } from "./softEdges";
import { themeSlots, tileSprite } from "./tiles";
import { resolveTheme, tileColorsKey, type TileColors } from "./tiles/palettes";
import type { TileSet } from "./tileset";
import { treeBearings, treeCrops, treeStages, type TreeBearing, type TreeStage } from "./objects/farm/fruitTree";
import type { ObjectId, TileId, TreeCrop } from "./types";

/** An object placed on a map. `x` and `y` are the tile coordinates of its top-left footprint tile. */
export interface PlacedObject {
    readonly id: ObjectId;
    readonly x: number;
    readonly y: number;
    /** One of the object's common colours (`objectColors`) or a hex colour, replacing its main colour. Only for objects that have one. */
    readonly color?: ColorName | HexColor;
    /** `"half"` or `"ruin"` for a broken or burnt object (`objectDamage`). It looks different, and blocks the same cells. */
    readonly damage?: ObjectDamage;
    /** For a `fruit_tree`: how far it has grown (`treeStages`). */
    readonly stage?: TreeStage;
    /** For a `fruit_tree`: leaves only, flowers or fruit (`treeBearings`). Only a mature tree bears. For a bush crop (`bushVegetables`), `"none"` is the bare plant left after picking. */
    readonly bearing?: TreeBearing;
    /** For a `fruit_tree`: which crop it is (`treeCrops`). */
    readonly crop?: TreeCrop;
    /** For a `fruit_tree`, `crop_tomato` or `crop_corn`: how many fruit, flowers, tomatoes or cobs it shows, up to `produceLimits` (the default). */
    readonly count?: number;
    /** For an object that comes in more than one form (`objectParams`): the choices, such as `{ pattern: "stripe", size: "large" }` for a rug. A missing or unknown value is the default, and a larger form covers more tiles. */
    readonly params?: ObjectParams;
}

/**
 * A building placed on a map. `x` and `y` are the tile coordinates of the top-left tile of its box (its width and
 * height are in tiles, see `buildingBox`). Its walls and roof are solid, and the tile at the foot of its door is
 * open and has `door` set.
 */
export interface PlacedBuilding {
    readonly config?: BuildingConfig;
    readonly x: number;
    readonly y: number;
}

/**
 * A tent placed on a map. `x` and `y` are the tile coordinates of the top-left tile of its box (see `tentBox`). Its canvas
 * is solid, and the tile at the foot of its doorway is open and has `door` set.
 */
export interface PlacedTent {
    readonly config?: TentConfig;
    readonly x: number;
    readonly y: number;
}

/** A map is a grid of block characters plus placed objects. One character per block keeps maps tiny. */
export interface TileMap {
    readonly tileset: TileSet;
    readonly rows: readonly string[];
    readonly objects: readonly PlacedObject[];
    readonly buildings: readonly PlacedBuilding[];
    readonly tents: readonly PlacedTent[];
    /** Width in blocks. */
    readonly width: number;
    /** Height in blocks. */
    readonly height: number;
}

export interface CellInfo {
    readonly tile: TileId;
    /** The object covering this cell. A standing object wins over a ground one. */
    readonly object?: ObjectId;
    /** The building covering this cell. */
    readonly building?: PlacedBuilding;
    /** The tent covering this cell. */
    readonly tent?: PlacedTent;
    /** True for solid terrain and for solid footprint cells of standing objects. */
    readonly solid: boolean;
    readonly water: boolean;
    readonly grass: boolean;
    readonly counter: boolean;
    readonly door: boolean;
}

interface Occupant {
    readonly object?: PlacedObject;
    readonly building?: PlacedBuilding;
    readonly tent?: PlacedTent;
    /** Footprint character at this cell: `#` solid, `.` open, `D` the foot of a door (open). */
    readonly mark: string;
}

const occupancy = new WeakMap<TileMap, { standing: Map<number, Occupant>; ground: Map<number, Occupant> }>();

/**
 * Validates a map against its tileset. Throws on ragged rows, unknown block
 * characters or objects, objects outside the map, objects of the same
 * layer that overlap, a `color` that is not valid for its object, and buildings that do not fit or that
 * overlap an object, a building or another tent.
 */
export function defineMap(tileset: TileSet, rows: readonly string[], objects: readonly PlacedObject[] = [], buildings: readonly PlacedBuilding[] = [], tents: readonly PlacedTent[] = []): TileMap {
    if (rows.length === 0) throw new Error("A map needs at least one row");
    const width = rows[0].length;
    rows.forEach((row, y) => {
        if (row.length !== width) throw new Error(`Map row ${y} is ${row.length} wide, expected ${width}`);
        for (const ch of row) {
            if (!tileset.blocks[ch]) throw new Error(`Map row ${y}: no block "${ch}" in tileset "${tileset.id}"`);
        }
    });

    const tilesWide = width * tileset.blockSize;
    const tilesHigh = rows.length * tileset.blockSize;
    const index = { standing: new Map<number, Occupant>(), ground: new Map<number, Occupant>() };
    const overhead = { rope: new Map<number, Occupant>(), washing: new Map<number, Occupant>() };
    for (const placed of objects) {
        if (!objectIds.includes(placed.id)) throw new Error(`Unknown object "${String(placed.id)}"`);
        const info = objectInfoOf(placed.id, placed.params);
        if (
            !Number.isInteger(placed.x) || !Number.isInteger(placed.y) ||
            placed.x < 0 || placed.y < 0 || placed.x + info.width > tilesWide || placed.y + info.height > tilesHigh
        ) {
            throw new Error(`Object "${placed.id}" at (${placed.x}, ${placed.y}) does not fit in the map`);
        }
        if (placed.color !== undefined) {
            const common = objectColors[placed.id];
            if (!common || !(common.includes(placed.color as ColorName) || parseHex(placed.color))) {
                throw new Error(`Object "${placed.id}" cannot be coloured "${String(placed.color)}"`);
            }
        }
        if (placed.damage !== undefined && !objectDamage.includes(placed.damage)) {
            throw new Error(`Object "${placed.id}" cannot be damaged "${String(placed.damage)}"`);
        }
        if (placed.stage !== undefined && !treeStages.includes(placed.stage)) throw new Error(`Object "${placed.id}" cannot be at stage "${String(placed.stage)}"`);
        if (placed.bearing !== undefined && !treeBearings.includes(placed.bearing)) throw new Error(`Object "${placed.id}" cannot bear "${String(placed.bearing)}"`);
        if (placed.crop !== undefined && !treeCrops.includes(placed.crop)) throw new Error(`Object "${placed.id}" cannot be the crop "${String(placed.crop)}"`);
        if (placed.count !== undefined && typeof placed.count !== "number") throw new Error(`Object "${placed.id}" cannot hold "${String(placed.count)}" fruit`);
        const cells = info.overhead ? overhead[info.overhead] : index[info.layer];
        for (let dy = 0; dy < info.height; dy += 1) {
            for (let dx = 0; dx < info.width; dx += 1) {
                const key = (placed.y + dy) * tilesWide + placed.x + dx;
                if (cells.has(key)) {
                    throw new Error(`Object "${placed.id}" at (${placed.x}, ${placed.y}) overlaps another ${info.overhead ? "overhead" : info.layer} object`);
                }
                cells.set(key, { object: placed, mark: info.footprint[dy][dx] });
            }
        }
    }

    const placedBuildings = buildings.map((b) => Object.freeze({ ...b, config: b.config && resolveBuildingConfig(b.config) }));
    for (const placed of placedBuildings) {
        const box = buildingBox(placed.config);
        const footprint = buildingFootprint(placed.config);
        if (
            !Number.isInteger(placed.x) || !Number.isInteger(placed.y) ||
            placed.x < 0 || placed.y < 0 || placed.x + box.width > tilesWide || placed.y + box.height > tilesHigh
        ) {
            throw new Error(`A building at (${placed.x}, ${placed.y}) does not fit in the map`);
        }
        for (let dy = 0; dy < box.height; dy += 1) {
            for (let dx = 0; dx < box.width; dx += 1) {
                const key = (placed.y + dy) * tilesWide + placed.x + dx;
                if (index.standing.has(key)) throw new Error(`A building at (${placed.x}, ${placed.y}) overlaps another standing object or building`);
                index.standing.set(key, { building: placed, mark: footprint[dy][dx] });
            }
        }
    }

    const placedTents = tents.map((t) => Object.freeze({ ...t, config: t.config && resolveTentConfig(t.config) }));
    for (const placed of placedTents) {
        const box = tentBox(placed.config);
        const footprint = tentFootprint(placed.config);
        if (
            !Number.isInteger(placed.x) || !Number.isInteger(placed.y) ||
            placed.x < 0 || placed.y < 0 || placed.x + box.width > tilesWide || placed.y + box.height > tilesHigh
        ) {
            throw new Error(`A tent at (${placed.x}, ${placed.y}) does not fit in the map`);
        }
        for (let dy = 0; dy < box.height; dy += 1) {
            for (let dx = 0; dx < box.width; dx += 1) {
                const key = (placed.y + dy) * tilesWide + placed.x + dx;
                if (index.standing.has(key)) throw new Error(`A tent at (${placed.x}, ${placed.y}) overlaps another standing object, building or tent`);
                index.standing.set(key, { tent: placed, mark: footprint[dy][dx] });
            }
        }
    }

    const map: TileMap = Object.freeze({
        tileset,
        rows: Object.freeze([...rows]),
        // A hex colour is kept as lowercase `#rrggbb`.
        buildings: Object.freeze(placedBuildings),
        tents: Object.freeze(placedTents),
        objects: Object.freeze(objects.map((o) => (o.color === undefined || objectColors[o.id]?.includes(o.color as ColorName) ? o : { ...o, color: parseHex(o.color)! }))),
        width,
        height: rows.length
    });
    occupancy.set(map, index);
    return map;
}

/** A change to a map: blocks of terrain replaced, and objects added or taken away. */
export interface MapEdit {
    /** Terrain blocks to replace. `x` and `y` are block coordinates, `block` is one of the tileset's block characters. */
    readonly blocks?: readonly { readonly x: number; readonly y: number; readonly block: string }[];
    /** Objects to put on the map. */
    readonly add?: readonly PlacedObject[];
    /** Objects to take off the map, matched by `id`, `x` and `y`. One that is not on the map is an error. */
    readonly remove?: readonly Pick<PlacedObject, "id" | "x" | "y">[];
}

/**
 * A new map with the changes made, for a world that changes while it is played: rubble cleared to ground, a sapling planted, a
 * crate taken away. Maps never change in place, so the old map is unchanged and the new one has its own collision and its own
 * picture. Everything is checked again as `defineMap` does, so a change that does not fit throws. Removals happen before additions,
 * so an object can be swapped for another on the same tiles. Blocks are replaced first.
 */
export function editMap(map: TileMap, { blocks = [], add = [], remove = [] }: MapEdit): TileMap {
    const rows = [...map.rows];
    for (const { x, y, block } of blocks) {
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= map.width || y >= map.height) throw new Error(`Block (${x}, ${y}) is outside the map`);
        if (!map.tileset.blocks[block]) throw new Error(`No block "${block}" in tileset "${map.tileset.id}"`);
        rows[y] = rows[y].slice(0, x) + block + rows[y].slice(x + 1);
    }
    let objects = [...map.objects];
    for (const gone of remove) {
        const at = objects.findIndex((o) => o.id === gone.id && o.x === gone.x && o.y === gone.y);
        if (at < 0) throw new Error(`No "${gone.id}" at (${gone.x}, ${gone.y}) to remove`);
        objects.splice(at, 1);
    }
    objects = [...objects, ...add];
    return defineMap(map.tileset, rows, objects, map.buildings, map.tents);
}

/** Size of the map in tiles. */
export function mapTileSize(map: TileMap): { width: number; height: number } {
    return { width: map.width * map.tileset.blockSize, height: map.height * map.tileset.blockSize };
}

/** The terrain tile at tile coordinates (tx, ty), or undefined outside the map. */
export function tileAt(map: TileMap, tx: number, ty: number): TileId | undefined {
    const size = map.tileset.blockSize;
    if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 0 || ty < 0) return undefined;
    const row = map.rows[Math.floor(ty / size)];
    if (row === undefined) return undefined;
    const ch = row[Math.floor(tx / size)];
    if (ch === undefined) return undefined;
    return map.tileset.blocks[ch][ty % size][tx % size];
}

/** Terrain and object behaviour of the cell at tile coordinates (tx, ty), or undefined outside the map. */
export function queryCell(map: TileMap, tx: number, ty: number): CellInfo | undefined {
    const tile = tileAt(map, tx, ty);
    if (tile === undefined) return undefined;
    const { solid, water, grass } = map.tileset;
    const index = occupancy.get(map);
    const key = ty * mapTileSize(map).width + tx;
    const standing = index?.standing.get(key);
    const ground = index?.ground.get(key);
    const info = standing?.object && objectInfoOf(standing.object.id, standing.object.params);
    return {
        tile,
        object: (standing ?? ground)?.object?.id,
        building: standing?.building,
        tent: standing?.tent,
        solid: solid.has(tile) || standing?.mark === "#",
        water: water.has(tile),
        grass: grass.has(tile),
        counter: info?.counter === true,
        door: info?.door === true || standing?.mark === "D"
    };
}

/** Options for drawing a map. */
export interface MapDrawOptions {
    /** How the border between two kinds of ground looks (`tileEdges`). Default `"hard"`, the plain tile edge. */
    readonly edges?: TileEdges;
    /**
     * `"auto"` draws a shoreline wherever water tiles meet land: wet sand, a broken line of foam and shallows that fade into the sea
     * (`paintShore`). Default `"off"`, the plain tile edge.
     */
    readonly shore?: "off" | "auto";
    /**
     * For `mapDrawables`: the light the map is lit by. Every standing object, building and tent then casts a shadow on the ground
     * (`MapDrawables.shadows`), long or short by how tall it is drawn and how low the light stands. Default none. Snap a moving light
     * with `quantizeLight` so the shadows it has made are reused.
     */
    readonly light?: Light;
    /** For `mapDrawables` with a light: how tall, in pixels, an object really is, by its id, where its drawn height is not the one to use. */
    readonly shadowHeights?: Readonly<Record<string, number>>;
}

/** The ground tiles of a map as one raster layer, with the borders softened when asked to. */
function terrainLayers(map: TileMap, slots: readonly string[], edges: TileEdges, shore: boolean, theme: string): Layer[] {
    const size = map.tileset.blockSize;
    const ids: TileId[][] = [];
    const layers: Layer[] = [];
    for (let by = 0; by < map.height; by += 1) {
        for (let ty = 0; ty < size; ty += 1) ids.push([]);
        for (let bx = 0; bx < map.width; bx += 1) {
            const block = map.tileset.blocks[map.rows[by][bx]];
            for (let ty = 0; ty < size; ty += 1) {
                for (let tx = 0; tx < size; tx += 1) {
                    ids[by * size + ty].push(block[ty][tx]);
                    layers.push({ sprite: tileSprite(block[ty][tx]), slots, x: (bx * size + tx) * TILE_SIZE, y: (by * size + ty) * TILE_SIZE });
                }
            }
        }
    }
    if (edges === "hard" && !shore) return layers;
    const { width, height } = mapTileSize(map);
    let ground = softenTiles(composeSprites(layers, { x: 0, y: 0, width: width * TILE_SIZE, height: height * TILE_SIZE }), ids, map.tileset, slots, edges);
    if (shore) ground = paintShore(ground, (x, y) => map.tileset.water.has(ids[Math.floor(y / TILE_SIZE)][Math.floor(x / TILE_SIZE)]), shoreColors(theme), { reach: TILE_SIZE });
    return [{ sprite: { width: ground.width, height: ground.height, originX: 0, originY: 0, px: ground.px }, slots: ground.colors, x: 0, y: 0 }];
}

const rendered = new WeakMap<TileMap, Map<string, Raster>>();

/**
 * Renders the whole map to one raster (16 px per tile) in a fixed tile palette
 * (`tileThemes`). Memoised per map object and palette. Unknown palettes fall
 * back to summer. Seasonal objects (trees, flowers) change with it. `colors` recolours
 * groups of the palette with hex colours (`tileColorGroups`).
 */
export function buildMap(map: TileMap, theme?: string, colors?: TileColors, options?: MapDrawOptions): Raster {
    const resolved = resolveTheme(theme);
    const custom = tileColorsKey(colors);
    const edges = resolveTileEdges(options?.edges);
    const shore = options?.shore === "auto";
    const cacheKey = `${resolved}|${custom}|${edges}|${shore}|${shadeKey()}`;
    let byTheme = rendered.get(map);
    if (!byTheme) {
        byTheme = new Map();
        rendered.set(map, byTheme);
    }
    let raster = byTheme.get(cacheKey);
    if (!raster) {
        const slots = themeSlots(resolved, colors);
        const layers = terrainLayers(map, slots, edges, shore, resolved);
        // Ground objects first, then standing ones and buildings from back to front so that a
        // tall object (a tree, a house) covers whatever stands behind it.
        const drawables = [
            ...map.objects.map((o) => ({ standing: objectInfoOf(o.id, o.params).layer === "standing", bottom: o.y + objectInfoOf(o.id, o.params).height, x: o.x, layers: () => objectLayers(o.id, o.x * TILE_SIZE, o.y * TILE_SIZE, resolved, o.color, o.damage, o, o.params) })),
            ...map.buildings.map((b) => ({ standing: true, bottom: b.y + buildingBox(b.config).height, x: b.x, layers: () => buildingLayers(b.config, b.x * TILE_SIZE, b.y * TILE_SIZE) })),
            ...map.tents.map((t) => ({ standing: true, bottom: t.y + tentBox(t.config).height, x: t.x, layers: () => tentLayers(t.config, t.x * TILE_SIZE, t.y * TILE_SIZE) }))
        ].sort((a, b) => Number(a.standing) - Number(b.standing) || a.bottom - b.bottom || a.x - b.x);
        for (const drawable of drawables) layers.push(...drawable.layers());
        const { width, height } = mapTileSize(map);
        raster = composeSprites(layers, { x: 0, y: 0, width: width * TILE_SIZE, height: height * TILE_SIZE });
        byTheme.set(cacheKey, raster);
    }
    return raster;
}

/** One thing that stands on the ground, drawn on its own so a game can put a walker in front of or behind it. */
export interface MapDrawable {
    readonly raster: Raster;
    /** World pixel of the raster's top-left corner. */
    readonly x: number;
    readonly y: number;
    /**
     * The world pixel row its footprint ends on. Draw it after anything whose feet are above this row and before anything
     * whose feet are at or below it, so a building covers a walker behind it and a walker in front covers the building.
     */
    readonly sortY: number;
}

export interface MapDrawables {
    /** The terrain and the ground objects (rugs, flowers): always drawn first. Same size as `buildMap`'s raster. */
    readonly ground: Raster;
    /** Standing objects and buildings, back to front. */
    readonly standing: readonly MapDrawable[];
    /**
     * The shadows they cast, only when the options had a `light`. Draw them over the ground and under everything that stands, with
     * `SHADOW_ALPHA` (their `sortY` is that of the thing that casts them).
     */
    readonly shadows: readonly MapDrawable[];
}

const drawablesCache = new WeakMap<TileMap, Map<string, MapDrawables>>();

/**
 * The map split for drawing with walkers between its parts: the ground, then each standing object and building as its
 * own raster with the row it sorts on. Drawn in this order with nothing between them it looks the same as `buildMap`.
 * Memoised per map, palette, colours and edges.
 */
export function mapDrawables(map: TileMap, theme?: string, colors?: TileColors, options?: MapDrawOptions): MapDrawables {
    const resolved = resolveTheme(theme);
    const edges = resolveTileEdges(options?.edges);
    const shore = options?.shore === "auto";
    const light = options?.light ? normalizeLight(options.light) : undefined;
    const cacheKey = `${resolved}|${tileColorsKey(colors)}|${edges}|${shore}|${light ? lightKey(light) : "-"}|${shadeKey()}|${JSON.stringify(options?.shadowHeights ?? {})}`;
    let byTheme = drawablesCache.get(map);
    if (!byTheme) {
        byTheme = new Map();
        drawablesCache.set(map, byTheme);
    }
    let found = byTheme.get(cacheKey);
    if (!found) {
        const slots = themeSlots(resolved, colors);
        const layers = terrainLayers(map, slots, edges, shore, resolved);
        const standing: (MapDrawable & { readonly x0: number; readonly id?: string })[] = [];
        for (const o of map.objects) {
            const info = objectInfoOf(o.id, o.params);
            const objectLayer = objectLayers(o.id, o.x * TILE_SIZE, o.y * TILE_SIZE, resolved, o.color, o.damage, o, o.params);
            if (info.layer === "ground") {
                layers.push(...objectLayer);
                continue;
            }
            const bounds = layerBounds(objectLayer);
            standing.push({ raster: composeSprites(objectLayer, bounds), x: bounds.x, y: bounds.y, sortY: (o.y + info.height) * TILE_SIZE, x0: o.x, id: o.id });
        }
        for (const b of map.buildings) {
            const buildingLayer = buildingLayers(b.config, b.x * TILE_SIZE, b.y * TILE_SIZE);
            const bounds = layerBounds(buildingLayer);
            standing.push({ raster: composeSprites(buildingLayer, bounds), x: bounds.x, y: bounds.y, sortY: (b.y + buildingBox(b.config).height) * TILE_SIZE, x0: b.x });
        }
        for (const t of map.tents) {
            const tentLayer = tentLayers(t.config, t.x * TILE_SIZE, t.y * TILE_SIZE);
            const bounds = layerBounds(tentLayer);
            standing.push({ raster: composeSprites(tentLayer, bounds), x: bounds.x, y: bounds.y, sortY: (t.y + tentBox(t.config).height) * TILE_SIZE, x0: t.x });
        }
        standing.sort((a, b) => a.sortY - b.sortY || a.x0 - b.x0);
        const { width, height } = mapTileSize(map);
        const ground = composeSprites(layers, { x: 0, y: 0, width: width * TILE_SIZE, height: height * TILE_SIZE });
        // Each standing thing's shadow, on the line it stands on.
        const shadows: MapDrawable[] = [];
        if (light) {
            for (const d of standing) {
                const groundY = Math.max(0, Math.min(d.raster.height, d.sortY - d.y));
                const height = d.id ? options?.shadowHeights?.[d.id] : undefined;
                const shadow = castShadow(d.raster, { light, groundY, height });
                if (shadow) shadows.push({ raster: shadow.raster, x: d.x + shadow.x, y: d.y + shadow.y, sortY: d.sortY });
            }
        }
        found = { ground, standing: standing.map(({ raster, x, y, sortY }) => ({ raster, x, y, sortY })), shadows };
        // A moving sun makes many lights: keep the latest few for each map.
        if (byTheme.size >= 64) byTheme.delete(byTheme.keys().next().value as string);
        byTheme.set(cacheKey, found);
    }
    return found;
}
