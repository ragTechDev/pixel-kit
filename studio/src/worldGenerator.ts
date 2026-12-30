// A random world from a seed name. It is the Worlds page's counterpart of the track generator: pure, seeded, and built only from the library's
// own tilesets, objects and buildings through `defineMap`, so a map it makes is a map anyone could have written by hand. The same name, kind
// and size always give the same map. A name, a kind and a size are all the settings there are, and all of them are checked before they are used.
import { buildingBox, buildingColors, defaultBuildingConfig, defineMap, houseTileset, mapTileSize, objectInfoOf, queryCell, townTileset, type BuildingConfig, type PlacedBuilding, type PlacedObject, type TileMap } from "@ragtechdev/pixel-sprites";
import { cleanName, random, seedFromName } from "./seed";

/** What the world is: a village street under the open sky, or one room indoors. */
export const worldKinds = ["town", "house"] as const;
export type WorldKind = (typeof worldKinds)[number];
export const kindLabels: Record<WorldKind, string> = { town: "Town", house: "House" };

/** How big the world is. The terrain is counted in blocks (2 by 2 tiles); the largest town is 40 by 24 tiles, 640 by 384 px at 16 px a tile. */
export const worldSizes = ["small", "medium", "large"] as const;
export type WorldSize = (typeof worldSizes)[number];
export const sizeLabels: Record<WorldSize, string> = { small: "Small", medium: "Medium", large: "Large" };

/** Width and height in blocks, by kind and size. */
export const blocksOf: Record<WorldKind, Record<WorldSize, { width: number; height: number }>> = {
    town: { small: { width: 10, height: 6 }, medium: { width: 14, height: 9 }, large: { width: 20, height: 12 } },
    house: { small: { width: 5, height: 4 }, medium: { width: 8, height: 6 }, large: { width: 12, height: 8 } }
};

/** What a generated world is made from. Together with the name's hash these make the same map again. */
export interface WorldSettings {
    name: string;
    kind: WorldKind;
    size: WorldSize;
}

export const defaultKind: WorldKind = "town";
export const defaultSize: WorldSize = "medium";

/** A generated map, and the tile a walker can start on: free ground that is not under anything, inside the map. */
export interface GeneratedWorld {
    map: TileMap;
    start: { x: number; y: number };
    kind: WorldKind;
}

const pick = <T,>(next: () => number, list: readonly T[]): T => list[Math.floor(next() * list.length)]!;
const between = (next: () => number, low: number, high: number) => low + Math.floor(next() * (high - low + 1));

// ---- a town ------------------------------------------------------------------------------------------------------------------------------

const buildingSets = {
    roof: ["gable", "hip", "hipFlat", "gambrel", "saltbox", "flat"],
    wall: ["clapboard", "brick", "stone", "timber"],
    material: ["shingle", "ceramic", "thatch", "wood"]
} as const;

function randomBuilding(next: () => number, simple: boolean): BuildingConfig {
    const roof = pick(next, buildingSets.roof);
    const config: BuildingConfig = {
        width: pick(next, [5, 6, 7] as const),
        roof,
        wall: pick(next, buildingSets.wall),
        roofMaterial: pick(next, buildingSets.material),
        windows: between(next, 1, 2),
        chimney: pick(next, ["none", "left", "right"] as const),
        door: pick(next, ["left", "centre", "right"] as const),
        doorColor: pick(next, buildingColors)
    };
    if (next() < 0.5) config.wallColor = pick(next, buildingColors);
    if (next() < 0.5) config.roofColor = pick(next, buildingColors);
    // A second storey is for a roof that is not flat, and only when there is room above the street for it.
    if (!simple && roof !== "flat" && next() < 0.35) config.storeys = 2;
    if (!simple && next() < 0.3) config.pitch = "steep";
    if (!simple && next() < 0.3) config.depth = "medium";
    if (next() < 0.25) config.props = pick(next, ["barrels", "planters"] as const);
    return config;
}

