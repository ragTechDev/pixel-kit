import type { PixelMask } from "../../../core/maskUtils";
import type { LegPose } from "../../../avatar/legPoses";
import { lightenHex, rampFromHex, type HexColor } from "../../../core/customColor";
import type { Ramp } from "../../../core/sprite";
import { animalCoats, animalGrass, animalInk, sheepFaces, sheepSkins, type AnimalCoat } from "../../palette";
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
import { sheepBackBodyPatchyMask } from "../../masks/ruminant/sheep/backBodyPatchy.mask";
import { sheepFrontBodyPatchyMask } from "../../masks/ruminant/sheep/frontBodyPatchy.mask";
import { sheepFrontWoolPatchyMask } from "../../masks/ruminant/sheep/frontWoolPatchy.mask";
import { sheepSideBodyPatchyMask } from "../../masks/ruminant/sheep/sideBodyPatchy.mask";
import { sheepSideWoolPatchyMask } from "../../masks/ruminant/sheep/sideWoolPatchy.mask";
import { sheepBackBodyGrowingMask } from "../../masks/ruminant/sheep/backBodyGrowing.mask";
import { sheepBackBodyShornMask } from "../../masks/ruminant/sheep/backBodyShorn.mask";
import { sheepFrontBodyGrowingMask } from "../../masks/ruminant/sheep/frontBodyGrowing.mask";
import { sheepFrontBodyShornMask } from "../../masks/ruminant/sheep/frontBodyShorn.mask";
import { sheepFrontWoolGrowingMask } from "../../masks/ruminant/sheep/frontWoolGrowing.mask";
import { sheepSideBodyGrowingMask } from "../../masks/ruminant/sheep/sideBodyGrowing.mask";
import { sheepSideBodyShornMask } from "../../masks/ruminant/sheep/sideBodyShorn.mask";
import { sheepSideWoolGrowingMask } from "../../masks/ruminant/sheep/sideWoolGrowing.mask";
import { sheepFrontBodyMask } from "../../masks/ruminant/sheep/frontBody.mask";
import { sheepFrontHeadMask } from "../../masks/ruminant/sheep/frontHead.mask";
import { sheepFrontWoolMask } from "../../masks/ruminant/sheep/frontWool.mask";
import { sheepSideBodyMask } from "../../masks/ruminant/sheep/sideBody.mask";
import { sheepSideHeadMask } from "../../masks/ruminant/sheep/sideHead.mask";
import { sheepLambTongueMask } from "../../masks/ruminant/sheep/lambTongue.mask";
import { sheepSideTongueMask } from "../../masks/ruminant/sheep/sideTongue.mask";
import { sheepSideWoolMask } from "../../masks/ruminant/sheep/sideWool.mask";
import { LEG_SWING, cow } from "./cow";
import { BODY_Y, EAR_FLICK, HEAD_Y, SWISH } from "./layout";
import { atSheepStage } from "./stages";
import { EYE, dot, eye, flat, own, shaded, standOn, swish } from "../helpers";
import { animalFleeces, sheepStages, type AnimalFleece, type AnimalGroup, type AnimalPart, type AnimalTraits, type AnimalView, type Species } from "../types";
import { curlsOn } from "./wool";

// A sheep is a cow at about three quarters of the size, in a fleece: her body is 19 pixels long and 15 high where a cow's is 25 and 20, so she comes up to
// a cow's shoulder. She is built the same way, from the same heights in every view, and uses the cow's legs, ears, tail, tongue, bubbles and grass. The
// fleece is the body and a puff on her head; her face, ears and legs are the colour of her face, not her wool.
/** Where the legs start, in every view. The body comes down over their tops. */
const LEGS_Y = 14;
/** The top of the puff of wool on her head: a row above it. */
const WOOL_Y = HEAD_Y - 1;
/** The top of the ears, which stick out from the sides of her head, a little below its top. */
const EAR_Y = HEAD_Y + 2;
/** The eyes, and the nostrils, a fainter shade of her face, are at one height from the front and from the side. */
const EYES_Y = HEAD_Y + 4;
const NOSTRILS_Y = HEAD_Y + 7;
/** The cheeks, low on the face. */
const BLUSH_Y = HEAD_Y + 6;

