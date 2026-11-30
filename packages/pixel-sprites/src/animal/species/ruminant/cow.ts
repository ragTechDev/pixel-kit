import type { LegPose } from "../../../avatar/legPoses";
import { brightness, rampFromHex, type HexColor } from "../../../core/customColor";
import type { Ramp } from "../../../core/sprite";
import { animalCoats, animalGrass, animalInk, type AnimalCoat } from "../../palette";
import { cowBackBodyMask } from "../../masks/ruminant/cow/backBody.mask";
import { ruminantBackTailMask } from "../../masks/ruminant/backTail.mask";
import { ruminantFrontBlushMask } from "../../masks/ruminant/frontBlush.mask";
import { cowFrontBodyMask } from "../../masks/ruminant/cow/frontBody.mask";
import { ruminantFrontEarMask } from "../../masks/ruminant/frontEar.mask";
import { cowFrontHeadMask } from "../../masks/ruminant/cow/frontHead.mask";
import { cowFrontHornMask } from "../../masks/ruminant/cow/frontHorn.mask";
import { ruminantFrontLegMask } from "../../masks/ruminant/frontLeg.mask";
import { cowFrontMuzzleMask } from "../../masks/ruminant/cow/frontMuzzle.mask";
import { cowSideBodyMask } from "../../masks/ruminant/cow/sideBody.mask";
import { ruminantSideEarMask } from "../../masks/ruminant/sideEar.mask";
import { cowSideHeadMask } from "../../masks/ruminant/cow/sideHead.mask";
import { cowSideHornMask } from "../../masks/ruminant/cow/sideHorn.mask";
import { ruminantSideLegMask } from "../../masks/ruminant/sideLeg.mask";
import { cowSideMuzzleMask } from "../../masks/ruminant/cow/sideMuzzle.mask";
import { ruminantBubbleLargeMask } from "../../masks/ruminant/bubbleLarge.mask";
import { ruminantBubbleSmallMask } from "../../masks/ruminant/bubbleSmall.mask";
import { ruminantClosedEyeMask } from "../../masks/ruminant/closedEye.mask";
import { ruminantFrontTongueMask } from "../../masks/ruminant/frontTongue.mask";
import { ruminantSideTongueMask } from "../../masks/ruminant/sideTongue.mask";
import { ruminantGrassLongMask } from "../../masks/ruminant/grassLong.mask";
import { ruminantGrassMidMask } from "../../masks/ruminant/grassMid.mask";
import { ruminantGrassShortMask } from "../../masks/ruminant/grassShort.mask";
import { ruminantSideTailMask } from "../../masks/ruminant/sideTail.mask";
import { EYE, HORN, NOSE, dot, eye, flat, own, shaded, standOn, swish } from "../helpers";
import { spotsOn } from "./spots";
import { atStage } from "./stages";
import { animalStages, type AnimalGroup, type AnimalPart, type AnimalTraits, type AnimalView, type Species } from "../types";

// The heights things stand at, in the cow's own pixels (0 is the top of its body). The front, side and back views are drawn from these, so a
// cow stays the same height as it turns and the same parts line up across views. A different view moves a part sideways, not up or down.
/** The top of the body, in every view. */
const BODY_Y = 0;
/** Where the legs start, in every view. The body comes down over their tops. */
const LEGS_Y = 19;
/** The top of the head, in the front and the side view. */
const HEAD_Y = 2;
/** The top of the ears from the front and from behind, where they are at one height. From the side an ear is at the top of the head. */
const FRONT_EAR_Y = 3;
/** The top of the horns from the front and from behind, just over the head. From the side they are higher, over the head's narrower top. */
const FRONT_HORN_Y = HEAD_Y - 1;
const SIDE_HORN_Y = HEAD_Y - 2;
/** The eyes, and the nostrils at the bottom of the muzzle, are at one height from the front and from the side. */
const EYES_Y = 7;
const NOSTRILS_Y = 12;
/** The first row of the muzzle you see. The front muzzle mask has a blank row above it, so it starts one row higher. */
const MUZZLE_Y = 10;
/** The tail, in the middle of the body's height from the side and from behind. */
const SIDE_TAIL_Y = 8;
const BACK_TAIL_Y = 10;
/** How far the tip of the tail swings to each side while the cow walks, in columns. The tail leans one way on one foot and the other way on the other, and hangs straight between. */
const SWISH = 2;
/** Spots on the face stay above the eyes: the rows of the head mask that are above the eyes. */
const FACE_SPOT_ROWS = { from: 0, to: EYES_Y - HEAD_Y - 1 };
/** How far the ears are flicked up or down in a wiggle. */
const EAR_FLICK = 1;
/** Where a tuft of grass hangs from the mouth: just under the muzzle's bottom row, at the front of it from the side and in the middle from the front. */
const GRASS_Y = MUZZLE_Y + 3;
const SIDE_GRASS_X = 26;
const FRONT_GRASS_X = 13;
/** The cheeks, beside the muzzle. */
const BLUSH_Y = 10;

