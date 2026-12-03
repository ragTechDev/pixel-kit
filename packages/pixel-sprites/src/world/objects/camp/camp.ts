import type { ObjectPart } from "../objectParts";
import type { ObjectInfo } from "../objects";
import { board, flat, LOW, solid, standing } from "../paint";
import { byParams, clothColors, type Family } from "../params";
import { fireFrames } from "../fire";

/**
 * The things a camp runs on: a pail, a water jug, a gas cylinder, a jerrycan, a lantern, a sack, a washing tub, and the clothes line with its
 * washing. A garment and a line are two items: a game hangs a garment from a line (the studio's examples show how), and a garment can be one of
 * seven. Each is standalone, so nothing here holds another.
 */

/** The rope: one pixel along the top of the tile, edge to edge, so tiles join. */
const rope = (from = 0, to = 16): ObjectPart => flat(board(16, 1).rect(from, 0, to - from, 1), "cast_iron", "highlight", 0, 2);

/** A pair of clothes pegs at the top of a garment. */
const pegs = (...xs: number[]): ObjectPart => {
    const b = board(16, 2);
    for (const x of xs) b.rect(x, 0, 1, 2);
    return flat(b, "wood_light", "highlight", 0, 2);
};

const shirt = (): ObjectPart[] => [
    solid(board(6, 8).rect(0, 0, 6, 8), "cloth_red", 5, 4),
    solid(board(3, 4).polygon([[0, 0], [3, 0], [3, 4], [1, 3.5]]), "cloth_red", 2, 4),
    solid(board(3, 4).polygon([[0, 0], [3, 0], [2, 3.5], [0, 4]]), "cloth_red", 11, 4),
    flat(board(2, 1).rect(0, 0, 2, 1), "cloth_red", "shadow", 7, 4),
    pegs(5, 10)
];

const trousers = (): ObjectPart[] => [
    solid(board(6, 3).rect(0, 0, 6, 3), "book_blue", 5, 4),
    solid(board(6, 8).rect(0, 0, 6, 8).rect(2, 3, 2, 5, false), "book_blue", 5, 6),
    flat(board(6, 1).rect(0, 0, 6, 1), "book_blue", "shadow", 5, 7),
    pegs(5, 10)
];

const dress = (): ObjectPart[] => [
    solid(board(10, 10).polygon([[3, 0], [7, 0], [7, 3], [10, 10], [0, 10], [3, 3]]), "cloth_red", 3, 4),
    flat(board(5, 1).rect(0, 0, 5, 1), "cloth_red", "shadow", 5, 7),
    flat(board(8, 1).rect(0, 0, 8, 1), "gold", "highlight", 4, 13),
    pegs(5, 9)
];

const scarf = (): ObjectPart[] => {
    const stripes = board(4, 10);
    for (const y of [2, 5, 8]) stripes.rect(0, y, 4, 1);
    return [
            solid(board(4, 10).rect(0, 0, 4, 10), "cloth_red", 6, 4),
        flat(stripes, "cloth_white", "highlight", 6, 4),
        flat(board(4, 2).rect(0, 0, 1, 2).rect(2, 0, 1, 2), "cloth_red", "shadow", 6, 14),
        pegs(7)
    ];
};

const towel = (): ObjectPart[] => [
    solid(board(8, 9).rect(0, 0, 8, 9), "cloth_white", 4, 4),
    flat(board(8, 1).rect(0, 0, 8, 1), "cloth_red", "highlight", 4, 11),
    flat(board(8, 1).rect(0, 0, 8, 1), "cloth_red", "highlight", 4, 8),
    pegs(5, 10)
];

const socks = (): ObjectPart[] => [
    solid(board(5, 7).rect(0, 0, 3, 5).rect(0, 4, 5, 3), "cloth_red", 1, 4),
    solid(board(5, 7).rect(2, 0, 3, 5).rect(0, 4, 5, 3), "cloth_red", 10, 4),
    flat(board(3, 1).rect(0, 0, 3, 1), "cloth_white", "highlight", 1, 4),
    flat(board(3, 1).rect(0, 0, 3, 1), "cloth_white", "highlight", 12, 4),
    pegs(2, 13)
];

