import { animalCoats, type AnimalCoat } from "../palette";
import { rampFromHex, type HexColor } from "../../core/customColor";
import { capybaraArmBaseMask } from "../masks/capybara/armBase.mask";
import { capybaraArmHandMask } from "../masks/capybara/armHand.mask";
import { capybaraArmOutlineMask } from "../masks/capybara/armOutline.mask";
import { capybaraBackTailMask } from "../masks/capybara/backTail.mask";
import { capybaraEarMask } from "../masks/capybara/ear.mask";
import { capybaraFrontBodyMask } from "../masks/capybara/frontBody.mask";
import { capybaraFrontHeadMask } from "../masks/capybara/frontHead.mask";
import { capybaraFrontSnoutMask } from "../masks/capybara/frontSnout.mask";
import { capybaraLegMask } from "../masks/capybara/leg.mask";
import { capybaraLegTipMask } from "../masks/capybara/legTip.mask";
import { capybaraSideBodyMask } from "../masks/capybara/sideBody.mask";
import { capybaraSideHeadMask } from "../masks/capybara/sideHead.mask";
import { capybaraSitFrontBodyMask } from "../masks/capybara/sitFrontBody.mask";
import { capybaraSitSideBodyMask } from "../masks/capybara/sitSideBody.mask";
import { capybaraTailMask } from "../masks/capybara/tail.mask";
import { animalClosedEyeMask } from "../masks/animal/closedEye.mask";
import { headItemColours, headItemRows } from "../masks/capybara/headItems";
import { BLUSH, CAPYBARA_NOSE, EYE, dot, eye, flat, own, shaded, simple, standOn } from "./helpers";
import { animalSitPoses, capybaraHeadItems, type AnimalPart, type AnimalTraits, type AnimalView } from "./types";
import type { LegPose } from "../../avatar/legPoses";

// The heights things stand at, in the capybara's own pixels (0 is the top of the picture). The legs are short, and end on the line a sitting capybara's bottom also rests on.
const BODY_Y = 4;
const LEGS_Y = 11;
const LEG_ROWS = 4;
const GROUND = LEGS_Y + LEG_ROWS;
const EAR_ROWS = 2;
/**
 * The head is the same whether the capybara walks or sits: only its body changes. The side view faces right; the front and back views share one middle column. From the front the head is as
 * wide as the body and stands over most of it, so almost all of the face shows.
 */
/** The head stands as high in the side view as in the front, so the ears are at the same height in every view. */
const SIDE_HEAD = { x: 12, y: 1 };
/**
 * The ears are small rounded bumps on the top of the head, level with the front ears and apart from each other, so each is its own ear. Both are drawn behind the head, so its top covers the base of each
 * and no dark outline of an ear falls on an eye.
 */
const SIDE_EAR = { xs: { near: 14, far: 20 }, y: 0 };
/**
 * The side view is the front view's face turned a little towards the way it faces: the same egg of a head, eyes, snout patch and Y of a nose, moved right and set a little closer, with the snout
 * standing a pixel past the head's edge, so both eyes, both ears and both nostrils show, as a dog's do.
 */
const SIDE_EYES = { xs: [18, 23], y: 3 };
const SIDE_SNOUT = { x: 19, y: 5 };

const FRONT_HEAD = { x: 6, y: 1 };
const FRONT_EAR_XS = [8, 15];
const FRONT_EYES = { xs: [8, 16], y: 3 };
const FRONT_SNOUT = { x: 9, y: 5 };
/** Where a head item stands: its middle column over the middle of the top of the head, and its bottom row over the head's first row. */
const HEAD_TOPS = { front: { x: 12, y: FRONT_HEAD.y }, side: { x: 18, y: SIDE_HEAD.y } } as const;
/** Walking on all fours. */
const SIDE_BODY_X = 2;
const SIDE_LEG_XS = [{ x: 4 }, { x: 14 }];
const SIDE_TAIL = { x: 0, y: 6 };
const FRONT_BODY_X = 6;
const FRONT_LEG_XS = [{ x: 8 }, { x: 15 }];
/** From behind the tail is three pixels across, so it stands in the middle of the thirteen of the body. */
const BACK_TAIL = { x: 11, y: 9 };
/** Sitting upright on its haunches: a rounder, taller body under the same head, resting on the line the legs end on. */
const SIT_ROWS = 9;
const SIT_Y = GROUND - SIT_ROWS;
/** Its front legs hang straight down from the belly to the ground, over the body, so its hands reach the floor. Each is outlined down its sides but not at the top, where it joins the body, and its hand is dark at the tip. */
const SIT_ARMS_Y = GROUND - LEG_ROWS;
const SIT_FRONT = { x: 6, arms: [8, 13], tailX: 11, tailY: 12 };
const SIT_SIDE = { x: 10, arms: [18], tail: { x: 8, y: 11 } };

