import type { ColorName } from "../../../core/colors";
import { board, flat, LOW, solid, standing } from "../paint";
import { byParams, type Family } from "../params";

/**
 * A small Japanese kitchen and bathroom, as pictures: the deep wooden bath (ofuro), a wash basin, a two-burner gas hob, a rice cooker, a low
 * sink, a slipper rack and a shoe cabinet. Each is one item drawn in code from whole pixels (`paint.ts`). The ofuro and the rice cooker take
 * a `color`: their body (the wood of the tub, the shell of the cooker) is recoloured with its shading derived from the colour, and the water,
 * lid, handle and lamp keep their own tones.
 */

/** The common colours a bath or a rice cooker can be shown in. */
const bodyColors: readonly ColorName[] = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "brown", "grey", "white"];

/** The deep bath: a wooden tub with water to the rim, two tiles wide. Its body (the wood) takes the colour. */
const ofuro: Family = {
    params: {},
    info: () => standing(2, 1, ["##"]),
    color: { names: bodyColors, ramps: () => ["wood_light"] },
    parts: () => {
        const staves = board(26, 4);
        for (const x of [6, 13, 19]) staves.rect(x, 0, 1, 4);
        return [
            solid(board(28, 12).soft(0, 0, 28, 12), "wood_light", 2, 3),
            solid(board(22, 4).soft(0, 0, 22, 4), "glass", 5, 5),
            flat(board(8, 1).rect(0, 0, 8, 1), "glass", "highlight", 7, 6),
            flat(staves, "wood_light", "shadow", 3, 10),
            flat(board(28, 1).rect(0, 0, 28, 1), "wood_light", "highlight", 2, 4)
        ];
    }
};

/** A shallow plastic basin with a little water in it, for rinsing before the bath. It borrows the yellow of the lemon ramp for its plastic. */
const washBasin: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(12, 7).oval(0, 0, 12, 7), "fruit_lemon", 2, 7),
        solid(board(8, 3).oval(0, 0, 8, 3), "glass", 4, 8),
        flat(board(3, 1).rect(0, 0, 3, 1), "glass", "highlight", 5, 9),
        flat(board(4, 1).rect(0, 0, 4, 1), "fruit_lemon", "shadow", 6, 13)
    ]
};

/** A two-burner gas hob with its knobs along the front. `fire` is `none` or `lit`: a lit hob is one still picture, with no flicker frames. */
const gasHob: Family = {
    params: { fire: ["none", "lit"] },
    info: () => standing(1, 1, ["#"], LOW),
    parts: byParams((p) => [
        solid(board(14, 9).soft(0, 0, 14, 9), "steel", 1, 5),
        flat(board(12, 2).rect(0, 0, 12, 2), "steel", "shadow", 2, 12),
        solid(board(5, 3).oval(0, 0, 5, 3), "cast_iron", 2, 6),
        solid(board(5, 3).oval(0, 0, 5, 3), "cast_iron", 9, 6),
        solid(board(2, 2).rect(0, 0, 2, 2), "cast_iron", 4, 11),
        solid(board(2, 2).rect(0, 0, 2, 2), "cast_iron", 10, 11),
        ...(p.fire === "lit"
            ? [
                solid(board(3, 3).polygon([[1.5, 0], [3, 3], [0, 3]]), "flame", 3, 4),
                solid(board(3, 3).polygon([[1.5, 0], [3, 3], [0, 3]]), "flame", 10, 4)
            ]
            : [])
    ])
};

/** A rice cooker: a round body with a steel lid, a handle on top and a small lamp on the front. The body takes the colour. */
const riceCooker: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    color: { names: bodyColors, ramps: () => ["plastic_white"] },
    parts: () => [
        solid(board(2, 4).rect(0, 0, 2, 4), "cast_iron", 1, 9),
        solid(board(2, 4).rect(0, 0, 2, 4), "cast_iron", 13, 9),
        solid(board(10, 9).soft(0, 0, 10, 9), "plastic_white", 3, 6),
        flat(board(10, 1).rect(0, 0, 10, 1), "plastic_white", "shadow", 3, 10),
        solid(board(8, 4).oval(0, 0, 8, 4), "steel", 4, 4),
        solid(board(4, 2).rect(0, 0, 4, 2), "cast_iron", 6, 2),
        flat(board(2, 1).rect(0, 0, 2, 1), "flame", "highlight", 7, 12)
    ]
};

/** A low sink on short legs, with a steel basin and a tap that arches over it. */
const lowSink: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(2, 4).rect(0, 0, 2, 4), "wood_light", 2, 11),
        solid(board(2, 4).rect(0, 0, 2, 4), "wood_light", 12, 11),
        solid(board(14, 7).soft(0, 0, 14, 7), "steel", 1, 7),
        flat(board(10, 2).rect(0, 0, 10, 2), "steel", "shadow", 3, 8),
        flat(board(12, 1).rect(0, 0, 12, 1), "steel", "highlight", 2, 7),
        solid(board(2, 5).rect(0, 0, 2, 5), "steel", 11, 2),
        solid(board(5, 2).rect(0, 0, 5, 2), "steel", 7, 2),
        flat(board(1, 1).rect(0, 0, 1, 1), "glass", "highlight", 7, 5)
    ]
};

/** A two-shelf rack by the door, with a pair of slippers on each shelf. The slippers borrow the red cloth and blue book ramps. */
const slipperRack: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], LOW),
    parts: () => [
        solid(board(2, 11).rect(0, 0, 2, 11), "wood", 1, 4),
        solid(board(2, 11).rect(0, 0, 2, 11), "wood", 13, 4),
        solid(board(14, 2).rect(0, 0, 14, 2), "wood_light", 1, 6),
        solid(board(14, 2).rect(0, 0, 14, 2), "wood_light", 1, 12),
        solid(board(4, 3).oval(0, 0, 4, 3), "cloth_red", 4, 3),
        solid(board(4, 3).oval(0, 0, 4, 3), "cloth_red", 9, 3),
        solid(board(4, 3).oval(0, 0, 4, 3), "book_blue", 4, 9),
        solid(board(4, 3).oval(0, 0, 4, 3), "book_blue", 9, 9)
    ]
};

/** A tall cabinet for shoes, in two tiles: slatted doors with a handle on each at mid-height and a top ledge. */
const shoeCabinet: Family = {
    params: {},
    info: () => standing(1, 2, [".", "#"]),
    parts: () => {
        const slits = board(10, 19);
        for (const y of [0, 3, 6, 15, 18]) slits.rect(0, y, 3, 1).rect(7, y, 3, 1);
        return [
            solid(board(12, 26).rect(0, 0, 12, 26), "wood_light", 2, 5),
            solid(board(14, 3).rect(0, 0, 14, 3), "wood", 1, 2),
            flat(board(1, 22).rect(0, 0, 1, 22), "wood_light", "shadow", 7, 7),
            flat(slits, "wood_light", "shadow", 3, 8),
            solid(board(1, 3).rect(0, 0, 1, 3), "cast_iron", 5, 19),
            solid(board(1, 3).rect(0, 0, 1, 3), "cast_iron", 9, 19),
            flat(board(12, 2).rect(0, 0, 12, 2), "wood_light", "shadow", 2, 29)
        ];
    }
};

export const japaneseKitchenBathFamilies = { ofuro, wash_basin: washBasin, gas_hob: gasHob, rice_cooker: riceCooker, low_sink: lowSink, slipper_rack: slipperRack, shoe_cabinet: shoeCabinet } as const satisfies Record<string, Family>;
export type JapaneseKitchenBathId = keyof typeof japaneseKitchenBathFamilies;
