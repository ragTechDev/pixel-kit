import type { IconId, ObjectId, TileId } from "@ragtechdev/pixel-sprites";

export const idLabel = (id: string) => id.replaceAll("_", " ");

/** Ground a war has been over, kept together so it is easy to find. */
/** The stages of working a field, in order. */
const farmTiles = new Set<string>(["untilled", "tilled", "seeded", "sprouting"]);

const damagedTiles = new Set<string>(["cracked_road", "cracked_pavement", "scorched_earth", "rubble", "broken_floor"]);

const japaneseTiles = new Set<string>(["tatami", "hallway_floor", "genkan_stone", "shoji_wall", "fusuma_wall"]);

/** Tiles come in families (a nine-patch roof, pavement, wall); everything else is plain terrain. */
export function tileGroup(id: TileId): string {
    if (japaneseTiles.has(id)) return "Japanese house";
    if (id.startsWith("roof")) return "Roofs";
    if (id.startsWith("beige_pavement")) return "Pavement";
    if (id.startsWith("wall")) return "Walls";
    if (farmTiles.has(id)) return "Farmland";
    if (damagedTiles.has(id)) return "Damaged";
    return "Terrain";
}
export const tileGroups = ["Terrain", "Pavement", "Roofs", "Walls", "Farmland", "Damaged", "Japanese house"] as const;

/** The names of the species of each plant family, for its choices. */
const speciesNames: Record<string, string> = {
    norfolk_pine: "Norfolk Island pine", cypress: "Evergreen cypress", thuja: "Chinese thuja", monterey_cypress: "Monterey cypress", date_palm: "Date palm", fan_palm: "California fan palm", spanish_dagger: "Spanish dagger",
    dracaena: "Dracaena", oleander: "Oleander", num_num: "Num-num", hibiscus: "Hibiscus", wintersweet: "Wintersweet", plumeria: "Singapore graveyard flower", reeds: "Reeds", acacia: "Acacia", royal_poinciana: "Royal poinciana", lebbeck: "Lebbeck",
    weeping_wattle: "Weeping wattle", coral_tree: "Coral tree", camel_foot: "Camel's foot tree", rosewood: "Rosewood", prickly_pear: "Prickly pear", columnar_cactus: "Columnar cactus", barrel_cactus: "Barrel cactus", cactus_cluster: "Cactus cluster"
};

/** What a choice of an object is called: a species by its name, anything else by its value. */
export const valueLabel = (value: string) => speciesNames[value] ?? value.replaceAll("_", " ");
/** What a parameter is called. */
export const paramLabel = (name: string) => name.replaceAll("_", " ");

export const objectLabel: Record<ObjectId, string> = {
    rug: "Rug", mattress: "Mattress", stool: "Stool", camp_table: "Camp table", prayer_mat: "Prayer mat", brick_stove: "Brick stove", cooking_pot: "Cooking pot", teapot: "Teapot", cup: "Cup", bowl: "Bowl", plate: "Plate", tray: "Tray", bread: "Bread", burger: "Burger", pizza: "Pizza", noodles: "Noodles", salad: "Salad", cake: "Cake",
    pail: "Pail", water_jug: "Water jug", gas_cylinder: "Gas cylinder", jerrycan: "Jerrycan", lantern: "Lantern", sack: "Sack", washing_tub: "Washing tub", clothesline: "Clothes line", laundry: "Washing",
    shelf: "Shelf", desk: "Desk", crate: "Crate", laptop: "Laptop", tools: "Hand tools", circuit_board: "Circuit board", jar: "Jar", can: "Can", packet: "Packet", palm: "Palm", conifer: "Conifer", shade_tree: "Shade tree", shrub: "Shrub", succulent: "Succulent", cactus: "Cactus",
    tree: "Tree", fruit_tree: "Fruit tree", fence: "Fence", fence_side: "Fence (side)", fence_corner_nw: "Fence corner (top left)", fence_corner_ne: "Fence corner (top right)", fence_corner_sw: "Fence corner (bottom left)", fence_corner_se: "Fence corner (bottom right)", door: "Door", window: "Window",
    counter: "Counter", flower: "Flowers",
    futon: "Futon", zabuton: "Zabuton (floor cushion)", chabudai: "Chabudai (low table)", kotatsu: "Kotatsu", tansu: "Tansu (chest)", tokonoma: "Tokonoma (scroll and vase)", paper_lantern: "Paper lantern",
    table: "Table", chair: "Chair", stove: "Stove", sink: "Sink", fridge: "Fridge", cash_register: "Cash register", chalkboard: "Chalkboard", chicken_coop: "Chicken coop", water_trough: "Water trough",
    crop_carrot: "Carrot plant", crop_radish: "Radish plant", crop_turnip: "Turnip plant", crop_beet: "Beet plant", crop_cabbage: "Cabbage plant", crop_pumpkin: "Pumpkin plant", crop_tomato: "Tomato plant", crop_corn: "Corn plant",
    veg_carrot: "Carrot", veg_radish: "Radish", veg_turnip: "Turnip", veg_beet: "Beet", veg_cabbage: "Cabbage", veg_pumpkin: "Pumpkin", veg_tomato: "Tomato", veg_corn: "Corn",
    fruit_apple: "Apple", fruit_cherry: "Cherries", fruit_peach: "Peach", fruit_pear: "Pear", fruit_orange: "Orange", fruit_lemon: "Lemon", fruit_olive: "Olive",
    solar_panel: "Solar panel", solar_panel_hub: "Solar panel array", battery: "Battery", rain_barrel: "Rain barrel", solar_still: "Solar still", brick_stack: "Brick stack", rock: "Stone", stick: "Plank or iron bar", rock_pile: "Pile of rubble", rock_heap: "Heap of stones", market_table: "Market table", kettle: "Kettle", wall_shelf: "Wall shelf", workbench: "Workbench", box: "Box", olive_stump: "Olive stump", book: "Book", keyboard: "Keyboard", 
};
/**
 * The objects library is grouped the way someone building a game world looks for things: what they are for, not how they are drawn. Every group
 * holds standalone items; putting a pot on a stove or a mattress on a rug is the game's job, and the examples in each item's details show how.
 */
