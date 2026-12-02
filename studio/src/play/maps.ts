import { defineMap, dogBreeds, duckBreeds, houseTileset, queryCell, townTileset, randomAvatar, TILE_SIZE, type AnimalConfig, type AvatarConfig, type ObjectId, type PlacedObject, type TileMap } from "@ragtechdev/pixel-sprites";
import type { Direction } from "@ragtechdev/pixel-engine";
import { townMap } from "../worlds";

const at = (id: ObjectId, ...spots: [number, number][]): PlacedObject[] => spots.map(([x, y]) => ({ id, x, y }));

/** The inside of the restaurant. A kitchen along the back wall, with a counter between it and the dining room. The far wall is seen face on, the side walls from above and the near wall at an angle, with a gap in it for the way out. */
export const restaurantMap = defineMap(houseTileset, [
    "hhhhhhhh",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "LFEGSFFR"
], [
    ...at("window", [3, 1], [12, 1]),
    ...at("chalkboard", [6, 1], [9, 1]),
    // The kitchen: a fridge, then stoves and a sink along the wall, and a counter to prepare on.
    ...at("fridge", [1, 2]),
    ...at("stove", [4, 2], [6, 2]),
    ...at("sink", [5, 2]),
    ...at("counter", [8, 2]),
    // The pass between the kitchen and the dining room, with the till at the end and a gap before it to step through. The kitchen is open at the right.
    ...at("counter", [1, 4], [3, 4], [5, 4], [7, 4]),
    ...at("cash_register", [10, 4]),
    // Four tables, each with a chair at either end.
    ...at("table", [2, 6], [11, 6], [2, 8], [11, 8]),
    ...at("chair", [1, 6], [4, 6], [10, 6], [13, 6], [1, 8], [4, 8], [10, 8], [13, 8]),
    ...at("rug", [7, 7])
]);

/** The inside of the grocer's: shelves and fridges along the back, a till behind a counter, and crates and shelves of goods to walk between. */
export const grocerMap = defineMap(houseTileset, [
    "hhhhhhhh",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "LFEGSFFR"
], [
    ...at("window", [3, 1], [12, 1]),
    ...at("chalkboard", [7, 1]),
    ...at("grocery_shelf", [1, 2], [2, 2], [3, 2], [12, 2], [13, 2], [14, 2]),
    ...at("fridge", [5, 2], [9, 2]),
    // The checkout: a row of open floor runs between it and the fridges, so the shopkeeper's side can be walked, and there is a gap at the right end to step through.
    ...at("counter", [5, 5]),
    ...at("cash_register", [7, 5]),
    ...at("produce_crate", [2, 6], [3, 6], [4, 6], [11, 6], [12, 6], [13, 6]),
    ...at("grocery_shelf", [2, 8], [3, 8], [12, 8], [13, 8]),
    ...at("rug", [7, 7])
]);

/** Whether the pixel at (x, y) is water: a water tile, or the water part of a shore tile (from the pixel row down that the tileset says blocks, which is also where the hero cannot go). */
const waterAt = (map: TileMap, x: number, y: number): boolean => {
    const cell = queryCell(map, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));
    if (!cell) return false;
    const from = townTileset.solidFrom.get(cell.tile);
    return cell.water || (from !== undefined && y % TILE_SIZE >= from);
};

export type PlaceId = "town" | "restaurant" | "grocer";

export interface Spawn {
    /** Tile coordinates. */
    readonly x: number;
    readonly y: number;
    readonly facing: Direction;
}

/** A door: stepping onto the tile at (x, y) leads to another place. */
export interface Exit {
    readonly x: number;
    readonly y: number;
    readonly to: PlaceId;
    /** Where the hero appears on the other side, when it is not that place's usual arrival: the town has two doors in. */
    readonly spawn?: Spawn;
}

/** A character who stands still, is drawn with the hero and blocks the way. */
export interface Npc {
    readonly x: number;
    readonly y: number;
    readonly look: AvatarConfig;
    /** The tile of the cash register this character serves from, if they take orders: speak to them across it. */
    /** Pixels lower than its tile this character stands, to come right up to something such as the back of a counter. */
    readonly dy?: number;
    readonly till?: { readonly x: number; readonly y: number };
}

/** Where animals wander: `area` is the grass they keep to, in tiles, usually inside a fence but open for an animal let loose. */
/** One place to drink at the trough: see `Pen.drink`. */
export interface DrinkSpot {
    readonly x: number;
    /** The line the animal's body is sorted on (it is behind the trough, so this is above the trough's own line), which also puts a drinker nearer to us after one further back. */
    readonly y: number;
    /** The row of the water that the tip of its tongue reaches, whatever the size of its head. The water of the trough is a few rows; below it is the wood of its front. */
    readonly tongue: number;
    readonly facing: "right" | "down";
    readonly blocks?: readonly number[];
}

export interface Pen {
    readonly area: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
    /**
     * Water the animals of this pen go to drink from, and where each stands. The animals stand behind the trough, so its front is drawn over their legs and their heads dip over it. A
     * place with `facing: "right"` is for one drinking in profile, with the tip of its muzzle at `x` (the water's edge); one with `facing: "down"` is for one facing us, with the middle
     * of its picture at `x`. `tongue` is the row of the water the tip of the tongue reaches, so a drinker of any size touches the water and no more, and `y` the line the body is sorted on, behind the trough. A place may `block` others, which is where its animal would be in their way. `left` is where the trough starts, and
     * `over` the line it is sorted on, so a drinking animal's head is drawn over it.
     */
    readonly drink?: { readonly spots: readonly DrinkSpot[]; readonly left: number; readonly over: number };
    /**
     * A hen house the hens of this pen go in and out of, now and then. `foot` is where a hen stands (her feet, in pixels) at the bottom of its ramp, and `door` where she stands at the
     * top of it, at the hole she goes in by and comes out of.
     */
    readonly coop?: { readonly foot: { readonly x: number; readonly y: number }; readonly door: { readonly x: number; readonly y: number } };
    /** Whether the pixel at (x, y) is water, for animals that swim: a duck on it floats, with its legs under the water, and one that is not walks. */
    readonly water?: (x: number, y: number) => boolean;
    readonly animals: readonly AnimalConfig[];
}