const coatOf = (t: AnimalTraits) => (t.coatColor ? rampFromHex(t.coatColor as HexColor) : animalCoats[t.coat as AnimalCoat]);

/** The item on the head, one flat part for each colour it is drawn in, so the head's own outline is not drawn round it. */
function headItem(t: AnimalTraits, top: { readonly x: number; readonly y: number }): AnimalPart[] {
    if (t.headItem === "none") return [];
    const rows: readonly string[] = headItemRows[t.headItem];
    const [w, h] = [rows[0].length, rows.length];
    return Object.entries(headItemColours)
        .filter(([key]) => rows.some((row) => row.includes(key)))
        .map(([key, colour]) => flat(rows.map((row) => [...row].map((c) => (c === key ? "1" : "0")).join("")), top.x - Math.floor(w / 2), top.y + 1 - h, own(colour), "base"));
}

/** The eyes are two pixels high open, and a line a row lower shut. */
const eyeAt = (t: AnimalTraits, x: number, y: number, closedX: number): AnimalPart => (t.eyePose === "closed" ? flat(animalClosedEyeMask, closedX, y + 1, EYE, "base") : flat(eye, x, y, EYE, "base"));

/** The snout, the same in both views: a darker patch with two nostrils and a mouth below them, a Y. */
/** Blush: a pink patch under each eye, on the cheek (the front shows both, the side the one nearest). */
const blushAt = (t: AnimalTraits, xs: readonly number[], y: number): AnimalPart[] => (t.blush === "blush" ? xs.map((x) => flat(["11"], x, y, BLUSH, "base")) : []);

const snoutAt = (at: { readonly x: number; readonly y: number }, patch: (mask: readonly string[], x: number, y: number) => AnimalPart): AnimalPart[] => [
    patch(capybaraFrontSnoutMask, at.x, at.y),
    ...[at.x + 2, at.x + 4].map((x) => flat(dot, x, at.y, CAPYBARA_NOSE, "base")),
    ...[1, 2].map((dy) => flat(dot, at.x + 3, at.y + dy, CAPYBARA_NOSE, "base"))
];

/** An ear and its dark tip: the top row is painted in the coat's darkest tone. */
const earAt = (mask: readonly string[], x: number, y: number, coat: ReturnType<typeof coatOf>): AnimalPart[] => [shaded(mask, x, y, coat), flat([mask[0].replace(/0/g, "")], x + mask[0].indexOf("1"), y, coat, "outline")];