/**
 * A cow walks on diagonals, a back leg and the front leg on the other side together, so a step lifts two legs from the side (the four legs
 * stand back pair then front pair) and one from the front or back.
 */
/**
 * How far the legs swing from the side as she walks, in pixels: the feet on the ground move back by this much between one pose and the next, so with a step
 * of the same distance (the cow's `stride` in the demo) her feet stay where they are on the ground instead of skating.
 */
export const LEG_SWING = 2;
const sideLegs = [{ x: 4 }, { x: 7 }, { x: 15 }, { x: 18 }];
// The right leg is the left one mirrored, so the notch in the foot is on the outside of each.
const frontLegs = [{ x: 8 }, { x: 19, mirror: true }];

/** The legs of a view in a pose, in the colour of the coat's outline. */
const legs = (view: AnimalView, pose: LegPose, coat: Ramp): AnimalPart[] =>
    view === "side"
        ? standOn(ruminantSideLegMask, sideLegs, LEGS_Y, coat, "outline", view, pose, { left: [0, 3], right: [1, 2] }, LEG_SWING)
        : standOn(ruminantFrontLegMask, frontLegs, LEGS_Y, coat, "outline", view, pose, { left: [0], right: [1] });

/** The colour of a coat's spots: light on a dark coat, and dark on a light one. */
const spotRamps: Record<string, Ramp> = {
    black: animalCoats.white,
    red: animalCoats.white,
    brown: animalCoats.white,
    white: animalInk.patch,
    cream: animalCoats.brown,
    tan: animalCoats.brown
};

/** The colour of her coat: a custom hex colour shaded the way an icon's is, or the coat's own fixed colour. */
const coatOf = (t: AnimalTraits): Ramp => (t.coatColor ? rampFromHex(t.coatColor as HexColor) : animalCoats[t.coat as AnimalCoat]);

export const cow: Species = {
    // The first is the default.
    coats: ["brown", "black", "red", "white", "cream", "tan"],
    headOffset(view, pose) {
        if (pose === "level") return { x: 0, y: 0 };
        // From the side the head is on the right: raised, it comes back a little and up; lowered, it goes forward and down to the grass.
        if (view === "side") return pose === "raised" ? { x: -1, y: -3 } : { x: 2, y: 4 };
        return { x: 0, y: pose === "raised" ? -3 : 3 };
    },
    // Chewing bobs the head: up a pixel on one chew and back on the next.
    eatOffset(_view, pose) {
        return { x: 0, y: pose === "chew" ? -1 : 0 };
    },
    stages: animalStages,
    // The cow at her stage of growth: drawn as an adult, then scaled (see `atStage`).
    groups(view, pose, t) {
        return atStage(adultGroups(view, pose, t), view, t.stage, coatOf(t));
    }
};

