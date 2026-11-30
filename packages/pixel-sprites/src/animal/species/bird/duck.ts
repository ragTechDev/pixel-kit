import { animalCoats, type AnimalCoat } from "../../palette";
import { duckBackTailMask } from "../../masks/bird/duck/backTail.mask";
import { duckFrontBillMask } from "../../masks/bird/duck/frontBill.mask";
import { duckFrontBodyMask } from "../../masks/bird/duck/frontBody.mask";
import { duckFrontHeadMask } from "../../masks/bird/duck/frontHead.mask";
import { duckFrontLegMask } from "../../masks/bird/duck/frontLeg.mask";
import { duckSideBillMask } from "../../masks/bird/duck/sideBill.mask";
import { duckSideBodyMask } from "../../masks/bird/duck/sideBody.mask";
import { duckSideHeadMask } from "../../masks/bird/duck/sideHead.mask";
import { duckSideLegMask } from "../../masks/bird/duck/sideLeg.mask";
import { duckSideTailMask } from "../../masks/bird/duck/sideTail.mask";
import { duckSideWingMask } from "../../masks/bird/duck/sideWing.mask";
import { BEAK, EYE, LEGS, dot, flat, shaded, standOn } from "../helpers";
import type { Simple } from "../types";

// The heights things stand at, in the duck's own pixels (0 is the top of the picture). The legs start below the body in every view, and the feet
// end on one line.
const LEGS_Y = 9;
const SIDE_BODY_Y = 4;
const FRONT_BODY_Y = 5;
const SIDE_HEAD_Y = 2;
const FRONT_HEAD_Y = 1;
const SIDE_EYE_Y = 3;
const FRONT_EYES_Y = 2;
/** The bill is at the same height in the side and the front view. */
const BILL_Y = 3;
const SIDE_TAIL_Y = 3;
const BACK_TAIL_Y = 4;
const SIDE_WING_Y = 5;

export const duck: Simple = {
    coats: ["white", "yellow", "brown", "black"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        if (view === "side") {
            return [
                ...standOn(duckSideLegMask, [{ x: 4 }, { x: 6 }], LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }),
                shaded(duckSideTailMask, 0, SIDE_TAIL_Y, coat),
                shaded(duckSideBodyMask, 1, SIDE_BODY_Y, coat),
                flat(duckSideWingMask, 3, SIDE_WING_Y, coat, "shadow"),
                shaded(duckSideHeadMask, 7, SIDE_HEAD_Y, coat),
                flat(duckSideBillMask, 10, BILL_Y, BEAK, "base"),
                flat(dot, 8, SIDE_EYE_Y, EYE, "base")
            ];
        }
        const common = [...standOn(duckFrontLegMask, [{ x: 3 }, { x: 7, mirror: true }], LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }), shaded(duckFrontBodyMask, 2, FRONT_BODY_Y, coat)];
        if (view === "back") return [...common, shaded(duckBackTailMask, 4, BACK_TAIL_Y, coat), shaded(duckFrontHeadMask, 3, FRONT_HEAD_Y, coat)];
        return [...common, shaded(duckFrontHeadMask, 3, FRONT_HEAD_Y, coat), flat(duckFrontBillMask, 4, BILL_Y, BEAK, "base"), flat(dot, 4, FRONT_EYES_Y, EYE, "base"), flat(dot, 7, FRONT_EYES_Y, EYE, "base")];
    }
};
