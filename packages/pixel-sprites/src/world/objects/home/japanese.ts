import { board, flat, ground, solid, standing } from "../paint";
import { byParams, clothColors, type Family } from "../params";

/**
 * The furniture of a Japanese living room, drawn in code from whole pixels (`paint.ts`) like the rest of `home.ts`: a futon, a zabuton floor
 * cushion, a chabudai (low table), a kotatsu (a low table under a quilt), a tansu (chest of drawers), a tokonoma (the alcove with its hanging scroll
 * and vase) and a paper lantern. The soft things take a `color`, a common colour or a validated hex colour.
 */

export const futonSizes = ["single", "double"] as const;

/** A futon laid out for the night: a white sheet with a pillow at the head and a quilt folded back from it. */
const futon: Family = {
    params: { size: futonSizes },
    info: (p) => (p.size === "double" ? ground(2, 2) : ground(1, 2)),
    parts: byParams((p) => {
        const double = p.size === "double";
        const w = double ? 30 : 14;
        const h = 30;
        const quilt = board(w, h).soft(2, 11, w - 4, 19);
        const stitch = board(w, h);
        for (let y = 16; y < h - 2; y += 5) stitch.rect(4, y, w - 8, 1);
        return [
            solid(board(w, h).soft(0, 0, w, h), "cloth_white", 1, 1),
            ...(double ? [4, 17] : [2]).map((x) => solid(board(10, 6).soft(0, 0, 10, 6), "cloth_white", x + 1, 3)),
            solid(quilt, "cloth_red", 1, 1),
            flat(board(w, h).rect(0, 11, w, 2).clip(quilt), "cloth_red", "highlight", 1, 1),
            flat(stitch, "cloth_red", "shadow", 1, 1)
        ];
    }),
    color: { names: clothColors, ramps: () => ["cloth_red"] }
};

/** A square floor cushion, with the tuft in its middle and a line stitched round the edge. */
const zabuton: Family = {
    params: {},
    info: () => ground(1, 1),
    parts: byParams(() => {
        const edge = board(12, 12).rect(1, 1, 10, 10).minus(board(12, 12).rect(2, 2, 8, 8));
        return [
            solid(board(12, 12).soft(0, 0, 12, 12), "cloth_red", 2, 2),
            flat(edge, "cloth_red", "highlight", 2, 2),
            flat(board(12, 12).rect(5, 5, 2, 2), "cloth_red", "shadow", 2, 2)
        ];
    }),
    color: { names: clothColors, ramps: () => ["cloth_red"] }
};

/** A low table on two short legs seen from the front, with a plain round-cornered top. */
const chabudai: Family = {
    params: {},
    info: () => standing(2, 1, ["##"], 8),
    parts: byParams(() => [
        solid(board(2, 4).rect(0, 0, 2, 4), "wood", 5, 10),
        solid(board(2, 4).rect(0, 0, 2, 4), "wood", 25, 10),
        solid(board(30, 8).soft(0, 0, 30, 8), "wood_light", 1, 4),
        flat(board(24, 1).rect(0, 0, 24, 1), "wood_light", "highlight", 4, 5),
        flat(board(30, 1).rect(1, 0, 28, 1), "wood_light", "shadow", 1, 11)
    ])
};

/** A low table under a quilt that hangs to the floor on every side, so it can be warmed from below. */
const kotatsu: Family = {
    params: {},
    info: () => standing(2, 1, ["##"], 10),
    parts: byParams(() => {
        const quilt = board(30, 10).polygon([[2, 0], [28, 0], [30, 10], [0, 10]]);
        const wave = board(30, 10);
        for (let x = 1; x < 29; x += 4) wave.rect(x, 7, 2, 1).rect(x + 2, 5, 2, 1);
        return [
            solid(quilt, "cloth_red", 1, 5),
            flat(wave.clip(quilt), "cloth_red", "shadow", 1, 5),
            solid(board(30, 5).soft(0, 0, 30, 5), "wood_light", 1, 2),
            flat(board(24, 1).rect(0, 0, 24, 1), "wood_light", "highlight", 4, 3),
            flat(board(30, 1).rect(2, 0, 26, 1), "cloth_red", "highlight", 1, 7)
        ];
    }),
    color: { names: clothColors, ramps: () => ["cloth_red"] }
};

