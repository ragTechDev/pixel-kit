import type { IconId, ObjectId, TileId } from "@ragtechdev/pixel-sprites";

/** Words people might search for, per item. Typed as a full record so a new icon or object has to get some. */
export const iconKeywords: Record<IconId, string> = {
    cog: "settings preferences options gear config configuration cogwheel",
    cottage: "house home building cabin",
    cottage_row: "houses homes street terrace village town buildings",
    comment: "chat message speech bubble talk reply",
    bird_letter: "mail message carrier pigeon post delivery send",
    bird_perch: "mail message waiting pigeon post inbox",
    winged_letter: "mail message flying fast email send delivery",
    envelope: "mail email letter message inbox post",
    mailbox: "mail inbox post letters messages box",
    quill: "write writing pen edit compose feather draft ink",
    note_ribbon: "note award label tag memo ribbon",
    bookmark: "save saved favourite favorite later flag",
    pinned_note: "pin pinned note memo sticky important",
    basket: "shop shopping cart gather food picnic wicker",
    money: "coin price pay cash currency finance cost shop dollar gold",
    jar: "preserves food storage container jam pot",
    willage_map: "map location navigate directions town village world",
    notice_board: "board announcements bulletin posts pinboard news",
    dice: "random surprise shuffle randomise randomize chance game luck roll",
    reset: "undo revert restore default back refresh again clear",
    save: "floppy disk download store export write",
    copy: "duplicate clipboard paste clone documents",
    heart: "like love favourite favorite care health",
    heart_empty: "unlike love favourite favorite outline"
};

export const objectKeywords: Record<ObjectId, string> = {
    tree: "plant forest nature wood leaves",
    fruit_tree: "plant orchard farm grow sapling blossom flowers fruit harvest apple cherry peach pear orange lemon olive",
    fruit_apple: "food fruit harvest farm item pick red",
    fruit_cherry: "food fruit harvest farm item pick red",
    fruit_peach: "food fruit harvest farm item pick",
    fruit_pear: "food fruit harvest farm item pick green",
    fruit_orange: "food fruit harvest farm item pick citrus",
    fruit_lemon: "food fruit harvest farm item pick citrus yellow",
    fruit_olive: "food fruit harvest farm item pick green",
    crop_carrot: "farm field crop grow plant root vegetable orange",
    veg_carrot: "food vegetable harvest farm item pick root vegetable orange",
    crop_radish: "farm field crop grow plant root vegetable red pink",
    veg_radish: "food vegetable harvest farm item pick root vegetable red pink",
    crop_turnip: "farm field crop grow plant root vegetable white purple",
    veg_turnip: "food vegetable harvest farm item pick root vegetable white purple",
    crop_beet: "farm field crop grow plant root vegetable beetroot purple red",
    veg_beet: "food vegetable harvest farm item pick root vegetable beetroot purple red",
    crop_cabbage: "farm field crop grow plant leafy vegetable green head",
    veg_cabbage: "food vegetable harvest farm item pick leafy vegetable green head",
    crop_pumpkin: "farm field crop grow plant gourd squash vegetable orange halloween",
    veg_pumpkin: "food vegetable harvest farm item pick gourd squash vegetable orange halloween",
    crop_tomato: "farm field crop grow plant vegetable fruit red vine bush",
    veg_tomato: "food vegetable harvest farm item pick vegetable fruit red vine bush",
    crop_corn: "farm field crop grow plant maize cob vegetable yellow tall stalk",
    veg_corn: "food vegetable harvest farm item pick maize cob vegetable yellow tall stalk",
    plate_burger: "food meal dish plate restaurant order serve eat lunch sandwich",
    plate_pizza: "food meal dish plate restaurant order serve eat dinner italian",
    plate_noodles: "food meal dish plate restaurant order serve eat dinner pasta ramen",
    plate_salad: "food meal dish plate restaurant order serve eat healthy greens vegetables",
    plate_cake: "food dish plate restaurant order serve eat dessert sweet slice",
    plate_empty: "dish plate restaurant tableware eaten clean",
    fence_corner_nw: "barrier gate border boundary pen corner turn",
    fence_corner_ne: "barrier gate border boundary pen corner turn",
    fence_corner_sw: "barrier gate border boundary pen corner turn",
    fence_corner_se: "barrier gate border boundary pen corner turn",
    water_trough: "drinking water animals cow horse farm pen stock drink",
    chicken_coop: "hen house hutch farm animals poultry nest roost henhouse",
    fence_side: "barrier gate border boundary wall pen side end angle",
    fence: "barrier gate border boundary wall",
    door: "entrance exit entry warp enter",
    window: "glass pane house building",
    counter: "shop desk bar stall table store",
    bookshelf: "books library shelf furniture reading",
    rug: "carpet mat floor decoration",
    flower: "flowers plant garden petals nature bloom",
    table: "restaurant dining cafe cloth plates furniture eat",
    chair: "seat restaurant dining cafe furniture sit",
    stove: "kitchen cooker range oven cook pot restaurant",
    sink: "kitchen basin tap wash restaurant",
    fridge: "kitchen refrigerator freezer cold food grocer restaurant",
    cash_register: "till shop grocer store checkout pay counter",
    grocery_shelf: "grocer store shop supermarket jars cans boxes goods shelving",
    produce_crate: "grocer market fruit vegetables apples oranges greens stall store",
    chalkboard: "menu sign prices board restaurant cafe blackboard"
};

const tileBase: Record<string, string> = {
    road: "street asphalt tarmac",
    beige_pavement: "sidewalk footpath paving stone",
    brick_pavement: "sidewalk footpath paving cobble bricks",
    grass: "lawn field green meadow",
    tall_grass: "long grass meadow wild bush",
    path: "trail dirt track walkway",
    water: "river lake pond sea blue",
    wall: "building house brick",
    floor: "indoor room boards tiles",
    sky: "air clouds backdrop background",
    roof: "building house shingles tiles top",
    shore: "beach coast edge bank water sand",
    cracked_road: "street asphalt tarmac pothole broken damaged war",
    cracked_pavement: "sidewalk footpath paving stone broken damaged war",
    scorched_earth: "burnt burned charred ash ground dirt damaged war fire",
    rubble: "debris stones bricks ruins collapsed broken damaged war",
    broken_floor: "indoor room boards cracked debris damaged war",
    untilled: "farm field wild land meadow dirt patches grass",
    tilled: "farm field soil dug ploughed plowed furrows rows dirt",
    seeded: "farm field planted seeds sown sowing soil",
    sprouting: "farm field seedlings shoots sprouts growing young plants"
};

const edgeParts = new Set(["top", "bottom", "left", "right"]);

/** Edge and corner tiles inherit their family's words (roof_top_left is a roof). */
export function tileKeywords(id: TileId): string {
    const family = Object.keys(tileBase)
        .filter((base) => id === base || id.startsWith(`${base}_`))
        .sort((a, b) => b.length - a.length)[0];
    const edge = id.split("_").some((part) => edgeParts.has(part)) ? "edge border corner" : "";
    return `${family ? tileBase[family] : ""} ${edge}`.trim();
}