/** The groups of an adult cow, which every stage is made from. */
function adultGroups(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    {
        const coat = coatOf(t);
        // Spots, if it has any, are made from its seed and painted over the body and above the eyes of the face. Each shape gets its own (salt), so
        // the two sides of a cow differ, but the same cow is always the same.
        const spotRamp = t.coatColor ? (brightness(t.coatColor as HexColor) < 128 ? animalCoats.white : animalInk.patch) : (spotRamps[t.coat] ?? animalCoats.white);
        const bodySpots = (mask: readonly string[], x: number, salt: number): AnimalPart[] =>
            t.spots === "none" ? [] : [flat(spotsOn(mask, t.spots, t.spotSeed, salt), x, BODY_Y, spotRamp, "base")];
        const faceSpots = (mask: readonly string[], x: number, salt: number): AnimalPart[] =>
            t.spots === "none" ? [] : [flat(spotsOn(mask, t.spots, t.spotSeed, salt, { rows: FACE_SPOT_ROWS, size: "small" }), x, HEAD_Y, spotRamp, "base")];
        const horns = t.horns === "horns";
        // A step swings the tail by itself; a cow standing still swings it with its tail pose.
        // Ears flicked up or down move on their own, a pixel, in the head group; flicked up they also go a pixel outward.
        const flick = t.earPose === "up" ? -EAR_FLICK : t.earPose === "down" ? EAR_FLICK : 0;
        const out = t.earPose === "up" ? EAR_FLICK : 0;
        // Eating: the muzzle moves a pixel to one side and the other as she chews, with the nostrils and the tuft of grass in her mouth, which gets
        // shorter. The head is lowered by the eating itself.
        const chew = t.eatPose === "chew" ? 1 : t.eatPose === "chew2" ? -1 : 0;
        const tuft = (x: number): AnimalPart[] =>
            t.eatPose === "none" ? [] : [flat(t.eatPose === "reach" ? ruminantGrassLongMask : t.eatPose === "chew" ? ruminantGrassMidMask : ruminantGrassShortMask, x + chew, GRASS_Y, own(animalGrass[t.grass]), "base")];
        // Closed eyes are a line a pixel lower than the open ones, a little wider; a tongue is out under the muzzle; and a snot bubble is a ring round
        // one of the two nostrils, small or large.
        const closed = t.eyePose === "closed";
        const eyeAt = (x: number, closedX: number): AnimalPart => (closed ? flat(ruminantClosedEyeMask, closedX, EYES_Y + 1, EYE, "base") : flat(eye, x, EYES_Y, EYE, "base"));
        const tongue = (mask: readonly string[], muzzle: readonly string[], muzzleX: number): AnimalPart[] => {
            if (t.tonguePose === "in") return [];
            // It comes out a row at a time: the top third, two thirds, then all of it, centred on the muzzle.
            const rows = t.tonguePose === "peek" ? Math.ceil(mask.length / 3) : t.tonguePose === "half" ? Math.ceil((2 * mask.length) / 3) : mask.length;
            const x = muzzleX + Math.floor((muzzle[0].length - mask[0].length) / 2);
            return [flat(mask.slice(0, rows), x + chew, MUZZLE_Y + 4, own(animalInk.tongue), "base")];
        };
        const bubble = (nostrils: readonly [number, number]): AnimalPart[] => {
            if (t.snot === "none") return [];
            const nx = nostrils[t.snotNostril === "left" ? 0 : 1] + chew;
            return t.snot === "small"
                ? [flat(ruminantBubbleSmallMask, nx - 1, NOSTRILS_Y - 1, own(animalInk.bubble), "base")]
                : [flat(ruminantBubbleLargeMask, nx - 2, NOSTRILS_Y - 2, own(animalInk.bubble), "base")];
        };
        // A tail is bent for the swing; it also records the straight tail and the swing, for the growth stages to scale (see `atStage`).
        const tail = (mask: readonly string[], x: number, y: number, ramp: Ramp, tone?: keyof Ramp): AnimalPart => ({
            ...(tone ? flat(swish(mask, lean, SWISH), x - SWISH, y, ramp, tone) : shaded(swish(mask, lean, SWISH), x - SWISH, y, ramp)),
            sway: { base: mask, lean, reach: SWISH }
        });
        const lean = t.tailPose === "left" ? -SWISH : t.tailPose === "right" ? SWISH : pose === "contactLeft" ? -SWISH : pose === "contactRight" ? SWISH : 0;
        const cheeks = animalInk.muzzle;
        if (view === "side") {
            return [
                {
                    name: "body",
                    parts: [
                        ...legs(view, pose, coat),
                        tail(ruminantSideTailMask, 0, SIDE_TAIL_Y, coat),
                        shaded(cowSideBodyMask, 2, BODY_Y, coat),
                        ...bodySpots(cowSideBodyMask, 2, 1)
                    ]
                },
                {
                    name: "head",
                    parts: [
                        ...(horns ? [flat(cowSideHornMask, 20, SIDE_HORN_Y, HORN, "base"), flat(cowSideHornMask, 28, SIDE_HORN_Y, HORN, "base")] : []),
                        // Both ears, one at each upper corner of the head, drawn behind it.
                        shaded(ruminantSideEarMask, 16 - out, HEAD_Y + flick, coat),
                        shaded(ruminantSideEarMask, 29 + out, HEAD_Y + flick, coat),
                        shaded(cowSideHeadMask, 18, HEAD_Y, coat),
                        ...faceSpots(cowSideHeadMask, 18, 5),
                        shaded(cowSideMuzzleMask, 21 + chew, MUZZLE_Y, animalInk.muzzle),
                        ...tuft(SIDE_GRASS_X),
                        // Cheeks, as in the front view: the near one beside the muzzle, and the far one a pixel showing past it.
                        flat(ruminantFrontBlushMask, 19, BLUSH_Y, cheeks, "shadow"),
                        flat(dot, 32, BLUSH_Y, cheeks, "shadow"),
                        // Two eyes and two nostrils, at the same height as in the front view but closer together because the face is turned.
                        ...tongue(ruminantSideTongueMask, cowSideMuzzleMask, 21),
                        eyeAt(22, 22),
                        eyeAt(29, 28),
                        flat(dot, 23 + chew, NOSTRILS_Y, NOSE, "base"),
                        flat(dot, 30 + chew, NOSTRILS_Y, NOSE, "base"),
                        ...bubble([23, 30])
                    ]
                }
            ];
        }
        const standing = legs(view, pose, coat);
        const ears = [shaded(ruminantFrontEarMask, 7 - out, FRONT_EAR_Y + flick, coat), shaded(ruminantFrontEarMask, 20 + out, FRONT_EAR_Y + flick, coat)];
        const crown = (y: number) => (horns ? [flat(cowFrontHornMask, 9, y, HORN, "base"), flat(cowFrontHornMask, 19, y, HORN, "base")] : []);
        if (view === "back") {
            return [
                // Seen from behind the head is behind the body: the ears and horns are where they are from the front, and the body is drawn over them.
                { name: "head", parts: [...ears, ...crown(FRONT_HORN_Y)] },
                { name: "body", parts: [...standing, shaded(cowBackBodyMask, 4, BODY_Y, coat), ...bodySpots(cowBackBodyMask, 4, 2), tail(ruminantBackTailMask, 14, BACK_TAIL_Y, coat, "outline")] }
            ];
        }
        return [
            { name: "body", parts: [...standing, shaded(cowFrontBodyMask, 4, BODY_Y, coat), ...bodySpots(cowFrontBodyMask, 4, 3)] },
            {
                name: "head",
                parts: [
                    ...ears,
                    shaded(cowFrontHeadMask, 6, HEAD_Y, coat),
                    ...crown(FRONT_HORN_Y),
                    ...faceSpots(cowFrontHeadMask, 6, 4),
                    shaded(cowFrontMuzzleMask, 10 + chew, MUZZLE_Y - 1, animalInk.muzzle),
                    ...tuft(FRONT_GRASS_X),
                    flat(ruminantFrontBlushMask, 8, BLUSH_Y, cheeks, "shadow"),
                    flat(ruminantFrontBlushMask, 20, BLUSH_Y, cheeks, "shadow"),
                    ...tongue(ruminantFrontTongueMask, cowFrontMuzzleMask, 10),
                    eyeAt(11, 11),
                    eyeAt(18, 17),
                    flat(dot, 11 + chew, NOSTRILS_Y, NOSE, "base"),
                    flat(dot, 18 + chew, NOSTRILS_Y, NOSE, "base"),
                    ...bubble([11, 18])
                ]
            }
        ];
    }
}