function makeTown(next: () => number, size: WorldSize): GeneratedWorld {
    const { width: bw, height: bh } = blocksOf.town[size];
    const w = bw * 2;
    const h = bh * 2;
    const grid: string[][] = Array.from({ length: bh }, () => Array.from({ length: bw }, () => (next() < 0.1 ? "t" : "g")));
    const taken = new Set<number>();
    const key = (x: number, y: number) => y * w + x;

    // One street runs right across, low enough that a building can stand on it. A lane may turn off it towards the bottom edge.
    const street = Math.min(bh - 2, Math.ceil(bh * 0.6) + between(next, 0, 1));
    for (let x = 0; x < bw; x += 1) grid[street]![x] = "p";
    if (bh - street > 1 && next() < 0.6) {
        const lane = between(next, 1, bw - 2);
        for (let y = street + 1; y < bh; y += 1) grid[y]![lane] = "p";
    }
    const streetY = street * 2;

    // Buildings stand along the street with their feet on the row above it.
    const buildings: PlacedBuilding[] = [];
    const most = { small: 2, medium: 3, large: 5 }[size];
    let cursor = between(next, 1, 2);
    while (buildings.length < most) {
        let config = randomBuilding(next, false);
        let box = buildingBox(config);
        if (box.height > streetY) {
            config = randomBuilding(next, true);
            box = buildingBox({ ...config, storeys: 1, pitch: "low", depth: "short" });
            config = { ...config, storeys: 1, pitch: "low", depth: "short" };
        }
        const x = cursor + between(next, 0, 2);
        if (box.height > streetY || x + box.width > w - 1) break;
        buildings.push({ config, x, y: streetY - box.height });
        for (let dy = 0; dy < box.height; dy += 1) for (let dx = 0; dx < box.width; dx += 1) taken.add(key(x + dx, streetY - box.height + dy));
        cursor = x + box.width + 1 + between(next, 0, 2);
    }

    // A pond, if a clear patch of ground is left: every block of it, and a block of margin all round, must be clear of the street, the lane
    // and every building, so the water never touches them.
    const wide = between(next, 2, 4);
    const high = between(next, 2, 3);
    const open = (bx: number, by: number) => bx < 0 || by < 0 || bx >= bw || by >= bh || !(grid[by]![bx] === "p" || [0, 1].some((dy) => [0, 1].some((dx) => taken.has(key(bx * 2 + dx, by * 2 + dy)))));
    for (let tries = 0; tries < 24; tries += 1) {
        const bx = between(next, 0, bw - wide);
        const by = between(next, 0, bh - high);
        let clear = true;
        for (let i = -1; i <= wide; i += 1) for (let j = -1; j <= high; j += 1) if (!open(bx + i, by + j)) clear = false;
        if (!clear) continue;
        for (let j = 0; j < high; j += 1) for (let i = 0; i < wide; i += 1) {
            grid[by + j]![bx + i] = j === 0 ? "s" : "w";
            for (const dy of [0, 1]) for (const dx of [0, 1]) taken.add(key((bx + i) * 2 + dx, (by + j) * 2 + dy));
        }
        break;
    }

    // Trees (a trunk with a canopy above it, two tiles tall) and flowers go on open grass only.
    const grass = (x: number, y: number) => grid[Math.floor(y / 2)]![Math.floor(x / 2)] === "g" && !taken.has(key(x, y));
    const objects: PlacedObject[] = [];
    const area = w * h;
    for (let i = 0, trees = Math.round(area * 0.035); i < trees * 4 && objects.filter((o) => o.id === "tree").length < trees; i += 1) {
        const x = between(next, 0, w - 1);
        const y = between(next, 0, h - 2);
        if (!grass(x, y) || !grass(x, y + 1)) continue;
        objects.push({ id: "tree", x, y });
        taken.add(key(x, y));
        taken.add(key(x, y + 1));
    }
    for (let i = 0, flowers = Math.round(area * 0.025); i < flowers * 4 && objects.filter((o) => o.id === "flower").length < flowers; i += 1) {
        const x = between(next, 0, w - 1);
        const y = between(next, 0, h - 1);
        if (!grass(x, y)) continue;
        objects.push({ id: "flower", x, y });
        taken.add(key(x, y));
    }

    const rows = grid.map((row) => row.join(""));
    const start = { x: Math.floor(w / 2), y: streetY + 1 };
    let map = clearPockets((list) => defineMap(townTileset, rows, list, buildings), [...objects], start);
    // Water or a building can still shut a patch in: then the pond goes, so the walker can always reach all the open ground.
    if (hasPockets(map, start)) map = clearPockets((list) => defineMap(townTileset, rows.map((row) => row.replace(/[sw]/g, "g")), list, buildings), [...objects], start);
    // The street runs the whole width and the buildings stand above it, so with no pond and no object nothing can shut ground in.
    if (hasPockets(map, start)) map = defineMap(townTileset, rows.map((row) => row.replace(/[sw]/g, "g")), [], buildings);
    return { map, start, kind: "town" };
}

