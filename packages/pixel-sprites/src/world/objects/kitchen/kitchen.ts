import type { ObjectPart } from "../objectParts";
import { board, flat, ground, LOW, solid, standing } from "../paint";
import { byParams, type Family } from "../params";
import { fireFrames } from "../fire";
import { plateParts } from "./food";

/**
 * What a camp kitchen cooks and serves with: a small stove of bricks (with a fire or without), a cooking pot, a teapot, a cup (a mug or a tea
 * glass), a bowl and a tray of bread. Each is its own item. A pot on the stove is two items that a game puts together, drawing the pot a few pixels
 * above the stove (the studio's examples show how).
 */

/** The little stove: a U of bricks with a wire net across the top and, lit, a fire in its mouth. `flare` and `dim` are frames of that fire, to play as it flickers (`fireCycle`). */
const brickStove: Family = {
    params: { fire: ["none", ...fireFrames] },
    info: () => standing(1, 1, ["#"], LOW + 2),
    parts: byParams((p) => {
        const bricks = board(13, 8).rect(0, 0, 13, 8);
        const mortar = board(13, 8);
        for (const y of [2, 5]) mortar.rect(0, y, 13, 1);
        for (let x = 1; x < 13; x += 4) mortar.rect(x, 0, 1, 2).rect(x + 2, 3, 1, 2).rect(x, 6, 1, 2);
        const parts: ObjectPart[] = [solid(bricks, "brick", 1, 7), flat(mortar, "brick", "shadow", 1, 7), flat(board(6, 4).rect(0, 0, 6, 4), "cast_iron", "shadow", 5, 11)];
        if (p.fire === "lit") {
            parts.push(solid(board(4, 4).polygon([[2, 0], [3, 1.5], [4, 4], [0, 4], [0.6, 1.5]]), "flame", 6, 11));
            parts.push(flat(board(2, 2).polygon([[1, 0], [2, 2], [0, 2]]), "flame", "highlight", 7, 13));
        } else if (p.fire === "flare") {
            // Taller, with a tongue leaning to one side, and a bigger bright heart.
            parts.push(solid(board(4, 5).polygon([[2, 0], [3, 2], [4, 5], [0, 5], [0.5, 2.5]]), "flame", 6, 10));
            parts.push(flat(board(2, 3).polygon([[1, 0], [2, 3], [0, 3]]), "flame", "highlight", 7, 12));
        } else if (p.fire === "dim") {
            // Low and small, as a fire settles between flares.
            parts.push(solid(board(4, 3).polygon([[2, 0], [4, 3], [0, 3]]), "flame", 6, 12));
            parts.push(flat(board(2, 1).rect(0, 0, 2, 1), "flame", "highlight", 7, 14));
        }
        // The net: a grid of wire resting on the bricks.
        const holes = board(14, 3);
        for (let x = 1; x < 13; x += 2) holes.set(x, 1);
        parts.push(solid(board(14, 3).rect(0, 0, 14, 3).minus(holes), "steel", 1, 5));
        return parts;
    })
};

const cookingPot: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(2, 2).rect(0, 0, 2, 2), "cast_iron", 1, 7),
        solid(board(2, 2).rect(0, 0, 2, 2), "cast_iron", 13, 7),
        solid(board(10, 7).soft(0, 0, 10, 7), "steel", 3, 6),
        solid(board(12, 2).rect(0, 0, 12, 2), "steel", 2, 5),
        solid(board(2, 2).rect(0, 0, 2, 2), "cast_iron", 7, 3),
        flat(board(8, 1).rect(0, 0, 8, 1), "steel", "shadow", 4, 11)
    ]
};

const teapot: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(2, 5).rect(0, 0, 2, 5).rect(0, 1, 1, 3, false), "book_blue", 1, 6),
        solid(board(4, 5).polygon([[0, 5], [3, 0], [4, 0], [4, 2], [2, 5]]), "book_blue", 11, 5),
        solid(board(10, 7).oval(0, 0, 10, 7), "book_blue", 3, 6),
        solid(board(4, 2).rect(0, 0, 4, 2), "cloth_white", 6, 4),
        flat(board(8, 1).rect(0, 0, 8, 1), "cloth_white", "highlight", 4, 10)
    ]
};

/** A cup: a mug with a handle and a dark drink, or a small glass of tea on a saucer. Small, for a table, a stove or a hand. */
const cup: Family = {
    params: { style: ["mug", "glass"] },
    info: () => ground(1, 1),
    parts: byParams((p) =>
        p.style === "glass"
            ? [solid(board(8, 1).rect(0, 0, 8, 1), "plate", 4, 13), solid(board(4, 5).rect(0, 0, 4, 5), "glass", 6, 8), flat(board(2, 3).rect(0, 0, 2, 3), "copper", "shadow", 7, 9)]
            : [
                solid(board(2, 3).rect(0, 0, 2, 3).rect(0, 1, 1, 1, false), "plate", 10, 9),
                solid(board(5, 4).polygon([[0, 0], [5, 0], [4.4, 4], [0.6, 4]]), "plate", 5, 8),
                flat(board(3, 1).rect(0, 0, 3, 1), "food_patty", "shadow", 6, 8)
            ])
};

const bowl: Family = {
    params: {},
    info: () => ground(1, 1),
    parts: () => [
        solid(board(10, 5).polygon([[0, 0], [10, 0], [9, 3], [7.5, 5], [2.5, 5], [1, 3]]), "plate", 3, 8),
        flat(board(8, 2).oval(0, 0, 8, 2), "plate", "shadow", 4, 8)
    ]
};

const plate: Family = { params: {}, info: () => ground(1, 1), parts: () => plateParts };

/** A tray, round or long, for carrying and serving: bread, cups or a dish go on it. */
const tray: Family = {
    params: { shape: ["round", "rect"] },
    info: (p) => ground(p.shape === "rect" ? 2 : 1, 1),
    parts: byParams((p) =>
        p.shape === "rect"
            ? [solid(board(28, 9).soft(0, 0, 28, 9), "steel", 2, 5), flat(board(24, 5).rect(0, 0, 24, 5), "steel", "shadow", 4, 7)]
            : [solid(board(14, 9).oval(0, 0, 14, 9), "steel", 1, 5), flat(board(10, 5).oval(0, 0, 10, 5), "steel", "shadow", 3, 7)])
};

export const kitchenFamilies = { brick_stove: brickStove, cooking_pot: cookingPot, teapot, cup, bowl, plate, tray } as const satisfies Record<string, Family>;
export type KitchenId = keyof typeof kitchenFamilies;