/** The head, seen from the side or the front, with its ears, item and face: the same on all fours and sitting. */
function head(view: AnimalView, t: AnimalTraits): AnimalPart[] {
    const coat = coatOf(t);
    // The patch round the nose is the coat's darker tone.
    const patch = (mask: readonly string[], x: number, y: number) => flat(mask, x, y, coat, "shadow");
    if (view === "side") {
        return [
            ...earAt(capybaraEarMask, SIDE_EAR.xs.far, SIDE_EAR.y, coat),
            ...earAt(capybaraEarMask, SIDE_EAR.xs.near, SIDE_EAR.y, coat),
            shaded(capybaraSideHeadMask, SIDE_HEAD.x, SIDE_HEAD.y, coat),
            ...headItem(t, HEAD_TOPS.side),
            ...snoutAt(SIDE_SNOUT, patch),
            ...blushAt(t, [SIDE_EYES.xs[0] - 1], SIDE_EYES.y + 2),
            ...SIDE_EYES.xs.map((x) => eyeAt(t, x, SIDE_EYES.y, x - 1))
        ];
    }
    const ears = FRONT_EAR_XS.flatMap((x) => earAt(capybaraEarMask, x, FRONT_HEAD.y + 1 - EAR_ROWS, coat));
    const skull = shaded(capybaraFrontHeadMask, FRONT_HEAD.x, FRONT_HEAD.y, coat);
    // From behind there is no face, only the back of the head.
    if (view === "back") return [...ears, skull, ...headItem(t, HEAD_TOPS.front)];
    return [
        ...ears,
        skull,
        ...headItem(t, HEAD_TOPS.front),
        ...snoutAt(FRONT_SNOUT, patch),
        ...blushAt(t, [FRONT_EYES.xs[0] - 1, FRONT_EYES.xs[1]], FRONT_EYES.y + 2),
        eyeAt(t, FRONT_EYES.xs[0], FRONT_EYES.y, FRONT_EYES.xs[0] - 1),
        eyeAt(t, FRONT_EYES.xs[1], FRONT_EYES.y, FRONT_EYES.xs[1])
    ];
}

function sitting(view: AnimalView, t: AnimalTraits): readonly AnimalPart[] {
    const coat = coatOf(t);
    const arm = (x: number): AnimalPart[] => [flat(capybaraArmBaseMask, x, SIT_ARMS_Y, coat, "base"), flat(capybaraArmHandMask, x, SIT_ARMS_Y, coat, "shadow"), flat(capybaraArmOutlineMask, x, SIT_ARMS_Y, coat, "outline")];
    if (view === "side") {
        return [
            shaded(capybaraTailMask, SIT_SIDE.tail.x, SIT_SIDE.tail.y, coat),
            shaded(capybaraSitSideBodyMask, SIT_SIDE.x, SIT_Y, coat),
            ...head(view, t),
            ...SIT_SIDE.arms.flatMap(arm)
        ];
    }
    const body = shaded(capybaraSitFrontBodyMask, SIT_FRONT.x, SIT_Y, coat);
    // From behind the head is behind the body and its tail, which are drawn over its chin.
    if (view === "back") return [...head(view, t), body, shaded(capybaraBackTailMask, SIT_FRONT.tailX, SIT_FRONT.tailY, coat)];
    return [body, ...head(view, t), ...SIT_FRONT.arms.flatMap(arm)];
}

function walking(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalPart[] {
    const coat = coatOf(t);
    // Each leg has a dark tip at its foot, which is lifted with it.
    const legs = (spots: readonly { x: number }[]): AnimalPart[] => [
        ...standOn(capybaraLegMask, spots, LEGS_Y, coat, "base", view, pose, { left: [0], right: [1] }),
        ...standOn(capybaraLegTipMask, spots, GROUND - 1, coat, "outline", view, pose, { left: [0], right: [1] })
    ];
    if (view === "side") return [...legs(SIDE_LEG_XS), shaded(capybaraTailMask, SIDE_TAIL.x, SIDE_TAIL.y, coat), shaded(capybaraSideBodyMask, SIDE_BODY_X, BODY_Y, coat), ...head(view, t)];
    const body = [...legs(FRONT_LEG_XS), shaded(capybaraFrontBodyMask, FRONT_BODY_X, BODY_Y, coat), ...(view === "back" ? [shaded(capybaraBackTailMask, BACK_TAIL.x, BACK_TAIL.y, coat)] : [])];
    // From behind the head is behind the body, which is drawn over its chin.
    return view === "back" ? [...head(view, t), ...body] : [...body, ...head(view, t)];
}

export const capybara = simple({
    coats: ["sienna", "tan", "brown", "chocolate", "ginger", "fawn", "grey"],
    // The legs end here, and so does the picture, which a sitting capybara rests on too.
    ground: GROUND,
    sitPoses: animalSitPoses,
    headItems: capybaraHeadItems,
    parts: (view, pose, t) => (t.sitPose === "sit" ? sitting(view, t) : walking(view, pose, t))
});
