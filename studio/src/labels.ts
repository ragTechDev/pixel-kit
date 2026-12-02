import type { IconId, ObjectId, TileId } from "@ragtechdev/pixel-sprites";

export const idLabel = (id: string) => id.replaceAll("_", " ");

/** Ground a war has been over, kept together so it is easy to find. */
/** The stages of working a field, in order. */
const farmTiles = new Set<string>(["untilled", "tilled", "seeded", "sprouting"]);

const damagedTiles = new Set<string>(["cracked_road", "cracked_pavement", "scorched_earth", "rubble", "broken_floor"]);

/** Tiles come in families (a nine-patch roof, pavement, wall); everything else is plain terrain. */
export function tileGroup(id: TileId): string {
    if (id.startsWith("roof")) return "Roofs";
    if (id.startsWith("beige_pavement")) return "Pavement";
    if (id.startsWith("wall")) return "Walls";
    if (farmTiles.has(id)) return "Farmland";
    if (damagedTiles.has(id)) return "Damaged";
    return "Terrain";
}
export const tileGroups = ["Terrain", "Pavement", "Roofs", "Walls", "Farmland", "Damaged"] as const;

export const objectLabel: Record<ObjectId, string> = {
    tree: "Tree", fruit_tree: "Fruit tree", fence: "Fence", fence_side: "Fence (side)", fence_corner_nw: "Fence corner (top left)", fence_corner_ne: "Fence corner (top right)", fence_corner_sw: "Fence corner (bottom left)", fence_corner_se: "Fence corner (bottom right)", door: "Door", window: "Window",
    counter: "Counter", bookshelf: "Bookshelf", rug: "Rug", flower: "Flowers",
    table: "Table", chair: "Chair", stove: "Stove", sink: "Sink", fridge: "Fridge", cash_register: "Cash register", grocery_shelf: "Grocery shelf", produce_crate: "Produce crate", chalkboard: "Chalkboard", chicken_coop: "Chicken coop", water_trough: "Water trough",
    crop_carrot: "Carrot plant", crop_radish: "Radish plant", crop_turnip: "Turnip plant", crop_beet: "Beet plant", crop_cabbage: "Cabbage plant", crop_pumpkin: "Pumpkin plant", crop_tomato: "Tomato plant", crop_corn: "Corn plant",
    veg_carrot: "Carrot", veg_radish: "Radish", veg_turnip: "Turnip", veg_beet: "Beet", veg_cabbage: "Cabbage", veg_pumpkin: "Pumpkin", veg_tomato: "Tomato", veg_corn: "Corn",
    fruit_apple: "Apple", fruit_cherry: "Cherries", fruit_peach: "Peach", fruit_pear: "Pear", fruit_orange: "Orange", fruit_lemon: "Lemon", fruit_olive: "Olive",
    solar_panel: "Solar panel", solar_panel_hub: "Solar panel array", battery: "Battery", rain_barrel: "Rain barrel", solar_still: "Solar still", brick_stack: "Brick stack", rock: "Stone", stick: "Plank or iron bar", rock_pile: "Pile of rubble", rock_heap: "Heap of stones", market_table: "Market table", kettle: "Kettle", wall_shelf: "Wall shelf", workbench: "Workbench", box: "Box", olive_stump: "Olive stump", book: "Book", keyboard: "Keyboard", laptop: "Laptop", laptop_off: "Laptop (off)", desk_laptop: "Desk with laptop",
    plate_burger: "Burger", plate_pizza: "Pizza", plate_noodles: "Noodles", plate_salad: "Salad", plate_cake: "Cake", plate_empty: "Empty plate"
};
/** The objects library is grouped by what an object is for, not by how it is drawn. */
const workshopIds = new Set<string>(["solar_panel", "solar_panel_hub", "battery", "rain_barrel", "solar_still", "brick_stack", "market_table", "kettle", "wall_shelf", "workbench", "box", "olive_stump", "book", "keyboard", "laptop", "laptop_off", "desk_laptop", "rock", "stick", "rock_pile", "rock_heap"]);
export const objectGroups = ["home", "workshop", "plants", "crops", "produce", "meals"] as const;
export type ObjectGroup = (typeof objectGroups)[number];
const objectGroupLabels: Record<ObjectGroup, string> = { home: "Home & town", workshop: "Workshop & off-grid", plants: "Trees & flowers", crops: "Crops in a field", produce: "Picked produce", meals: "Plates of food" };
export const objectGroupLabel = (g: string) => objectGroupLabels[g as ObjectGroup] ?? g;
export function objectGroup(id: ObjectId): ObjectGroup {
    if (workshopIds.has(id)) return "workshop";
    if (id.startsWith("crop_")) return "crops";
    if (id.startsWith("plate_")) return "meals";
    if (id.startsWith("veg_") || (id.startsWith("fruit_") && id !== "fruit_tree")) return "produce";
    if (id === "tree" || id === "fruit_tree" || id === "flower") return "plants";
    return "home";
}

export const categoryLabel = (c: string) => c.replaceAll("-", " & ");
export type { IconId };