// ---- a room ------------------------------------------------------------------------------------------------------------------------------

function makeHouse(next: () => number, size: WorldSize): GeneratedWorld {
    const { width: bw, height: bh } = blocksOf.house[size];
    const w = bw * 2;
    const h = bh * 2;
    // The near wall has a gap (the doorway) between its two ends; the walker comes in through it.
    const gap = between(next, 2, bw - 3);
    const rows = [
        "h".repeat(bw),
        ...Array.from({ length: bh - 2 }, () => `l${"f".repeat(bw - 2)}r`),
        `L${"F".repeat(gap - 2)}EGS${"F".repeat(bw - gap - 3)}R`
    ];
    // The block's second tile row holds the near wall, so the first is the last row a walker can use.
    const floorBottom = h - 2;
    const taken = new Set<number>();
    const key = (x: number, y: number) => y * w + x;
    const objects: PlacedObject[] = [];
    const place = (id: "window" | "shelf" | "counter" | "table" | "rug", x: number, y: number, wide: number, tall: number) => {
        for (let dy = 0; dy < tall; dy += 1) for (let dx = 0; dx < wide; dx += 1) if (taken.has(key(x + dx, y + dy))) return false;
        for (let dy = 0; dy < tall; dy += 1) for (let dx = 0; dx < wide; dx += 1) taken.add(key(x + dx, y + dy));
        objects.push({ id, x, y });
        return true;
    };

    // Windows in the far wall, with a tile of wall between them.
    for (let x = 3; x < w - 3; x += 2) if (next() < 0.55) place("window", x, 1, 1, 1);
    // Shelves along the far wall, two tiles tall, on the floor behind: the first row of floor under the wall and the next.
    for (let x = 1; x < w - 1; x += 1) if (next() < 0.3) place("shelf", x, 2, 1, 2);
    // Counters and tables in the next row, with a tile or more between them, only where the room is deep enough to walk past.
    if (bh >= 5) for (let x = 2; x < w - 3; x += 1) if (next() < 0.25 && place(next() < 0.5 ? "counter" : "table", x, 4, 2, 1)) x += 2;
    // A rug, on the ground, in the open middle.
    const rugY = between(next, Math.min(floorBottom - 2, bh >= 5 ? 5 : 4), floorBottom - 2);
    place("rug", between(next, 2, w - 4), rugY, 2, 2);

    const start = { x: gap * 2, y: floorBottom };
    const map = clearPockets((list) => defineMap(houseTileset, rows, list), objects, start);
    return { map, start, kind: "house" };
}

/**
 * Objects can close off a patch of floor or grass. While there is open ground the walker cannot reach, take away a solid object that
 * stands between it and the ground the walker can reach, and make the map again, so the map handed back has no such patch (except one
 * shut in by water or a building, which no object stands in).
 */
function clearPockets(make: (objects: PlacedObject[]) => TileMap, objects: PlacedObject[], start: { x: number; y: number }): TileMap {
    let map = make(objects);
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    // Each round takes one object away, so the loop ends: it cannot run more rounds than there are objects.
    for (let round = 0, rounds = objects.length; round <= rounds; round += 1) {
        const seen = reachable(map, start);
        const free = (x: number, y: number) => queryCell(map, x, y)?.solid === false;
        // First an object that touches both the shut-in ground and the ground the walker can reach; if two objects together shut it in, one that touches the shut-in ground.
        const touches = (o: PlacedObject, reached: boolean | undefined) => {
            const { width, height } = objectInfoOf(o.id, o.params);
            let shut = false;
            let open = false;
            for (let dy = 0; dy < height; dy += 1) for (let dx = 0; dx < width; dx += 1) if (queryCell(map, o.x + dx, o.y + dy)?.solid) for (const [ax, ay] of around) {
                const x = o.x + dx + ax;
                const y = o.y + dy + ay;
                if (free(x, y) && !seen.has(`${x},${y}`)) shut = true;
                if (seen.has(`${x},${y}`)) open = true;
            }
            return shut && (reached === undefined || open);
        };
        let at = objects.findIndex((o) => touches(o, true));
        if (at < 0) at = objects.findIndex((o) => touches(o, undefined));
        if (at < 0) break;
        objects.splice(at, 1);
        map = make(objects);
    }
    return map;
}