// Where parts go across, in the sheep's own pixels. The front and the back view share the ears; the side view has its own.
/** The left edge of the head, from the front and from the side. */
const FRONT_HEAD_X = 7;
const SIDE_HEAD_X = 14;
/** The left edge of the left and right ear from the front and from behind, and of the near (left) and far (right) ear from the side. */
const FRONT_EAR_X = 4;
const FRONT_EAR_RIGHT_X = 17;
const SIDE_EAR_X = 12;
const SIDE_EAR_RIGHT_X = 21;
/** The left edge of each cheek: from the front the left and the right; from the side the near one on her face and the far one a pixel past it. */
const FRONT_BLUSH_X = 7;
const FRONT_BLUSH_RIGHT_X = 15;
const SIDE_BLUSH_X = 15;
const SIDE_BLUSH_FAR_X = 24;
/** The left and right nostril, from the front and from the side. */
const FRONT_NOSTRILS = [10, 13] as const;
const SIDE_NOSTRILS = [19, 23] as const;
/** The left edge of the line of her snout, from the front and from the side. */
const FRONT_SNOUT_X = 11;
const SIDE_SNOUT_X = 20;
/** The tail, a short one, in the middle of the body's height from the side and from behind. */
const SIDE_TAIL_Y = 5;
const BACK_TAIL_Y = 6;
/** The tail from behind, three across and leaning, hangs from the middle of the body (twelve is the line down the middle of it): its first pixel is at the middle and it leans half a pixel past it, as on a cow. */
const BACK_TAIL_X = 11;
/** Where a tuft of grass hangs from the mouth: at the bottom of her face, at the front of it from the side and in the middle from the front. */
const GRASS_Y = HEAD_Y + 8;
const SIDE_GRASS_X = 20;
const FRONT_GRASS_X = 10;

/** The line of her snout, a row under the nostrils and exactly between them: two pixels wide from the front, where the nostrils are four apart, and three from the side, where they are five apart. */
const frontSnout: PixelMask = ["11"];
const sideSnout: PixelMask = ["111"];

/** How much of an adult's head movement (raising and lowering it) a lamb makes. */
const LAMB_HEAD = 0.5;

/** How far a sheared sheep's skin is moved towards white from her body colour, so her skin is paler than her face. */
const SKIN_PALER = 0.35;

// The legs are the cow's. From the side the back pair and the front pair; from the front one on each side, the right one the left one mirrored.
const sideLegs = [{ x: 4 }, { x: 7 }, { x: 12 }, { x: 15 }];
const frontLegs = [{ x: 6 }, { x: 14, mirror: true }];


/**
 * What each state of her wool is drawn with, in the pixels of a sheep with her full fleece. The body of a growing sheep is a pixel smaller each way with a softer outline, and a
 * sheared one is slimmer and sits two pixels lower, so her legs show longer; each is placed to stay centred where the full one is. The puff on her head is smaller when the wool
 * is short and gone when it is off, and a sheared sheep's body is the colour of her skin, with no curls.
 */