export const objectGroups = ["furniture", "shop", "kitchen", "food", "camp", "structures", "plants", "farm", "workshop", "ruins"] as const;
export type ObjectGroup = (typeof objectGroups)[number];
const objectGroupLabels: Record<ObjectGroup, string> = {
    furniture: "Furniture & soft furnishings", shop: "Shop & storage", kitchen: "Kitchen & tableware", food: "Food", camp: "Camp & household supplies", structures: "Doors, windows & fences", plants: "Trees, shrubs & cacti",
    farm: "Crops & produce", workshop: "Workshop, power & tech", ruins: "Ruins & rubble"
};
export const objectGroupLabel = (g: string) => objectGroupLabels[g as ObjectGroup] ?? g;
const groups: Record<ObjectGroup, readonly string[]> = {
    furniture: ["rug", "mattress", "stool", "camp_table", "prayer_mat", "table", "chair", "desk", "wall_shelf", "counter", "chalkboard", "sink", "fridge", "stove", "workbench", "futon", "zabuton", "chabudai", "kotatsu", "tansu", "tokonoma", "paper_lantern"],
    shop: ["shelf", "crate", "market_table", "cash_register", "box", "jar", "can", "packet"],
    kitchen: ["brick_stove", "cooking_pot", "teapot", "cup", "bowl", "plate", "tray", "kettle"],
    food: ["burger", "pizza", "noodles", "salad", "cake", "bread"],
    camp: ["pail", "water_jug", "gas_cylinder", "jerrycan", "lantern", "sack", "washing_tub", "clothesline", "laundry", "rain_barrel", "solar_still"],
    structures: ["door", "window", "fence", "fence_side", "fence_corner_nw", "fence_corner_ne", "fence_corner_sw", "fence_corner_se", "chicken_coop", "water_trough"],
    plants: ["tree", "fruit_tree", "flower", "palm", "conifer", "shade_tree", "shrub", "succulent", "cactus"],
    farm: [],
    workshop: ["solar_panel", "solar_panel_hub", "battery", "laptop", "keyboard", "book", "tools", "circuit_board"],
    ruins: ["rock", "stick", "rock_pile", "rock_heap", "brick_stack", "olive_stump"]
};
const groupOf = new Map<string, ObjectGroup>(objectGroups.flatMap((g) => groups[g].map((id) => [id, g] as const)));
export function objectGroup(id: ObjectId): ObjectGroup {
    if (id.startsWith("crop_") || id.startsWith("veg_") || (id.startsWith("fruit_") && id !== "fruit_tree")) return "farm";
    return groupOf.get(id) ?? "furniture";
}

export const categoryLabel = (c: string) => c.replaceAll("-", " & ");
export type { IconId };