export interface Place {
    readonly id: PlaceId;
    readonly map: TileMap;
    readonly npcs: readonly Npc[];
    /** Animals that walk about inside a fence. They are scenery: the hero cannot get in. */
    readonly pens?: readonly Pen[];
    /** Where the hero appears when arriving through a door. */
    readonly arrive: Spawn;
    readonly exits: readonly Exit[];
}

/** The hero and the characters get a new random look each time the page loads. */
export const heroLook: AvatarConfig = randomAvatar();

export const places: Record<PlaceId, Place> = {
    town: {
        id: "town",
        map: townMap,
        npcs: [{ x: 9, y: 8, look: randomAvatar() }],
        // Two groups of animals. The hens keep to the left half of the fenced run beside the house (the hen house takes the right
        // half); the cow, the sheep, a calf and a lamb share a pen that goes round the barn. Areas are in tiles.
        pens: [
            { area: { x: 13, y: 3, width: 4, height: 2 }, animals: [{ species: "chicken", coat: "golden", comb: "tall", wattle: "long", tail: "sickle", tailPlumage: "green" }, { species: "chicken", coat: "white", comb: "short", wattle: "short", combShade: "pale" }, { species: "chicken", coat: "brown", comb: "medium", wattle: "medium" }, { species: "chicken", coat: "brown", chickenStage: "juvenile", comb: "short", wattle: "short" }, { species: "chicken", coat: "golden", chickenStage: "juvenile", tail: "normal" }, { species: "chicken", coat: "golden", chickenStage: "chick" }, { species: "chicken", coat: "black", chickenStage: "chick" }], coop: { foot: { x: 288, y: 49 }, door: { x: 288, y: 43 } } },
            { area: { x: 21, y: 8, width: 4, height: 8 }, drink: {
                // Two places behind the trough, facing us, the second a little further back; or one in profile at its west end, which takes both of their room.
                spots: [{ x: 408, y: 207, tongue: 201, facing: "down" }, { x: 420, y: 199, tongue: 199, facing: "down" }, { x: 416, y: 203, tongue: 201, facing: "right", blocks: [0, 1] }],
                left: 400,
                over: 208
            }, animals: [{ species: "cow", coat: "brown", spots: "some", spotSeed: 3 }, { species: "sheep", coat: "white" }, { species: "cow", coat: "brown", spots: "some", spotSeed: 9, stage: "calf" }, { species: "sheep", coat: "white", sheepStage: "lamb" }] },
            // A dog and its puppy, let loose with no fence: they roam the open ground in front of the house and the pens (tiles x 0 to 19, y 6 to 7), where the grass and the path meet.
            { area: { x: 0, y: 6, width: 20, height: 2 }, animals: [dogBreeds.goldenRetriever, { ...dogBreeds.goldenRetriever, dogStage: "puppy" }] },
            // The ducks: along the bottom of the town, where the grass, the path and the sand run down to the water (tiles x 0 to 19, y 14 to 17). They walk on the land and swim on the water.
            { area: { x: 0, y: 14, width: 20, height: 4 }, water: (x, y) => waterAt(townMap, x, y), animals: [{ ...duckBreeds.pekin, spotSeed: 0 }, duckBreeds.mallardDrake, duckBreeds.mallardHen, duckBreeds.muscovy, { ...duckBreeds.pekin, duckStage: "duckling" }, { ...duckBreeds.mallardHen, duckStage: "duckling" }, { ...duckBreeds.mallardDrake, duckStage: "juvenile" }] }
        ],
        arrive: { x: 7, y: 6, facing: "down" },
        exits: [{ x: 7, y: 5, to: "restaurant" }, { x: 12, y: 12, to: "grocer" }]
    },
    restaurant: {
        id: "restaurant",
        map: restaurantMap,
        // The cook at the stoves, a waiter in the dining room, and the cashier behind the till, who takes orders.
        npcs: [{ x: 3, y: 3, look: randomAvatar() }, { x: 8, y: 5, look: randomAvatar() }, { x: 10, y: 3, look: randomAvatar(), dy: 8, till: { x: 10, y: 4 } }],
        arrive: { x: 7, y: 10, facing: "up" },
        // The gap in the near wall, two tiles wide.
        exits: [{ x: 6, y: 11, to: "town" }, { x: 7, y: 11, to: "town" }]
    },
    grocer: {
        id: "grocer",
        map: grocerMap,
        // The grocer, behind the counter.
        npcs: [{ x: 7, y: 3, look: randomAvatar() }],
        arrive: { x: 7, y: 10, facing: "up" },
        // Out of the grocer's to the pavement in front of its door.
        exits: [{ x: 6, y: 11, to: "town", spawn: { x: 12, y: 13, facing: "down" } }, { x: 7, y: 11, to: "town", spawn: { x: 12, y: 13, facing: "down" } }]
    }
};

/** Where the hero starts: on the path, facing the viewer. */
export const start: { place: PlaceId; spawn: Spawn } = { place: "town", spawn: { x: 7, y: 8, facing: "down" } };
