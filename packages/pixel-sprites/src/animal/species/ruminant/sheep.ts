import type { LegPose } from "../../../avatar/legPoses";
import type { PixelMask } from "../../../core/maskUtils";
import type { Ramp } from "../../../core/sprite";
import { animalCoats, animalGrass, animalInk, type AnimalCoat } from "../../palette";
import { ruminantBackTailMask } from "../../masks/ruminant/backTail.mask";
import { ruminantBubbleLargeMask } from "../../masks/ruminant/bubbleLarge.mask";
import { ruminantBubbleSmallMask } from "../../masks/ruminant/bubbleSmall.mask";
import { ruminantClosedEyeMask } from "../../masks/ruminant/closedEye.mask";
import { ruminantFrontBlushMask } from "../../masks/ruminant/frontBlush.mask";
import { ruminantFrontEarMask } from "../../masks/ruminant/frontEar.mask";
import { ruminantFrontLegMask } from "../../masks/ruminant/frontLeg.mask";
import { ruminantFrontTongueMask } from "../../masks/ruminant/frontTongue.mask";
import { ruminantGrassLongMask } from "../../masks/ruminant/grassLong.mask";
import { ruminantGrassMidMask } from "../../masks/ruminant/grassMid.mask";
import { ruminantGrassShortMask } from "../../masks/ruminant/grassShort.mask";
import { ruminantSideEarMask } from "../../masks/ruminant/sideEar.mask";
import { ruminantSideLegMask } from "../../masks/ruminant/sideLeg.mask";
import { ruminantSideTailMask } from "../../masks/ruminant/sideTail.mask";
import { sheepBackBodyMask } from "../../masks/ruminant/sheep/backBody.mask";
import { sheepFrontBodyMask } from "../../masks/ruminant/sheep/frontBody.mask";
import { sheepFrontHeadMask } from "../../masks/ruminant/sheep/frontHead.mask";
import { sheepFrontWoolMask } from "../../masks/ruminant/sheep/frontWool.mask";
import { sheepSideBodyMask } from "../../masks/ruminant/sheep/sideBody.mask";
import { sheepSideHeadMask } from "../../masks/ruminant/sheep/sideHead.mask";
import { sheepSideTongueMask } from "../../masks/ruminant/sheep/sideTongue.mask";
import { sheepSideWoolMask } from "../../masks/ruminant/sheep/sideWool.mask";
import { LEG_SWING, cow } from "./cow";
import { EYE, dot, eye, flat, own, shaded, standOn, swish } from "../helpers";
import type { AnimalGroup, AnimalPart, AnimalTraits, AnimalView, Species } from "../types";
import { curlsOn } from "./wool";

// A sheep is a cow at about three quarters of the size, in a fleece: her body is 19 pixels long and 15 high where a cow's is 25 and 20, so she comes up to
// a cow's shoulder. She is built the same way, from the same heights in every view, and uses the cow's legs, ears, tail, tongue, bubbles and grass. The
// fleece is the body and a puff on her head; her face, ears and legs are the colour of her face, not her wool.
/** The top of the body, in every view. */
const BODY_Y = 0;
/** Where the legs start, in every view. The body comes down over their tops. */
const LEGS_Y = 14;
/** The top of the head, in the front and the side view. */
const HEAD_Y = 2;
/** The top of the puff of wool on her head: a row above it. */
const WOOL_Y = HEAD_Y - 1;
/** The top of the ears, which stick out from the sides of her head, a little below its top. */
const EAR_Y = HEAD_Y + 2;
/** The eyes, and the nostrils, a fainter shade of her face, are at one height from the front and from the side. */
const EYES_Y = HEAD_Y + 4;
const NOSTRILS_Y = HEAD_Y + 7;
/** The cheeks, low on the face. */
const BLUSH_Y = HEAD_Y + 6;
/** The tail, a short one, in the middle of the body's height from the side and from behind. */
const SIDE_TAIL_Y = 5;
const BACK_TAIL_Y = 6;
/** How far the tip of the tail swings to each side while she walks, in columns. */
const SWISH = 2;
/** How far the ears are flicked up or down in a wiggle. */
const EAR_FLICK = 1;
/** Where a tuft of grass hangs from the mouth: at the bottom of her face, at the front of it from the side and in the middle from the front. */
const GRASS_Y = HEAD_Y + 8;
const SIDE_GRASS_X = 20;
const FRONT_GRASS_X = 10;

