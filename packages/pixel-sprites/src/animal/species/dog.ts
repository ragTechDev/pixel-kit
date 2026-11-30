import { animalCoats, type AnimalCoat } from "../palette";
import { dogBackTailMask } from "../masks/dog/backTail.mask";
import { dogFrontBodyMask } from "../masks/dog/frontBody.mask";
import { dogFrontEarFloppyMask } from "../masks/dog/frontEarFloppy.mask";
import { dogFrontEarPointedMask } from "../masks/dog/frontEarPointed.mask";
import { dogFrontHeadMask } from "../masks/dog/frontHead.mask";
import { dogFrontLegMask } from "../masks/dog/frontLeg.mask";
import { dogFrontSnoutMask } from "../masks/dog/frontSnout.mask";
import { dogSideBodyMask } from "../masks/dog/sideBody.mask";
import { dogSideEarFloppyMask } from "../masks/dog/sideEarFloppy.mask";
import { dogSideEarPointedMask } from "../masks/dog/sideEarPointed.mask";
import { dogSideHeadMask } from "../masks/dog/sideHead.mask";
import { dogSideLegMask } from "../masks/dog/sideLeg.mask";
import { dogSideSnoutMask } from "../masks/dog/sideSnout.mask";
import { dogSideTailMask } from "../masks/dog/sideTail.mask";
import { EYE, NOSE, dot, flat, shaded, standOn } from "./helpers";
import type { AnimalPart, Simple } from "./types";

// The heights things stand at, in the dog's own pixels (0 is the top of the picture). Each view's legs start where its body ends, so the feet
// meet one line: the front view's body is lower, as the head is above it, and its legs shorter.
const SIDE_LEGS_Y = 10;
const FRONT_LEGS_Y = 12;
const SIDE_BODY_Y = 5;
const FRONT_BODY_Y = 7;
const SIDE_HEAD_Y = 2;
const FRONT_HEAD_Y = 1;
/** The eyes are one height in every view. */
const EYES_Y = 3;
/** The snout and the nose at its tip. */
const SIDE_SNOUT_Y = 4;
const FRONT_SNOUT_Y = 5;
const SIDE_NOSE_Y = SIDE_SNOUT_Y;
const FRONT_NOSE_Y = FRONT_SNOUT_Y;
/** Floppy ears hang from the head, and pointed ones stand above it. */
const SIDE_FLOPPY_EAR_Y = 3;
const SIDE_POINTED_EAR_Y = 0;
const FRONT_FLOPPY_EAR_Y = 2;
const FRONT_POINTED_EAR_Y = 0;
const SIDE_TAIL_Y = 4;
const BACK_TAIL_Y = 7;

export const dog: Simple = {
    coats: ["brown", "black", "white", "golden", "grey", "ginger"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        const floppy = t.ears === "floppy";
        if (view === "side") {
            return [
                ...standOn(dogSideLegMask, [{ x: 3 }, { x: 10 }], SIDE_LEGS_Y, coat, "base", view, pose, { left: [0], right: [1] }),
                shaded(dogSideTailMask, 0, SIDE_TAIL_Y, coat),
                shaded(dogSideBodyMask, 2, SIDE_BODY_Y, coat),
                shaded(dogSideHeadMask, 10, SIDE_HEAD_Y, coat),
                shaded(floppy ? dogSideEarFloppyMask : dogSideEarPointedMask, 10, floppy ? SIDE_FLOPPY_EAR_Y : SIDE_POINTED_EAR_Y, coat),
                shaded(dogSideSnoutMask, 14, SIDE_SNOUT_Y, coat),
                flat(dot, 16, SIDE_NOSE_Y, NOSE, "base"),
                flat(dot, 13, EYES_Y, EYE, "base")
            ];
        }
        const ears = (): AnimalPart[] =>
            floppy
                ? [shaded(dogFrontEarFloppyMask, 3, FRONT_FLOPPY_EAR_Y, coat), shaded(dogFrontEarFloppyMask, 13, FRONT_FLOPPY_EAR_Y, coat)]
                : [shaded(dogFrontEarPointedMask, 5, FRONT_POINTED_EAR_Y, coat), shaded(dogFrontEarPointedMask, 11, FRONT_POINTED_EAR_Y, coat)];
        const common = [...standOn(dogFrontLegMask, [{ x: 5 }, { x: 11 }], FRONT_LEGS_Y, coat, "base", view, pose, { left: [0], right: [1] }), shaded(dogFrontBodyMask, 5, FRONT_BODY_Y, coat)];
        if (view === "back") return [...common, shaded(dogBackTailMask, 8, BACK_TAIL_Y, coat), ...ears(), shaded(dogFrontHeadMask, 5, FRONT_HEAD_Y, coat)];
        return [
            ...common,
            shaded(dogFrontHeadMask, 5, FRONT_HEAD_Y, coat),
            ...ears(),
            shaded(dogFrontSnoutMask, 7, FRONT_SNOUT_Y, coat),
            flat(dot, 8, FRONT_NOSE_Y, NOSE, "base"),
            flat(dot, 9, FRONT_NOSE_Y, NOSE, "base"),
            flat(dot, 7, EYES_Y, EYE, "base"),
            flat(dot, 10, EYES_Y, EYE, "base")
        ];
    }
};