const blanket = (): ObjectPart[] => {
    const stripes = board(14, 10);
    for (const y of [2, 5, 8]) stripes.rect(0, y, 14, 1);
    return [
            solid(board(14, 10).rect(0, 0, 14, 10), "cloth_red", 1, 4),
        flat(stripes, "gold", "highlight", 1, 4),
        pegs(3, 12)
    ];
};

const jerrycan = (): ObjectPart[] => [
    solid(board(10, 10).soft(0, 0, 10, 10), "book_green", 3, 4),
    solid(board(5, 3).rect(0, 0, 5, 3).rect(1, 1, 3, 1, false), "book_green", 4, 2),
    solid(board(3, 3).rect(0, 0, 3, 3), "book_green", 10, 2),
    flat(board(8, 8).line(0, 0, 7, 7).line(7, 0, 0, 7), "book_green", "shadow", 4, 5)
];

/** The flame in the lantern's glass: `lit` at rest, `flare` taller and `dim` small (the frames of `fireCycle`). */
const lanternFlame = (fire: string): ObjectPart =>
    fire === "flare"
        ? flat(board(2, 4).polygon([[1, 0], [2, 4], [0, 4]]), "flame", "highlight", 7, 7)
        : fire === "dim"
          ? flat(board(2, 2).polygon([[1, 0], [2, 2], [0, 2]]), "flame", "highlight", 7, 9)
          : flat(board(2, 3).polygon([[1, 0], [2, 3], [0, 3]]), "flame", "highlight", 7, 8);

const lantern = (fire: string): ObjectPart[] => [
    flat(board(8, 4).line(0, 3, 1, 0).line(1, 0, 6, 0).line(6, 0, 7, 3), "cast_iron", "highlight", 4, 1),
    solid(board(6, 2).rect(0, 0, 6, 2), "cast_iron", 5, 4),
    solid(board(6, 6).rect(0, 0, 6, 6), "glass", 5, 6),
    lanternFlame(fire),
    solid(board(6, 2).rect(0, 0, 6, 2), "cast_iron", 5, 12)
];

const lanternFamily: Family = { params: { fire: [...fireFrames] }, info: () => standing(1, 1, ["#"], LOW), parts: byParams((p) => lantern(p.fire!)) };

const sack = (): ObjectPart[] => [
    solid(board(11, 10).oval(0, 0, 11, 10), "cloth_sand", 2, 5),
    solid(board(4, 3).polygon([[1, 3], [0, 0], [4, 0], [3, 3]]), "cloth_sand", 6, 3),
    flat(board(4, 1).rect(0, 0, 4, 1), "cloth_sand", "shadow", 6, 5),
    flat(board(5, 1).rect(0, 0, 5, 1), "cloth_sand", "shadow", 5, 10)
];

const washingTub = (): ObjectPart[] => [
    solid(board(14, 9).oval(0, 0, 14, 9), "plastic_blue", 1, 5),
    flat(board(11, 6).oval(0, 0, 11, 6), "glass", "shadow", 2, 6),
    flat(board(2, 2).rect(0, 0, 2, 2), "cloth_white", "highlight", 4, 7),
    flat(board(2, 2).rect(0, 0, 2, 2), "cloth_white", "highlight", 8, 8),
    flat(board(1, 1).rect(0, 0, 1, 1), "cloth_white", "highlight", 11, 7),
    flat(board(1, 1).rect(0, 0, 1, 1), "cloth_white", "highlight", 6, 10)
];

