/** Road and pavement tiles (`src/world/masks/tiles`). */
export type RoadTileId = "road" | "beige_pavement" | "brick_pavement" | "cracked_road" | "cracked_pavement";

/** Terrain tiles for towns and interiors (`src/world/masks/tiles`). */
export type TownTileId =
    | "grass" | "tall_grass" | "path" | "sand" | "water" | "shore" | "wall" | "floor" | "sky"
    // Ground that a war has been over: burnt earth, a field of rubble, and a floor broken up.
    | "scorched_earth" | "rubble" | "broken_floor"
    // Farmland, in the order it is worked: wild ground, tilled soil, seeded soil and sprouting seedlings.
    | "untilled" | "tilled" | "seeded" | "sprouting"
    // Roof nine-patch: ridge (top), eave (bottom), rake edges (left, right).
    | "roof_top_left" | "roof_top" | "roof_top_right"
    | "roof_left" | "roof" | "roof_right"
    | "roof_bottom_left" | "roof_bottom" | "roof_bottom_right"
    // Beige pavement edges against grass. The centre is `beige_pavement`.
    | "beige_pavement_top" | "beige_pavement_bottom" | "beige_pavement_left" | "beige_pavement_right"
    | "beige_pavement_top_left" | "beige_pavement_top_right"
    | "beige_pavement_bottom_left" | "beige_pavement_bottom_right"
    // House wall edges. The roof's eave covers the top of a wall.
    | "wall_left" | "wall_right" | "wall_base" | "wall_base_left" | "wall_base_right"
    // The walls of a room seen from inside. The far wall is `wall`; the side walls are seen from above, and the near wall from above and a little in front.
    | "room_wall_left" | "room_wall_right" | "room_wall_front" | "room_wall_front_left" | "room_wall_front_right" | "room_wall_front_end_left" | "room_wall_front_end_right"
    // The rooms of a Japanese house: floors (tatami mats, a wooden hallway, the stone of the entrance hall) and two kinds of far wall (paper-and-lattice shoji, painted fusuma).
    | "tatami" | "hallway_floor" | "genkan_stone" | "shoji_wall" | "fusuma_wall";

export type TileId = RoadTileId | TownTileId;

/** The crops of a fruit tree. */
export type TreeCrop = "apple" | "cherry" | "peach" | "pear" | "orange" | "lemon" | "olive";

/** Picked fruit, one object per crop. */
export type FruitId = `fruit_${TreeCrop}`;

/** The vegetables a game can grow. */
export type Vegetable = "carrot" | "radish" | "turnip" | "beet" | "cabbage" | "pumpkin" | "tomato" | "corn";

/** A vegetable growing in a field, ready to pick. */
export type CropId = `crop_${Vegetable}`;

/** A picked vegetable. */
export type VegId = `veg_${Vegetable}`;

/** The dishes a restaurant serves. */
export type Dish = "burger" | "pizza" | "noodles" | "salad" | "cake";


/** The four corners of a fence that turns, such as a pen's: where the front rails and the end rails meet. */
export type FenceCornerId = `fence_corner_${"nw" | "ne" | "sw" | "se"}`;

/** Things that stand on or sit over the terrain. They are shaded sprites, not tiles. */
/** Furniture and fittings for a kitchen, a dining room and a grocer's. */
export type FurnishingId = "table" | "chair" | "stove" | "sink" | "fridge" | "cash_register" | "chalkboard" | "chicken_coop" | "water_trough";
/** Things for a workshop, a rebuilding street or an off-grid yard. */
export type WorkshopId = "solar_panel" | "solar_panel_hub" | "battery" | "rain_barrel" | "solar_still" | "brick_stack" | "market_table" | "kettle" | "wall_shelf" | "workbench" | "box" | "olive_stump" | "book" | "keyboard";
/** Stones and sticks, and the piles and heaps built from them. */
export type RubbleId = "rock" | "stick" | "rock_pile" | "rock_heap";
/** The objects that come in more than one form: rugs, mattresses, stoves, palms and the rest (`src/world/objects/families.ts`). */
export type FamilyId = import("./objects/families").FamilyId;
export type ObjectId = FamilyId | "tree" | "fruit_tree" | FruitId | CropId | VegId | "fence" | "fence_side" | FenceCornerId | "door" | "window" | "counter" | "flower" | FurnishingId | WorkshopId | RubbleId;
