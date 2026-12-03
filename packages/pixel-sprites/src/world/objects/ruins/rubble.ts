import type { ObjectInfo } from "../objects";
import type { ObjectPart } from "../objectParts";
import type { FruitTreeOptions } from "../farm/fruitTree";
import { produceCount } from "../farm/fruitTree";
import type { RubbleId } from "../../types";
import { rubbleRock1Mask } from "../../masks/objects/rubble/rock1.mask";
import { rubbleRock2Mask } from "../../masks/objects/rubble/rock2.mask";
import { rubbleRock3Mask } from "../../masks/objects/rubble/rock3.mask";
import { rubbleRock4Mask } from "../../masks/objects/rubble/rock4.mask";
import { rubblePlankMask } from "../../masks/objects/rubble/plank.mask";
import { rubbleSlantMask } from "../../masks/objects/rubble/slant.mask";
import { rubbleRebarMask } from "../../masks/objects/rubble/rebar.mask";
import { rubbleSpikeMask } from "../../masks/objects/rubble/spike.mask";

/**
 * Rubble: single stones and sticks, and piles built from them. A `rock_pile` (2×2 tiles) and a `rock_heap` (1×1) show the first `count` of
 * their pieces, so a pile can be cleared a piece at a time, or a heap can grow. The pieces are fixed shapes in fixed places (nothing is random),
 * rocks first at the bottom and timber and iron bars laid across them, so every count is a believable smaller pile. A "stick" is a plank, beam or
 * length of rebar: the broken timber and iron of a ruined street, not a twig.
 */
export const rubbleIds = ["rock", "stick", "rock_pile", "rock_heap"] as const satisfies readonly RubbleId[];

/** The pieces a pile or a heap can show. More are not drawn. */
export const pileLimits = { rock_pile: 10, rock_heap: 6 } as const;

/** A low object blocks only its front few pixels, like a kettle: a mover can stand just behind it. */
const LOW_FOOT = 4;

export const rubbleInfo: Record<RubbleId, ObjectInfo> = {
    rock: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: LOW_FOOT },
    stick: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: LOW_FOOT },
    rock_pile: { width: 2, height: 2, layer: "standing", footprint: ["##", "##"] },
    rock_heap: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: LOW_FOOT }
};

const stone = (mask: readonly string[], x: number, y: number): ObjectPart => ({ mask, ramp: "stone", x, y });
const concrete = (mask: readonly string[], x: number, y: number): ObjectPart => ({ mask, ramp: "concrete", x, y });
const timber = (mask: readonly string[], x: number, y: number): ObjectPart => ({ mask, ramp: "wood_light", x, y });
const iron = (mask: readonly string[], x: number, y: number): ObjectPart => ({ mask, ramp: "cast_iron", x, y });

/** The pieces of a pile (32×32), first at the bottom. */
const pilePieces: readonly ObjectPart[] = [
    stone(rubbleRock3Mask, 10, 21),
    concrete(rubbleRock1Mask, 21, 23),
    stone(rubbleRock2Mask, 4, 24),
    concrete(rubbleRock4Mask, 15, 27),
    timber(rubblePlankMask, 7, 18),
    stone(rubbleRock1Mask, 13, 14),
    iron(rubbleRebarMask, 16, 22),
    timber(rubbleSlantMask, 20, 15),
    concrete(rubbleRock2Mask, 7, 12),
    stone(rubbleRock4Mask, 23, 18)
];

/** The pieces of a heap (16×16), first at the bottom. */
const heapPieces: readonly ObjectPart[] = [
    stone(rubbleRock1Mask, 3, 9),
    concrete(rubbleRock2Mask, 9, 10),
    stone(rubbleRock4Mask, 6, 6),
    timber(rubbleSlantMask, 5, 4),
    concrete(rubbleRock4Mask, 1, 12),
    iron(rubbleSpikeMask, 1, 4)
];

/** Pieces that sit behind the others, though they come later: an iron bar sticking out from among the stones, not lying across them. */
const behind: Readonly<Record<RubbleId, ReadonlySet<number>>> = { rock: new Set(), stick: new Set(), rock_pile: new Set(), rock_heap: new Set([5]) };

export const rubbleParts: Record<RubbleId, readonly ObjectPart[]> = {
    rock: [stone(rubbleRock3Mask, 2, 7)],
    stick: [timber(rubblePlankMask, 1, 7)],
    rock_pile: pilePieces,
    rock_heap: heapPieces
};

export const isPile = (id: string): id is "rock_pile" | "rock_heap" => id === "rock_pile" || id === "rock_heap";

/** How many pieces a pile or heap shows: `count` kept to a whole number from 0 up to the most it holds, and the most when there is none. */
export function pileCount(id: "rock_pile" | "rock_heap", options?: FruitTreeOptions): number {
    return produceCount(options?.count, pileLimits[id]);
}

/** The parts of a pile or heap with its first `count` pieces. */
export function pileParts(id: "rock_pile" | "rock_heap", count: number = pileLimits[id]): readonly ObjectPart[] {
    const shown = rubbleParts[id].slice(0, count);
    // The pieces behind are drawn first, so the ones in front cover their ends; which pieces show still follows the count.
    return [...shown.filter((_, i) => behind[id].has(i)), ...shown.filter((_, i) => !behind[id].has(i))];
}
