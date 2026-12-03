import type { ObjectPart } from "../objectParts";
import { board, flat, LOW, solid, standing } from "../paint";
import { byParams, type Family } from "../params";

/**
 * Small goods for a shelf, a table or a hand: a jar (of jam, honey or olives), a can and a packet. Each stands on its own, with its base at pixel 14 of
 * its tile, so a game puts it on a shelf, a counter or a crate by drawing it a few pixels above the surface (the studio's examples show how).
 */

const contents = { jam: "fruit_red", honey: "gold", olives: "leaf_olive" } as const;

const jar: Family = {
    params: { contents: Object.keys(contents) },
    info: () => standing(1, 1, ["#"], LOW),
    parts: byParams((p): ObjectPart[] => [
        solid(board(6, 5).rect(0, 0, 6, 5), "glass", 5, 9),
        flat(board(4, 3).rect(0, 0, 4, 3), contents[p.contents as keyof typeof contents], "shadow", 6, 10),
        solid(board(4, 1).rect(0, 0, 4, 1), "gold", 6, 8)
    ])
};

const can: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [solid(board(5, 5).rect(0, 0, 5, 5), "steel", 5, 9), flat(board(5, 2).rect(0, 0, 5, 2), "fruit_red", "highlight", 5, 10)]
};

const packet: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [solid(board(6, 6).rect(0, 0, 6, 6), "cardboard", 5, 8), flat(board(6, 2).rect(0, 0, 6, 2), "cloth_white", "highlight", 5, 10)]
};

export const shopFamilies = { jar, can, packet } as const satisfies Record<string, Family>;