/** Whether some open ground cannot be reached from `start`. */
function hasPockets(map: TileMap, start: { x: number; y: number }): boolean {
    const { width, height } = mapTileSize(map);
    let open = 0;
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (queryCell(map, x, y)?.solid === false) open += 1;
    return reachable(map, start).size < open;
}

// ---- the whole generator ----------------------------------------------------------------------------------------------------------------

/** Makes the world a set of settings stands for, or `undefined` when the name has nothing in it. */
export function generateWorld(settings: WorldSettings): GeneratedWorld | undefined {
    const seed = seedFromName(settings.name);
    if (seed === undefined || !worldKinds.includes(settings.kind) || !worldSizes.includes(settings.size)) return undefined;
    const next = random(seed);
    return settings.kind === "town" ? makeTown(next, settings.size) : makeHouse(next, settings.size);
}

/** The tiles a walker standing on `start` can reach by walking, one tile at a time, up, down, left or right, over free ground. */
export function reachable(map: TileMap, start: { x: number; y: number }): Set<string> {
    const seen = new Set<string>();
    const free = (x: number, y: number) => {
        const cell = queryCell(map, x, y);
        return cell !== undefined && !cell.solid;
    };
    if (!free(start.x, start.y)) return seen;
    const queue = [[start.x, start.y]] as [number, number][];
    seen.add(`${start.x},${start.y}`);
    while (queue.length) {
        const [x, y] = queue.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const k = `${x + dx},${y + dy}`;
            if (!seen.has(k) && free(x + dx, y + dy)) {
                seen.add(k);
                queue.push([x + dx, y + dy]);
            }
        }
    }
    return seen;
}

// ---- the address -------------------------------------------------------------------------------------------------------------------------

/** The query that makes a generated world again: `world=amber-fox-lantern&kind=town&span=medium`. */
export function worldQuery(settings: WorldSettings): Record<"world" | "kind" | "span", string> {
    return { world: cleanName(settings.name), kind: settings.kind, span: settings.size };
}

/**
 * Reads `worldQuery` back. The name must already be in its clean form (lower-case letters and digits with single hyphens, up to 40
 * characters), and a kind or size that is given must be one of the known choices; anything else gives `undefined`, never a guess, so a
 * bad link shows the default map. A missing kind or size takes its default.
 */
export function worldFromQuery(query: URLSearchParams): WorldSettings | undefined {
    const raw = query.get("world");
    if (raw === null || raw.length > 40 || raw !== cleanName(raw) || seedFromName(raw) === undefined) return undefined;
    const kind = query.get("kind") ?? defaultKind;
    const size = query.get("span") ?? defaultSize;
    if (!(worldKinds as readonly string[]).includes(kind) || !(worldSizes as readonly string[]).includes(size)) return undefined;
    return { name: raw, kind: kind as WorldKind, size: size as WorldSize };
}

// ---- the code ----------------------------------------------------------------------------------------------------------------------------

const literal = (value: unknown): string => {
    if (Array.isArray(value) && value.length === 0) return "[]";
    if (Array.isArray(value)) return `[${value.map(literal).join(", ")}]`;
    if (value && typeof value === "object") return Object.keys(value).length === 0 ? "{}" : `{ ${Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${literal(v)}`).join(", ")} }`;
    return JSON.stringify(value);
};

/** The code for a generated map: what a game would write to get the same one, and the tile a walker can start on. */
export function worldCode(world: GeneratedWorld): string {
    const { map } = world;
    const tileset = world.kind === "town" ? "townTileset" : "houseTileset";
    const lines = (items: readonly unknown[]) => items.map((item) => `  ${literal(item)}`).join(",\n");
    const list = (items: readonly unknown[]) => (items.length ? `[\n${lines(items)}\n]` : "[]");
    const parts = [`[\n${map.rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]`, list(map.objects)];
    if (map.buildings.length) parts.push(list(map.buildings.map(({ config, x, y }) => ({ config: Object.fromEntries(Object.entries(config ?? {}).filter(([k, v]) => v !== (defaultBuildingConfig as Record<string, unknown>)[k])), x, y }))));
    return `import { defineMap, ${tileset} } from "@ragtechdev/pixel-sprites";

const map = defineMap(${tileset}, ${parts.join(", ")});

// A walker can start on tile (${world.start.x}, ${world.start.y}).`;
}
