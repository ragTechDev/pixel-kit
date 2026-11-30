import { mirrorMask } from "../../../core/maskUtils";
import { animalCoats, animalInk, type AnimalCoat } from "../../palette";
import { chickenBackTailMask } from "../../masks/bird/chicken/backTail.mask";
import { chickenFrontBeakMask } from "../../masks/bird/chicken/frontBeak.mask";
import { chickenFrontBodyMask } from "../../masks/bird/chicken/frontBody.mask";
import { chickenFrontCombMask } from "../../masks/bird/chicken/frontComb.mask";
import { chickenFrontHeadMask } from "../../masks/bird/chicken/frontHead.mask";
import { chickenFrontLegMask } from "../../masks/bird/chicken/frontLeg.mask";
import { chickenFrontWattleMask } from "../../masks/bird/chicken/frontWattle.mask";
import { chickenFrontWingMask } from "../../masks/bird/chicken/frontWing.mask";
import { chickenSideBodyMask } from "../../masks/bird/chicken/sideBody.mask";
import { chickenSideCombMask } from "../../masks/bird/chicken/sideComb.mask";
import { chickenSideHeadMask } from "../../masks/bird/chicken/sideHead.mask";
import { chickenSideLegMask } from "../../masks/bird/chicken/sideLeg.mask";
import { chickenSideTailMask } from "../../masks/bird/chicken/sideTail.mask";
import { chickenSideWattleMask } from "../../masks/bird/chicken/sideWattle.mask";
import { chickenSideWingMask } from "../../masks/bird/chicken/sideWing.mask";
import { chickenWingHangMask } from "../../masks/bird/chicken/wingHang.mask";
import { chickenWingDownMask } from "../../masks/bird/chicken/wingDown.mask";
import { chickenWingOutMask } from "../../masks/bird/chicken/wingOut.mask";
import { chickenWingUpMask } from "../../masks/bird/chicken/wingUp.mask";
import { BEAK, EYE, LEGS, dot, flat, shaded, standOn } from "../helpers";
import { animalWingPoses, type Simple } from "../types";

// The heights things stand at, in the chicken's own pixels (0 is the top of the picture). The feet end on one line in every view, so each view's
// legs start where its body ends: the front body is rounder and taller than the side one, and its legs shorter.
const SIDE_LEGS_Y = 9;
const FRONT_LEGS_Y = 10;
const SIDE_BODY_Y = 4;
const FRONT_BODY_Y = 4;
/** The top of the head, in every view, with the comb on top of it. */
const HEAD_Y = 1;
/** The comb is three rows tall and two across in every view, and stands on the row above the outline of the head, so a pixel of it shows over the top of the head and two rows of it are over the head itself. */
const COMB_Y = -1;
/** The eyes are one height in every view. */
const EYES_Y = 2;
/** The beak is one row under the eyes, in the front and the side view. */
const BEAK_Y = EYES_Y + 1;
/** The wattle hangs from under the beak, two rows long, in the side view as in the front view, in the red of the comb. */
const WATTLE_Y = BEAK_Y + 1;
const SIDE_TAIL_Y = 2;
const BACK_TAIL_Y = 4;
const SIDE_WING_Y = 5;
const FRONT_WING_Y = 7;
// A wing that is not folded is a shape of its own, with an outline, and the same wing at every angle: it is turned about the shoulder, which is at the row `WING_ROOT_Y`, where it
// joins the body, and at the end of the mask nearest the body. Raised, its four rows end on that row; spread out, its one row is that row; lowered, its four rows
// start on it. From the front and from behind there is a wing on each side, the right one the left one turned round; from the side there is the near one, which points back.
const WING_ROOT_Y = 6;
const wingAt = {
    // Loose from her body but still hanging, a little out from it and not so long: the first of the wings opening from rest.
    hang: { mask: chickenWingHangMask, y: WING_ROOT_Y },
    up: { mask: chickenWingUpMask, y: WING_ROOT_Y - 3 },
    out: { mask: chickenWingOutMask, y: WING_ROOT_Y },
    down: { mask: chickenWingDownMask, y: WING_ROOT_Y }
} as const;
/** Where the shoulder end of a wing is: the column of the mask that is next to the body, the left edge of the front body (at 2) from the front, and the shoulder from the side. */
const FRONT_WING_ROOT_X = 1;
const SIDE_WING_ROOT_X = 4;

export const chicken: Simple = {
    coats: ["white", "brown", "black", "golden", "grey"],
    wingPoses: animalWingPoses,
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        const comb = t.comb === "single";
        if (view === "side") {
            return [
                ...standOn(chickenSideLegMask, [{ x: 4 }, { x: 6 }], SIDE_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }),
                shaded(chickenSideTailMask, 0, SIDE_TAIL_Y, coat),
                shaded(chickenSideBodyMask, 1, SIDE_BODY_Y, coat),
                // Folded, the wing is a mark of a darker tone on the body; spread or raised it is a shape of its own over the body.
                ...(t.wingPose === "folded" ? [flat(chickenSideWingMask, 3, SIDE_WING_Y, coat, "shadow")] : [shaded(wingAt[t.wingPose].mask, SIDE_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, coat)]),
                shaded(chickenSideHeadMask, 6, HEAD_Y, coat),
                ...(comb ? [flat(chickenSideCombMask, 8, COMB_Y, animalInk.comb, "base")] : []),
                flat(dot, 10, BEAK_Y, BEAK, "base"),
                flat(chickenSideWattleMask, 9, WATTLE_Y, animalInk.comb, "base"),
                flat(dot, 8, EYES_Y, EYE, "base")
            ];
        }
        // Spread or raised, a wing on each side is drawn behind the body, which covers where it joins; the right one is the left one turned round.
        const wings = t.wingPose === "folded" ? [] : [shaded(wingAt[t.wingPose].mask, FRONT_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, coat), shaded(mirrorMask(wingAt[t.wingPose].mask), 2 + 8, wingAt[t.wingPose].y, coat)];
        const common = [...standOn(chickenFrontLegMask, [{ x: 3 }, { x: 7, mirror: true }], FRONT_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }), ...wings, shaded(chickenFrontBodyMask, 2, FRONT_BODY_Y, coat)];
        const crown = [shaded(chickenFrontHeadMask, 3, HEAD_Y, coat), ...(comb ? [flat(chickenFrontCombMask, 5, COMB_Y, animalInk.comb, "base")] : [])];
        if (view === "back") return [...common, shaded(chickenBackTailMask, 4, BACK_TAIL_Y, coat), ...crown];
        return [
            ...common,
            ...(t.wingPose === "folded" ? [flat(chickenFrontWingMask, 2, FRONT_WING_Y, coat, "shadow"), flat(chickenFrontWingMask, 9, FRONT_WING_Y, coat, "shadow")] : []),
            ...crown,
            flat(chickenFrontBeakMask, 5, BEAK_Y, BEAK, "base"),
            flat(chickenFrontWattleMask, 5, WATTLE_Y, animalInk.comb, "base"),
            flat(dot, 4, EYES_Y, EYE, "base"),
            flat(dot, 7, EYES_Y, EYE, "base")
        ];
    }
};