interface Fleece {
    readonly side: PixelMask;
    readonly front: PixelMask;
    readonly back: PixelMask;
    /** Where the body goes: the left edge from the side, from the front and from behind, and its top. */
    readonly sideX: number;
    readonly frontX: number;
    readonly y: number;
    /** The puff on her head from the side and from the front, and the row it starts on. None when the wool is off. */
    readonly puff?: { readonly side: PixelMask; readonly front: PixelMask; readonly y: number; readonly sideX: number; readonly frontX: number };
    readonly curls: boolean;
    /** Patches of wool on the bare skin, as masks the size of the body, painted flat in the colour of her wool. */
    readonly patches?: { readonly side: PixelMask; readonly front: PixelMask; readonly back: PixelMask };
    /** Whether the body is the colour of her skin, not her wool. */
    readonly bare: boolean;
}
const fleeces: Record<AnimalFleece, Fleece> = {
    full: { side: sheepSideBodyMask, front: sheepFrontBodyMask, back: sheepBackBodyMask, sideX: 2, frontX: 4, y: BODY_Y, puff: { side: sheepSideWoolMask, front: sheepFrontWoolMask, y: WOOL_Y, sideX: 15, frontX: 6 }, curls: true, bare: false },
    growing: { side: sheepSideBodyGrowingMask, front: sheepFrontBodyGrowingMask, back: sheepBackBodyGrowingMask, sideX: 2, frontX: 5, y: BODY_Y + 1, puff: { side: sheepSideWoolGrowingMask, front: sheepFrontWoolGrowingMask, y: WOOL_Y + 1, sideX: 15, frontX: 6 }, curls: true, bare: false },
    patchy: {
        side: sheepSideBodyShornMask,
        front: sheepFrontBodyShornMask,
        back: sheepBackBodyShornMask,
        sideX: 3,
        frontX: 6,
        y: BODY_Y + 2,
        // The tuft is narrower, so it is moved to stay in the middle of the top of her head.
        puff: { side: sheepSideWoolPatchyMask, front: sheepFrontWoolPatchyMask, y: WOOL_Y + 1, sideX: 16, frontX: 9 },
        curls: false,
        patches: { side: sheepSideBodyPatchyMask, front: sheepFrontBodyPatchyMask, back: sheepBackBodyPatchyMask },
        bare: true
    },
    sheared: { side: sheepSideBodyShornMask, front: sheepFrontBodyShornMask, back: sheepBackBodyShornMask, sideX: 3, frontX: 6, y: BODY_Y + 2, curls: false, bare: true }
};


export const sheep: Species = {
    // The first is the default.
    coats: ["white", "cream", "grey", "brown", "black"],
    fleeces: animalFleeces,
    sheepStages,
    // She holds her head as a cow does, and chews as a cow does. A lamb is small, so she moves her head half as far, and her muzzle reaches the ground and no further.
    headOffset: (view, pose, t) => {
        const move = cow.headOffset!(view, pose, t);
        const k = t.sheepStage === "lamb" ? LAMB_HEAD : 1;
        return { x: Math.round(move.x * k), y: Math.round(move.y * k) };
    },
    eatOffset: cow.eatOffset,
    // The sheep at her stage of growth: drawn as an adult, then scaled (see `atSheepStage`).
    groups: (view, pose, t) => atSheepStage(groupsOf(view, pose, t), view, t.sheepStage, rampsOf(t).body)
};

/**
 * The ramps a sheep is drawn in: her wool, her face (and ears and legs) and her body, which is the wool, or her skin when she is sheared. A custom wool or body colour is a hex colour
 * shaded the way an icon's is, and her skin is a paler shade of her body colour.
 */
function rampsOf(t: AnimalTraits): { wool: Ramp; face: Ramp; body: Ramp } {
    const wool = t.woolColor ? rampFromHex(t.woolColor as HexColor) : animalCoats[t.coat as AnimalCoat];
    const skin = t.bodyColor ? rampFromHex(lightenHex(t.bodyColor as HexColor, SKIN_PALER)) : (sheepSkins[t.coat as keyof typeof sheepSkins] ?? animalCoats.cream);
    const face = t.bodyColor ? rampFromHex(t.bodyColor as HexColor) : (sheepFaces[t.coat as keyof typeof sheepFaces] ?? animalCoats.tan);
    return { wool, face, body: fleeces[t.fleece].bare ? skin : wool };
}

