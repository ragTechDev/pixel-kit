import { buildingBox, defineMap, houseTileset, townTileset, type BuildingConfig, type ObjectDamage, type ObjectId, type PlacedObject, type Vegetable } from "@ragtechdev/pixel-sprites";

const at = (id: ObjectId, ...spots: [number, number][]): PlacedObject[] => spots.map(([x, y]) => ({ id, x, y }));

// An orchard of fruit trees at every stage, in the corner behind the house. Each is 2 by 3 tiles and blocks only its foot.
const orchard: PlacedObject[] = [
    { id: "fruit_tree", x: 0, y: 0, stage: "mature", bearing: "fruit", crop: "apple" },
    { id: "fruit_tree", x: 2, y: 0, stage: "mature", bearing: "flowers", crop: "cherry" },
    { id: "fruit_tree", x: 0, y: 3, stage: "mature", bearing: "fruit", crop: "orange", count: 5 },
    { id: "fruit_tree", x: 2, y: 3, stage: "young", crop: "pear" }
];

// A field beside the path. Its top rows are the soil stages (untilled, seeded, sprouting, as tiles), and the tilled rows below carry a
// vegetable each, as objects (a tomato or corn plant shows a `count` of what it carries, and the orange tree above too): the root vegetables show only their tops. A crop blocks only its base, so a character walks behind the leaves,
// and the empty tile at (3,12) is a way through between the tomatoes and the corn.
const crop = (veg: Vegetable, x: number, y: number, count?: number): PlacedObject => ({ id: `crop_${veg}`, x, y, ...(count === undefined ? {} : { count }) });
const field: PlacedObject[] = [
    ...(["carrot", "radish", "turnip", "beet", "cabbage", "pumpkin"] as const).map((veg, i) => crop(veg, i, 10)),
    crop("carrot", 0, 12), crop("tomato", 1, 12, 3), crop("tomato", 2, 12), crop("corn", 4, 12, 2), crop("corn", 5, 12)
];

// A pen for the hens to the right of the house (tiles x 12 to 19, y 2 to 5), with 6 by 2 tiles of grass inside, the right-hand 2 by 2 of it taken by the hen house. The top and bottom are fence seen
// from the front, the two ends are fence seen from its end (at an angle), a corner joins each pair, and the bottom has a gap at x 15 for a gate.
const pen: [number, number][] = [];
// The hen house stands in the top fence at the right-hand end (x 17 and 18), so the fence is only there to its left.
for (let x = 13; x <= 16; x += 1) pen.push([x, 2]);
for (let x = 13; x <= 18; x += 1) if (x !== 15) pen.push([x, 5]);
const penEnds: [number, number][] = [[12, 3], [12, 4], [19, 3], [19, 4]];

// A second pen, for the cows and the sheep, which goes all the way round the barn (tiles x 20 to 27, y 1 to 16): the fence runs up the barn's west side and across behind it, and the
// barn's east wall is the edge of the map, so the barn is inside the pen and its door opens onto the grass the animals graze. The way in is a gap two tiles wide in the west fence, at
// y 12 and 13, which faces the grocer across the grass.
const cowPen: [number, number][] = [];
for (let x = 21; x <= 26; x += 1) cowPen.push([x, 1], [x, 16]);
const cowPenEnds: [number, number][] = [];
for (let y = 2; y <= 15; y += 1) if (y !== 12 && y !== 13) cowPenEnds.push([20, y]);
for (let y = 8; y <= 15; y += 1) cowPenEnds.push([27, y]);

// Terrain is one character per 2x2-tile block. Objects are placed in tile coordinates on top and shaded automatically.
export const townMap = defineMap(townTileset, [
    "gggggggggggggg",
    "gggggggggggggg",
    "gggggggggggggg",
    "gggpggggttgggg",
    "uxypgggggtgggg",
    "vvvpgggggtgggg",
    "vvvpHHHIgtgggg",
    "gggpsssssggggg",
    "gggpwwwwwggggg"
], [
    ...at("tree", [15, 0], [19, 0], [16, 10]),
    ...at("fence", ...pen, ...cowPen),
    ...at("fence_side", ...penEnds, ...cowPenEnds),
    // The hen house, set back so its base is on the top fence line, at the end of the hens' pen: its ramp comes down onto the grass at (288, 47), which the hens walk up to go in.
    ...at("chicken_coop", [17, 1]),
    // A trough at the east end of the pen, where the cows and the sheep go to drink.
    ...at("water_trough", [25, 12]),
    ...at("fence_corner_nw", [12, 2]),
    ...at("fence_corner_ne", [19, 2]),
    ...at("fence_corner_sw", [12, 5]),
    ...at("fence_corner_se", [19, 5]),
    ...at("fence_corner_nw", [20, 1]),
    ...at("fence_corner_ne", [27, 1]),
    ...at("fence_corner_sw", [20, 16]),
    ...at("fence_corner_se", [27, 16]),
    ...at("flower", [2, 7], [19, 2]),
    ...orchard,
    ...field
// The buildings: their walls and roof are solid and the tile at the foot of each door is the way in. The house is in the middle,
// and a brick shop stands on the right. A beige path of pavement runs from the dirt path along the front of the shop to its door.
], [
    { config: { width: 8, roof: "gable", roofMaterial: "ceramic", windows: 2, chimney: "right" }, x: 4, y: 1 },
    // A barn at the east end, red with a gambrel roof and a big white door, inside the pen.
    { config: { width: 7, roof: "gambrel", wall: "clapboard", wallColor: "red", roofMaterial: "wood", roofColor: "grey", windows: 0, chimney: "none", door: "centre", doorColor: "white", depth: "medium" }, x: 21, y: 2 },
    { config: { width: 6, roof: "gable", wall: "brick", roofMaterial: "shingle", windows: 2, chimney: "left", doorColor: "red" }, x: 10, y: 8 }
]);

