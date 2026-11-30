import { animalCoats, animalInk, type AnimalCoat } from "../../palette";
import { chickenBackTailMask } from "../../masks/bird/chicken/backTail.mask";
import { chickenFrontBeakMask } from "../../masks/bird/chicken/frontBeak.mask";
import { chickenFrontBodyMask } from "../../masks/bird/chicken/frontBody.mask";
import { chickenFrontCombMask } from "../../masks/bird/chicken/frontComb.mask";
import { chickenFrontHeadMask } from "../../masks/bird/chicken/frontHead.mask";
import { chickenFrontLegMask } from "../../masks/bird/chicken/frontLeg.mask";
import { chickenFrontWingMask } from "../../masks/bird/chicken/frontWing.mask";
import { chickenSideBodyMask } from "../../masks/bird/chicken/sideBody.mask";
import { chickenSideCombMask } from "../../masks/bird/chicken/sideComb.mask";
import { chickenSideHeadMask } from "../../masks/bird/chicken/sideHead.mask";
import { chickenSideLegMask } from "../../masks/bird/chicken/sideLeg.mask";
import { chickenSideTailMask } from "../../masks/bird/chicken/sideTail.mask";
import { chickenSideWingMask } from "../../masks/bird/chicken/sideWing.mask";
import { BEAK, EYE, LEGS, dot, flat, shaded, standOn } from "../helpers";
import type { Simple } from "../types";

// The heights things stand at, in the chicken's own pixels (0 is the top of the picture). The feet end on one line in every view, so each view's
// legs start where its body ends: the front body is rounder and taller than the side one, and its legs shorter.
const SIDE_LEGS_Y = 9;
const FRONT_LEGS_Y = 10;
const SIDE_BODY_Y = 4;
const FRONT_BODY_Y = 5;
/** The top of the head, in every view, with the comb on top of it. */
const HEAD_Y = 1;
const COMB_Y = 0;
/** The eyes are one height in every view. */
const EYES_Y = 2;
const SIDE_BEAK_Y = 2;
const FRONT_BEAK_Y = 3;
const SIDE_WATTLE_Y = 4;
const SIDE_TAIL_Y = 2;
const BACK_TAIL_Y = 4;
const SIDE_WING_Y = 5;
const FRONT_WING_Y = 7;

export const chicken: Simple = {
    coats: ["white", "brown", "black", "golden", "grey"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        const comb = t.comb === "single";
        if (view === "side") {
            return [
                ...standOn(chickenSideLegMask, [{ x: 4 }, { x: 6 }], SIDE_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }),
                shaded(chickenSideTailMask, 0, SIDE_TAIL_Y, coat),
                shaded(chickenSideBodyMask, 1, SIDE_BODY_Y, coat),
                flat(chickenSideWingMask, 3, SIDE_WING_Y, coat, "shadow"),
                shaded(chickenSideHeadMask, 7, HEAD_Y, coat),
                ...(comb ? [flat(chickenSideCombMask, 8, COMB_Y, animalInk.comb, "base")] : []),
                flat(dot, 10, SIDE_BEAK_Y, BEAK, "base"),
                flat(dot, 9, SIDE_WATTLE_Y, animalInk.comb, "base"),
                flat(dot, 8, EYES_Y, EYE, "base")
            ];
        }
        const common = [...standOn(chickenFrontLegMask, [{ x: 3 }, { x: 7, mirror: true }], FRONT_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }), shaded(chickenFrontBodyMask, 2, FRONT_BODY_Y, coat)];
        const crown = [shaded(chickenFrontHeadMask, 3, HEAD_Y, coat), ...(comb ? [flat(chickenFrontCombMask, 5, COMB_Y, animalInk.comb, "base")] : [])];
        if (view === "back") return [...common, shaded(chickenBackTailMask, 4, BACK_TAIL_Y, coat), ...crown];
        return [
            ...common,
            flat(chickenFrontWingMask, 2, FRONT_WING_Y, coat, "shadow"),
            flat(chickenFrontWingMask, 9, FRONT_WING_Y, coat, "shadow"),
            ...crown,
            flat(chickenFrontBeakMask, 5, FRONT_BEAK_Y, BEAK, "base"),
            flat(dot, 4, EYES_Y, EYE, "base"),
            flat(dot, 7, EYES_Y, EYE, "base")
        ];
    }
};