function groupsOf(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    // A lamb has not so much wool, least of all on her head or on her body. Her body is the slim, smooth one of a sheared sheep, drawn in wool, which sits a row higher than a sheared sheep's so her legs show; the
    // puff on her head is the small tuft of a fleece that is only just growing. A growing lamb has the short fleece\'s body and puff. A sheep with less wool than that is drawn as she is.
    const lamb = t.sheepStage === "lamb";
    const woolly = t.fleece === "full" || t.fleece === "growing";
    const shape: Fleece = lamb && woolly ? { ...fleeces.sheared, y: BODY_Y + 1, bare: false, curls: true } : t.sheepStage === "growing" && t.fleece === "full" ? fleeces.growing : fleeces[t.fleece];
    const puffed = lamb && fleeces[t.fleece].puff ? fleeces.patchy : t.sheepStage === "growing" && t.fleece === "full" ? fleeces.growing : fleeces[t.fleece];
    const fleece: Fleece = { ...shape, puff: puffed.puff };
    // The wool, or the skin of a sheared sheep, is what the body is drawn in; the curls and the puff are always in the wool's own colour.
    const { wool, body, face } = rampsOf(t);
    const cheeks = animalInk.muzzle;
    // The curls of the fleece: dashes in the shadow tone over the body.
    const bodyCurls = (mask: readonly string[], x: number): AnimalPart[] => (fleece.curls ? [flat(curlsOn(mask), x, fleece.y, body, "shadow")] : []);
    // The puff of wool on her head, if she has any: it starts on the row the fleece says, and is in the colour of her wool.
    // Patches of wool on the skin of a sheep whose wool is only just growing back: flat, in the colour of her wool.
    const patches = (mask: PixelMask | undefined, x: number): AnimalPart[] => (mask ? [flat(mask, x, fleece.y, wool, "base")] : []);
    const puff = (view: "side" | "front"): AnimalPart[] => (fleece.puff ? [{ ...shaded(fleece.puff[view], view === "side" ? fleece.puff.sideX : fleece.puff.frontX, fleece.puff.y, wool), centred: true }] : []);
    // Ears flicked up or down move on their own, a pixel, in the head group; flicked up they also go a pixel outward.
    const flick = t.earPose === "up" ? -EAR_FLICK : t.earPose === "down" ? EAR_FLICK : 0;
    const out = t.earPose === "up" ? EAR_FLICK : 0;
    // Eating: her mouth moves a pixel to one side and the other as she chews, with the nostrils and the tuft of grass in her mouth.
    const chew = t.eatPose === "chew" ? 1 : t.eatPose === "chew2" ? -1 : 0;
    const tuft = (x: number): AnimalPart[] =>
        t.eatPose === "none" ? [] : [flat(t.eatPose === "reach" ? ruminantGrassLongMask : t.eatPose === "chew" ? ruminantGrassMidMask : ruminantGrassShortMask, x + chew, GRASS_Y, own(animalGrass[t.grass]), "base")];
    // Closed eyes are a line a pixel lower than the open ones, a little wider; a tongue is out under her chin; and a snot bubble is a ring round one nostril.
    const closed = t.eyePose === "closed";
    // A lamb's face is scaled down and pulls her closed eyes in towards the middle of it, so each of hers is a pixel further out to begin with, to the left for the left eye and to the right for the right.
    const spread = t.sheepStage === "lamb" ? 1 : 0;
    const eyeAt = (x: number, closedX: number, outward: -1 | 0 | 1): AnimalPart => (closed ? flat(ruminantClosedEyeMask, closedX + outward * spread, EYES_Y + 1, EYE, "base") : flat(eye, x, EYES_Y, EYE, "base"));
    const tongue = (mask: readonly string[], mouthWidth: number, mouthX: number): AnimalPart[] => {
        if (t.tonguePose === "in") return [];
        const rows = t.tonguePose === "peek" ? Math.ceil(mask.length / 3) : t.tonguePose === "half" ? Math.ceil((2 * mask.length) / 3) : mask.length;
        const x = mouthX + Math.floor((mouthWidth - mask[0].length) / 2);
        // Under her chin, where the face ends.
        return [flat(mask.slice(0, rows), x + chew, HEAD_Y + 10, own(animalInk.tongue), "base")];
    };
    // The nostrils, in a fainter shade of her face. A lamb and a growing lamb have faces so small that there is only room for the line of the snout.
    const nostrils = (left: number, right: number): AnimalPart[] =>
        t.sheepStage === "lamb" || t.sheepStage === "growing" ? [] : [flat(dot, left + chew, NOSTRILS_Y, face, "shadow"), flat(dot, right + chew, NOSTRILS_Y, face, "shadow")];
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
                parts: [...legs(), tail(ruminantSideTailMask, fleece.sideX - 2, SIDE_TAIL_Y, body), shaded(fleece.side, fleece.sideX, fleece.y, body), ...bodyCurls(fleece.side, fleece.sideX), ...patches(fleece.patches?.side, fleece.sideX)]
            },
            {
                name: "head",
                parts: [
                    // Both ears, one at each upper corner of the head, drawn behind it.
                    shaded(ruminantSideEarMask, SIDE_EAR_X - out, EAR_Y + flick, face),
                    shaded(ruminantSideEarMask, SIDE_EAR_RIGHT_X + out, EAR_Y + flick, face),
                    shaded(sheepSideHeadMask, SIDE_HEAD_X, HEAD_Y, face),
                    ...puff("side"),
                    ...tuft(SIDE_GRASS_X),
                    // Cheeks: the near one on the side of her face, and the far one a pixel showing past it.
                    flat(ruminantFrontBlushMask, SIDE_BLUSH_X, BLUSH_Y, cheeks, "shadow"),
                    flat(dot, SIDE_BLUSH_FAR_X, BLUSH_Y, cheeks, "shadow"),
                    // A lamb's tongue is two pixels wide, from the side as well as from the front, on a face that small.
                    ...tongue(t.sheepStage === "lamb" ? sheepLambTongueMask : sheepSideTongueMask, 6, 18),
                    // From the side the eye nearest her body is not spread: it stays a pixel nearer the other one.
                    eyeAt(17, 16, 0),
                    eyeAt(22, 22, 1),
                    ...nostrils(...SIDE_NOSTRILS),
                    // A lamb has the same two pixels from the side as from the front, on a face that small.
                    flat(t.sheepStage === "lamb" ? frontSnout : sideSnout, SIDE_SNOUT_X + chew, NOSTRILS_Y + 1, face, "shadow"),
                    ...bubble(SIDE_NOSTRILS)
                ]
            }
        ];
    }
    const ears = [shaded(ruminantFrontEarMask, FRONT_EAR_X - out, EAR_Y + flick, face), shaded(ruminantFrontEarMask, FRONT_EAR_RIGHT_X + out, EAR_Y + flick, face)];
    if (view === "back") {
        return [
            // Seen from behind the head is behind the body: the ears are where they are from the front, and the body is drawn over them.
            { name: "head", parts: [...ears, ...puff("front")] },
            {
                name: "body",
                parts: [...legs(), shaded(fleece.back, fleece.frontX, fleece.y, body), ...bodyCurls(fleece.back, fleece.frontX), ...patches(fleece.patches?.back, fleece.frontX), tail(ruminantBackTailMask, BACK_TAIL_X, BACK_TAIL_Y, body, "outline")]
            }
        ];
    }
    return [
        { name: "body", parts: [...legs(), shaded(fleece.front, fleece.frontX, fleece.y, body), ...bodyCurls(fleece.front, fleece.frontX), ...patches(fleece.patches?.front, fleece.frontX)] },
        {
            name: "head",
            parts: [
                ...ears,
                shaded(sheepFrontHeadMask, FRONT_HEAD_X, HEAD_Y, face),
                ...puff("front"),
                ...tuft(FRONT_GRASS_X),
                flat(ruminantFrontBlushMask, FRONT_BLUSH_X, BLUSH_Y, cheeks, "shadow"),
                flat(ruminantFrontBlushMask, FRONT_BLUSH_RIGHT_X, BLUSH_Y, cheeks, "shadow"),
                ...tongue(t.sheepStage === "lamb" ? sheepLambTongueMask : ruminantFrontTongueMask, 6, 9),
                eyeAt(9, 8, -1),
                eyeAt(14, 14, 1),
                ...nostrils(...FRONT_NOSTRILS),
                flat(frontSnout, FRONT_SNOUT_X + chew, NOSTRILS_Y + 1, face, "shadow"),
                ...bubble(FRONT_NOSTRILS)
            ]
        }
    ];
}