/** The line of her snout, a row under the nostrils and exactly between them: two pixels wide from the front, where the nostrils are four apart, and three from the side, where they are five apart. */
const frontSnout: PixelMask = ["11"];
const sideSnout: PixelMask = ["111"];

// The legs are the cow's. From the side the back pair and the front pair; from the front one on each side, the right one the left one mirrored.
const sideLegs = [{ x: 4 }, { x: 7 }, { x: 12 }, { x: 15 }];
const frontLegs = [{ x: 6 }, { x: 14, mirror: true }];

/** The colour of her face, ears and legs, for each fleece: a lighter or a darker one than the wool, so the face shows. */
const faces: Record<string, Ramp> = {
    white: animalCoats.tan,
    cream: animalCoats.tan,
    grey: animalCoats.brown,
    brown: animalCoats.tan,
    black: animalCoats.grey
};

export const sheep: Species = {
    // The first is the default.
    coats: ["white", "cream", "grey", "brown", "black"],
    // She holds her head as a cow does, and chews as a cow does.
    headOffset: cow.headOffset,
    eatOffset: cow.eatOffset,
    groups: (view, pose, t) => groupsOf(view, pose, t)
};

function groupsOf(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    const wool = animalCoats[t.coat as AnimalCoat];
    const face = faces[t.coat] ?? animalCoats.tan;
    const cheeks = animalInk.muzzle;
    // The curls of the fleece: dashes in the shadow tone over the body and the puff on her head.
    const curls = (mask: readonly string[], x: number, y: number): AnimalPart => flat(curlsOn(mask), x, y, wool, "shadow");
    // Ears flicked up or down move on their own, a pixel, in the head group; flicked up they also go a pixel outward.
    const flick = t.earPose === "up" ? -EAR_FLICK : t.earPose === "down" ? EAR_FLICK : 0;
    const out = t.earPose === "up" ? EAR_FLICK : 0;
    // Eating: her mouth moves a pixel to one side and the other as she chews, with the nostrils and the tuft of grass in her mouth.
    const chew = t.eatPose === "chew" ? 1 : t.eatPose === "chew2" ? -1 : 0;
    const tuft = (x: number): AnimalPart[] =>
        t.eatPose === "none" ? [] : [flat(t.eatPose === "reach" ? ruminantGrassLongMask : t.eatPose === "chew" ? ruminantGrassMidMask : ruminantGrassShortMask, x + chew, GRASS_Y, own(animalGrass[t.grass]), "base")];
    // Closed eyes are a line a pixel lower than the open ones, a little wider; a tongue is out under her chin; and a snot bubble is a ring round one nostril.
    const closed = t.eyePose === "closed";
    const eyeAt = (x: number, closedX: number): AnimalPart => (closed ? flat(ruminantClosedEyeMask, closedX, EYES_Y + 1, EYE, "base") : flat(eye, x, EYES_Y, EYE, "base"));
    const tongue = (mask: readonly string[], mouthWidth: number, mouthX: number): AnimalPart[] => {
        if (t.tonguePose === "in") return [];
        const rows = t.tonguePose === "peek" ? Math.ceil(mask.length / 3) : t.tonguePose === "half" ? Math.ceil((2 * mask.length) / 3) : mask.length;
        const x = mouthX + Math.floor((mouthWidth - mask[0].length) / 2);
        // Under her chin, where the face ends.
        return [flat(mask.slice(0, rows), x + chew, HEAD_Y + 10, own(animalInk.tongue), "base")];
    };
    const bubble = (nostrils: readonly [number, number]): AnimalPart[] => {
        if (t.snot === "none") return [];
        const nx = nostrils[t.snotNostril === "left" ? 0 : 1] + chew;
        return t.snot === "small"
            ? [flat(ruminantBubbleSmallMask, nx - 1, NOSTRILS_Y - 1, own(animalInk.bubble), "base")]
            : [flat(ruminantBubbleLargeMask, nx - 2, NOSTRILS_Y - 2, own(animalInk.bubble), "base")];
    };
    // A short tail, bent for the swing like the cow's; a sheep standing still swings it with its tail pose.
    const lean = t.tailPose === "left" ? -SWISH : t.tailPose === "right" ? SWISH : pose === "contactLeft" ? -SWISH : pose === "contactRight" ? SWISH : 0;
    const tail = (mask: readonly string[], x: number, y: number, ramp: Ramp, tone?: keyof Ramp): AnimalPart => ({
        ...(tone ? flat(swish(mask, lean, SWISH), x - SWISH, y, ramp, tone) : shaded(swish(mask, lean, SWISH), x - SWISH, y, ramp)),
        sway: { base: mask, lean, reach: SWISH }
    });
    // Her legs are the colour of her face, outlined like the cow's.
    const legs = (): AnimalPart[] =>
        view === "side"
            ? standOn(ruminantSideLegMask, sideLegs, LEGS_Y, face, "outline", view, pose, { left: [0, 3], right: [1, 2] }, LEG_SWING)
            : standOn(ruminantFrontLegMask, frontLegs, LEGS_Y, face, "outline", view, pose, { left: [0], right: [1] });

    if (view === "side") {
        return [
            {
                name: "body",
                parts: [...legs(), tail(ruminantSideTailMask, 0, SIDE_TAIL_Y, wool), shaded(sheepSideBodyMask, 2, BODY_Y, wool), curls(sheepSideBodyMask, 2, BODY_Y)]
            },
            {
                name: "head",
                parts: [
                    // Both ears, one at each upper corner of the head, drawn behind it.
                    shaded(ruminantSideEarMask, 12 - out, EAR_Y + flick, face),
                    shaded(ruminantSideEarMask, 21 + out, EAR_Y + flick, face),
                    shaded(sheepSideHeadMask, 14, HEAD_Y, face),
                    shaded(sheepSideWoolMask, 15, WOOL_Y, wool),
                    ...tuft(SIDE_GRASS_X),
                    // Cheeks: the near one on the side of her face, and the far one a pixel showing past it.
                    flat(ruminantFrontBlushMask, 15, BLUSH_Y, cheeks, "shadow"),
                    flat(dot, 24, BLUSH_Y, cheeks, "shadow"),
                    ...tongue(sheepSideTongueMask, 6, 18),
                    eyeAt(17, 16),
                    eyeAt(22, 22),
                    flat(dot, 19 + chew, NOSTRILS_Y, face, "shadow"),
                    flat(dot, 23 + chew, NOSTRILS_Y, face, "shadow"),
                    flat(sideSnout, 20 + chew, NOSTRILS_Y + 1, face, "shadow"),
                    ...bubble([19, 23])
                ]
            }
        ];
    }
    const ears = [shaded(ruminantFrontEarMask, 4 - out, EAR_Y + flick, face), shaded(ruminantFrontEarMask, 17 + out, EAR_Y + flick, face)];
    if (view === "back") {
        return [
            // Seen from behind the head is behind the body: the ears are where they are from the front, and the body is drawn over them.
            { name: "head", parts: [...ears, shaded(sheepFrontWoolMask, 6, WOOL_Y, wool)] },
            {
                name: "body",
                parts: [...legs(), shaded(sheepBackBodyMask, 4, BODY_Y, wool), curls(sheepBackBodyMask, 4, BODY_Y), tail(ruminantBackTailMask, 12, BACK_TAIL_Y, wool, "outline")]
            }
        ];
    }
    return [
        { name: "body", parts: [...legs(), shaded(sheepFrontBodyMask, 4, BODY_Y, wool), curls(sheepFrontBodyMask, 4, BODY_Y)] },
        {
            name: "head",
            parts: [
                ...ears,
                shaded(sheepFrontHeadMask, 7, HEAD_Y, face),
                shaded(sheepFrontWoolMask, 6, WOOL_Y, wool),
                ...tuft(FRONT_GRASS_X),
                flat(ruminantFrontBlushMask, 7, BLUSH_Y, cheeks, "shadow"),
                flat(ruminantFrontBlushMask, 15, BLUSH_Y, cheeks, "shadow"),
                ...tongue(ruminantFrontTongueMask, 6, 9),
                eyeAt(9, 8),
                eyeAt(14, 14),
                flat(dot, 10 + chew, NOSTRILS_Y, face, "shadow"),
                flat(dot, 13 + chew, NOSTRILS_Y, face, "shadow"),
                flat(frontSnout, 11 + chew, NOSTRILS_Y + 1, face, "shadow"),
                ...bubble([10, 13])
            ]
        }
    ];
}