// A room: the far wall face on, thin side walls seen from above, a near wall seen a little from the front, and a gap in it for the way out.
export const houseMap = defineMap(houseTileset, [
    "hhhhhhhh",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "lffffffr",
    "LFEGSFFR"
], [
    ...at("window", [3, 1], [11, 1]),
    ...at("bookshelf", [1, 2], [2, 2], [13, 2], [14, 2]),
    ...at("counter", [5, 4], [7, 4], [9, 4]),
    ...at("rug", [7, 7])
]);

// A street of buildings: each is drawn from fixed choices and placed in tile coordinates like an object.
export const streetMap = defineMap(townTileset, [
    "gggggggggggggg",
    "gggggggggggggg",
    "gggggggggggggg",
    "gggggggggggggg",
    "gggggggggggggg",
    "gggggggggggggg",
    "pppppppppppppp",
    "pppppppppppppp"
], [
    ...at("tree", [9, 10], [1, 3], [20, 4]),
    ...at("flower", [18, 11], [19, 10], [27, 9], [20, 10])
], [
    { config: { width: 6, roof: "hipFlat", depth: "long", roofMaterial: "ceramic", doorColor: "red", chimney: "right" }, x: 3, y: 5 },
    { config: { width: 7, storeys: 2, roof: "gable", pitch: "steep", depth: "medium", wall: "brick", roofMaterial: "wood", windowStyle: "shuttered", doorColor: "teal", door: "left", props: "barrels" }, x: 10, y: 3 },
    { config: { width: 5, roof: "flat", rooftop: "boxes", wall: "brick", wallColor: "yellow", roofColor: "grey", doorStyle: "arched", windowStyle: "arched", props: "planters", porch: "deck" }, x: 22, y: 6 }
]);

// A street after a war: scorched ground and rubble, a cracked road and pavement, buildings that are half or all gone, and burnt trees.
// Show it in the ash palette. Each building stands with its foot on the row above the pavement.
const hurt = (id: ObjectId, damage: ObjectDamage, ...spots: [number, number][]): PlacedObject[] => spots.map(([x, y]) => ({ id, x, y, damage }));
const onStreet = (config: BuildingConfig, x: number) => ({ config, x, y: 10 - buildingBox(config).height });

export const ruinsMap = defineMap(townTileset, [
    "NNNNNNNNNNNNNN",
    "NNOQNNNNNQOQNN",
    "NNNNNNNNNNNNNN",
    "NQNNNNNNNNNNQN",
    "NNNNNNNOQNNNNN",
    "LLLLLLLLLLLLLL",
    "JJMJJJMJJJJMJJ",
    "KKKKKKKKKKKKKK"
], [
    ...hurt("tree", "ruin", [1, 2], [27, 7]),
    ...hurt("tree", "half", [13, 1]),
    ...hurt("fence", "ruin", [18, 8], [19, 8]),
    ...hurt("fence", "half", [8, 8]),
    ...hurt("flower", "ruin", [8, 3], [24, 2])
], [
    onStreet({ width: 6, roof: "hipFlat", wall: "brick", damage: "half" }, 2),
    onStreet({ width: 7, storeys: 2, roof: "gable", wall: "stone", damage: "ruin" }, 10),
    onStreet({ width: 5, roof: "flat", wall: "clapboard", damage: "half" }, 21)
]);

export const worlds = { Town: townMap, House: houseMap, Street: streetMap, Ruins: ruinsMap } as const;
export type WorldName = keyof typeof worlds;

/** A small town that fits in a card: a house, a path, a tree and some flowers (160x96 px). */
export const miniTown = defineMap(townTileset, [
    "ggggg",
    "ggggg",
    "ggpgg"
], [
    ...at("tree", [0, 2]),
    ...at("flower", [8, 4])
], [{ config: { width: 5, roof: "gable", roofMaterial: "ceramic", windows: 2 }, x: 2, y: 0 }]);