/** A chest of drawers in plain wood, with iron pulls and corner plates. */
const tansu: Family = {
    params: {},
    info: () => standing(2, 1, ["##"]),
    parts: byParams(() => {
        const body = board(28, 13).rect(0, 0, 28, 13);
        const seams = board(28, 13).rect(0, 6, 28, 1).rect(13, 0, 2, 13);
        const pulls = board(28, 13);
        for (const [x, y] of [[6, 3], [20, 3], [6, 9], [20, 9]] as const) pulls.rect(x, y, 3, 1);
        const plates = board(28, 13);
        for (const [x, y] of [[0, 0], [26, 0], [0, 11], [26, 11]] as const) plates.rect(x, y, 2, 2);
        return [
            solid(body, "wood", 2, 3),
            flat(seams, "wood", "shadow", 2, 3),
            flat(pulls, "cast_iron", "highlight", 2, 3),
            flat(plates, "cast_iron", "highlight", 2, 3)
        ];
    })
};

/**
 * The alcove with its hanging scroll and a vase of blossom on a raised floor. The scroll is on the wall, so its upper row can be walked behind;
 * the raised floor and the vase block.
 */
const tokonoma: Family = {
    params: {},
    info: () => standing(2, 2, ["..", "##"]),
    parts: byParams(() => {
        const stroke = board(6, 11);
        for (let y = 0; y < 9; y += 1) stroke.set(2 + (y % 4 < 2 ? 0 : 1), y);
        stroke.rect(1, 9, 4, 1);
        return [
            solid(board(14, 2).rect(0, 0, 14, 2), "wood", 3, 2),
            solid(board(10, 18).rect(0, 0, 10, 18), "cloth_sand", 5, 4),
            flat(board(6, 12).rect(0, 0, 6, 12), "cloth_white", "highlight", 7, 6),
            flat(stroke, "cast_iron", "shadow", 7, 7),
            solid(board(12, 2).rect(0, 0, 12, 2), "wood", 4, 21),
            solid(board(28, 4).soft(0, 0, 28, 4), "wood_light", 2, 27),
            solid(board(2, 4).rect(0, 0, 2, 4), "wood", 4, 23),
            // The vase, with a few blossoms on a bare twig above it.
            solid(board(8, 8).oval(0, 0, 8, 8), "book_blue", 18, 19),
            solid(board(4, 3).rect(0, 0, 4, 3), "book_blue", 20, 17),
            solid(board(2, 9).line(1, 8, 0, 0), "bark", 21, 9),
            solid(board(3, 3).oval(0, 0, 3, 3), "bloom_pink", 20, 8),
            solid(board(3, 3).oval(0, 0, 3, 3), "bloom_pink", 23, 12)
        ];
    })
};

/** The named colours a lit paper can be: the dull ones (brown, grey) would read as an unlit lantern. A hex colour is not filtered. */
const lanternColors = clothColors.filter((c) => c !== "brown" && c !== "grey");

/** A floor lantern: a wooden frame round a paper screen, lit from inside. */
const paperLantern: Family = {
    params: {},
    info: () => standing(1, 1, ["#"], 12),
    parts: byParams(() => {
        const frame = board(10, 11).rect(0, 0, 10, 11).minus(board(10, 11).rect(1, 1, 8, 9));
        const bars = board(10, 11).rect(4, 0, 2, 11).rect(0, 5, 10, 1);
        return [
            solid(board(10, 11).soft(0, 0, 10, 11), "gold", 3, 4),
            flat(board(6, 7).rect(0, 0, 6, 7), "gold", "highlight", 5, 6),
            flat(frame.plus(bars), "wood", "shadow", 3, 4),
            solid(board(14, 3).soft(0, 0, 14, 3), "wood", 1, 1),
            solid(board(12, 2).rect(0, 0, 12, 2), "wood", 2, 14)
        ];
    }),
    color: { names: lanternColors, ramps: () => ["gold"] }
};

export const japaneseFamilies = { futon, zabuton, chabudai, kotatsu, tansu, tokonoma, paper_lantern: paperLantern } as const satisfies Record<string, Family>;
export type JapaneseId = keyof typeof japaneseFamilies;