const pail = (): ObjectPart[] => {
    const body = board(10, 8).polygon([[0, 0], [10, 0], [9, 8], [1, 8]]);
    return [
        flat(board(10, 5).line(0, 4, 2, 0).line(2, 0, 7, 0).line(7, 0, 9, 4), "cast_iron", "highlight", 3, 1),
        solid(body, "steel", 3, 6),
        flat(board(8, 3).oval(0, 0, 8, 3), "glass", "shadow", 4, 6),
        flat(board(8, 1).rect(0, 0, 8, 1), "steel", "highlight", 4, 9)
    ];
};

const waterJug = (): ObjectPart[] => [
    solid(board(10, 10).soft(0, 0, 10, 10), "plastic_blue", 3, 5),
    solid(board(4, 2).rect(0, 0, 4, 2), "plastic_blue", 6, 3),
    solid(board(4, 2).rect(0, 0, 4, 2), "book_blue", 6, 1),
    flat(board(8, 1).rect(0, 0, 8, 1), "plastic_blue", "highlight", 4, 8),
    flat(board(8, 1).rect(0, 0, 8, 1), "plastic_blue", "shadow", 4, 12),
    flat(board(2, 4).rect(0, 0, 2, 4), "plastic_white", "highlight", 4, 9)
];

const gasCylinder = (): ObjectPart[] => [
    solid(board(8, 11).soft(0, 0, 8, 11), "cylinder", 4, 4),
    solid(board(4, 2).rect(0, 0, 4, 2), "steel", 6, 2),
    solid(board(2, 2).rect(0, 0, 2, 2), "gold", 7, 0),
    flat(board(6, 3).rect(0, 0, 6, 3), "cloth_white", "shadow", 5, 8),
    flat(board(8, 1).rect(0, 0, 8, 1), "cylinder", "shadow", 4, 14)
];

const line = (): ObjectPart[] => [rope()];

const post = (side: "left" | "right"): ObjectPart[] => [
    solid(board(3, 28).rect(0, 0, 3, 28), "wood", side === "left" ? 5 : 8, 3),
    solid(board(2, 2).rect(0, 0, 2, 2), "wood_light", side === "left" ? 5 : 9, 1),
    rope(side === "left" ? 8 : 0, side === "left" ? 16 : 9)
];

const one = (parts: () => ObjectPart[], info = standing(1, 1, ["#"], LOW)): Family => ({ params: {}, info: () => info, parts });

const garments = { shirt, trousers, dress, scarf, towel, socks, blanket } as const;
const garmentAccent = { shirt: "cloth_red", dress: "cloth_red", scarf: "cloth_red", socks: "cloth_red", blanket: "cloth_red", towel: "cloth_white", trousers: "book_blue" } as const;

/** Washing hangs above a walker's head: it is open to walk under, and drawn in front. */
const hanging = (overhead: "rope" | "washing"): ObjectInfo => ({ ...standing(1, 1, ["."]), overhead });

const laundry: Family = {
    params: { garment: Object.keys(garments) },
    info: () => hanging("washing"),
    parts: (p) => garments[p.garment as keyof typeof garments](),
    color: { names: clothColors, ramps: (p) => [garmentAccent[p.garment as keyof typeof garmentAccent]] }
};

/** A stretch of rope, and the post that ends it on either side. A tile of each, set side by side, makes a line. */
const clothesline: Family = {
    params: { piece: ["line", "post_left", "post_right"] },
    info: (p) => (p.piece === "line" ? hanging("rope") : standing(1, 2, [".", "#"], LOW + 4)),
    parts: (p) => (p.piece === "line" ? line() : post(p.piece === "post_left" ? "left" : "right"))
};

export const campFamilies = {
    pail: one(pail),
    water_jug: one(waterJug),
    gas_cylinder: one(gasCylinder, standing(1, 1, ["#"], LOW + 2)),
    jerrycan: one(jerrycan),
    lantern: lanternFamily,
    sack: one(sack, standing(1, 1, ["#"], LOW + 2)),
    washing_tub: one(washingTub),
    clothesline,
    laundry
} as const satisfies Record<string, Family>;
export type CampId = keyof typeof campFamilies;
