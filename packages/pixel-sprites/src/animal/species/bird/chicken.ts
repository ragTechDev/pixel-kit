import { mirrorMask, type PixelMask } from "../../../core/maskUtils";
import { rampFromHex, type HexColor } from "../../../core/customColor";
import { animalCoats, chickenCombColours, chickenPlumage, type AnimalCoat } from "../../palette";
import { chickenBackTailMask } from "../../masks/bird/chicken/backTail.mask";
import { chickenBackTailSickleMask } from "../../masks/bird/chicken/backTailSickle.mask";
import { chickenFrontBeakMask } from "../../masks/bird/chicken/frontBeak.mask";
import { chickenFrontBodyMask } from "../../masks/bird/chicken/frontBody.mask";
import { chickenFrontCombMask } from "../../masks/bird/chicken/frontComb.mask";
import { chickenFrontCombShortMask } from "../../masks/bird/chicken/frontCombShort.mask";
import { chickenFrontCombTallMask } from "../../masks/bird/chicken/frontCombTall.mask";
import { chickenFrontHeadMask } from "../../masks/bird/chicken/frontHead.mask";
import { chickenFrontLegMask } from "../../masks/bird/chicken/frontLeg.mask";
import { chickenFrontWattleMask } from "../../masks/bird/chicken/frontWattle.mask";
import { chickenFrontWattleLongMask } from "../../masks/bird/chicken/frontWattleLong.mask";
import { chickenFrontWattleShortMask } from "../../masks/bird/chicken/frontWattleShort.mask";
import { chickenFrontWingMask } from "../../masks/bird/chicken/frontWing.mask";
import { chickenSideBodyMask } from "../../masks/bird/chicken/sideBody.mask";
import { chickenSideCombMask } from "../../masks/bird/chicken/sideComb.mask";
import { chickenSideCombShortMask } from "../../masks/bird/chicken/sideCombShort.mask";
import { chickenSideCombTallMask } from "../../masks/bird/chicken/sideCombTall.mask";
import { chickenSideHeadMask } from "../../masks/bird/chicken/sideHead.mask";
import { chickenSideLegMask } from "../../masks/bird/chicken/sideLeg.mask";
import { chickenSideTailMask } from "../../masks/bird/chicken/sideTail.mask";
import { chickenSideTailSickleMask } from "../../masks/bird/chicken/sideTailSickle.mask";
import { chickenSideWattleMask } from "../../masks/bird/chicken/sideWattle.mask";
import { chickenSideWattleLongMask } from "../../masks/bird/chicken/sideWattleLong.mask";
import { chickenSideWattleShortMask } from "../../masks/bird/chicken/sideWattleShort.mask";
import { chickenSideWingMask } from "../../masks/bird/chicken/sideWing.mask";
import { chickenWingHangMask } from "../../masks/bird/chicken/wingHang.mask";
import { chickenWingDownMask } from "../../masks/bird/chicken/wingDown.mask";
import { chickenWingOutMask } from "../../masks/bird/chicken/wingOut.mask";
import { chickenWingUpMask } from "../../masks/bird/chicken/wingUp.mask";
import type { LegPose } from "../../../avatar/legPoses";
import { BEAK, EYE, LEGS, dot, flat, shaded, standOn } from "../helpers";
import { animalWingPoses, chickenCombs, chickenTails, chickenWattles, type AnimalGroup, type AnimalHeadPose, type AnimalTraits, type AnimalView, type Species } from "../types";

// The heights things stand at, in the chicken's own pixels (0 is the top of the picture). The feet end on one line in every view, so each view's
// legs start where its body ends: the front body is rounder and taller than the side one, and its legs shorter.
const SIDE_LEGS_Y = 9;
const FRONT_LEGS_Y = 10;
const SIDE_BODY_Y = 4;
const FRONT_BODY_Y = 4;
/** The top of the head, in every view, with the comb on top of it. */
const HEAD_Y = 1;
/**
 * The comb stands on the row above the outline of the head, so a pixel or two of it shows over the top of the head and the rest is over the head itself. Its base is on one row in every
 * view, and it is two across and two, three or four rows tall (`short`, `medium`, `tall`), so it grows upwards.
 */
const COMB_BOTTOM_Y = 1;
/** The column the base of the comb starts at from the side, on the top of the head (it is two across, and the rows above lean back from it). */
const SIDE_COMB_BASE_X = 8;
const combs = {
    short: { front: chickenFrontCombShortMask, side: chickenSideCombShortMask },
    medium: { front: chickenFrontCombMask, side: chickenSideCombMask },
    tall: { front: chickenFrontCombTallMask, side: chickenSideCombTallMask }
} as const;
/** The row a comb of this mask starts on, so that it ends on the base row. */
const combY = (mask: readonly string[]) => COMB_BOTTOM_Y + 1 - mask.length;
/** The eyes are one height in every view. */
const EYES_Y = 2;
/** The beak is one row under the eyes, in the front and the side view. */
const BEAK_Y = EYES_Y + 1;
/** The wattle hangs from under the beak, one, two or three rows long (`short`, `medium`, `long`), in the side view as in the front view, in the red of the comb. It hangs from one row, so it grows downwards. */
const WATTLE_Y = BEAK_Y + 1;
const wattles = {
    short: { front: chickenFrontWattleShortMask, side: chickenSideWattleShortMask },
    medium: { front: chickenFrontWattleMask, side: chickenSideWattleMask },
    long: { front: chickenFrontWattleLongMask, side: chickenSideWattleLongMask }
} as const;
const SIDE_TAIL_Y = 2;
const BACK_TAIL_Y = 4;
/** A sickle tail, the long arching feathers of a rooster: from the side it arches up and back over the rump and droops, from behind it arches over the back. */
const SIDE_SICKLE_X = -3;
const SIDE_SICKLE_Y = 2;
const BACK_SICKLE_X = 3;
const BACK_SICKLE_Y = 1;

/** The ramp her tail is drawn in: a custom hex colour, or one of the colours of feathers, or the colour of the rest of her. */
const tailRamp = (t: AnimalTraits, coat: (typeof animalCoats)[AnimalCoat]) =>
    t.tailColor ? rampFromHex(t.tailColor as HexColor) : t.tailPlumage !== "coat" ? chickenPlumage[t.tailPlumage] : coat;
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

/** How far a scratching foot is lifted off the ground, from the side and from the front. */
const SCRATCH_LIFT_SIDE = 2;
const SCRATCH_LIFT_FRONT = 1;

/**
 * Her legs: standing, or walking by `pose`; or, scratching, standing on one leg while the other scratches. From the side the front leg is lifted forward off the ground and then raked
 * back along it, its foot turned round to point back; from the front and from behind the left leg is lifted out and then swept in.
 */
function legsOf(view: AnimalView, pose: LegPose, t: AnimalTraits) {
    const side = view === "side";
    if (t.scratchPose === "none") {
        return side
            ? standOn(chickenSideLegMask, [{ x: 4 }, { x: 6 }], SIDE_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] })
            : standOn(chickenFrontLegMask, [{ x: 3 }, { x: 7, mirror: true }], FRONT_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] });
    }
    const lifted = t.scratchPose === "lift";
    const still = { left: [], right: [] };
    if (side) {
        const standing = standOn(chickenSideLegMask, [{ x: 4 }], SIDE_LEGS_Y, LEGS, "base", view, "neutral", still);
        const scratching = lifted ? flat(chickenSideLegMask, 7, SIDE_LEGS_Y - SCRATCH_LIFT_SIDE, LEGS, "base") : flat(mirrorMask(chickenSideLegMask), 5, SIDE_LEGS_Y, LEGS, "base");
        return [...standing, scratching];
    }
    const standing = standOn(chickenFrontLegMask, [{ x: 7, mirror: true }], FRONT_LEGS_Y, LEGS, "base", view, "neutral", still);
    const scratching = lifted ? flat(chickenFrontLegMask, 2, FRONT_LEGS_Y - SCRATCH_LIFT_FRONT, LEGS, "base") : flat(chickenFrontLegMask, 4, FRONT_LEGS_Y, LEGS, "base");
    return [scratching, ...standing];
}

/**
 * How far a chicken shakes her tail. From behind it goes a pixel to one side and the other. From the side, where side to side is back and forth along her body, it is bent about its
 * root, which stays where it is: the top of the tail moves `SIDE_LEAN` columns and each row below it a share of that, so it swings like a tail and does not slide or hop.
 */
const SHAKE = 1;
const SIDE_LEAN = 2;

const bent = new WeakMap<PixelMask, Map<number, { mask: PixelMask; left: number }>>();

/**
 * A tail that stands up from its root, bent sideways: the bottom row, where it joins her, stays, and each row above it is moved a share of `lean` columns, the top row the most. The
 * result has its empty columns trimmed off, and `left` is how far its left edge is from the mask\'s, so it is drawn at `x + left`.
 */
function bend(mask: PixelMask, lean: number): { mask: PixelMask; left: number } {
    let byLean = bent.get(mask);
    if (!byLean) bent.set(mask, (byLean = new Map()));
    const hit = byLean.get(lean);
    if (hit) return hit;
    const height = mask.length;
    const pad = Math.abs(lean);
    const width = mask[0].length + 2 * pad;
    const rows = mask.map((row, i) => {
        // The bottom row is the root and does not move; the top row moves all of `lean`.
        const shift = height > 1 ? Math.round((lean * (height - 1 - i)) / (height - 1)) : 0;
        return "0".repeat(pad + shift) + row + "0".repeat(width - row.length - pad - shift);
    });
    const used = [...Array(width).keys()].filter((x) => rows.some((r) => r[x] === "1"));
    const [first, last] = [used[0], used[used.length - 1]];
    const made = { mask: rows.map((r) => r.slice(first, last + 1)), left: first - pad };
    byLean.set(lean, made);
    return made;
}

export const chicken: Species = {
    coats: ["white", "brown", "black", "golden", "grey"],
    wingPoses: animalWingPoses,
    combs: chickenCombs,
    wattles: chickenWattles,
    tails: chickenTails,
    // Her head moves on its own, on a body that stays put: raised, it goes back and up a pixel; lowered, it goes down and forward to the ground, for a peck.
    headOffset(view: AnimalView, pose: AnimalHeadPose) {
        if (pose === "level") return { x: 0, y: 0 };
        if (view === "side") return pose === "raised" ? { x: -1, y: -1 } : { x: 3, y: 4 };
        return { x: 0, y: pose === "raised" ? -1 : 4 };
    },
    groups: (view, pose, t) => groupsOf(view, pose, t)
};

function groupsOf(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    const coat = animalCoats[t.coat as AnimalCoat];
    // The red of her comb and her wattle: a custom colour, or the red she has.
    const red = t.combColor ? rampFromHex(t.combColor as HexColor) : chickenCombColours[t.combShade];
    const tailColours = tailRamp(t, coat);
    const sickle = t.tail === "sickle";
    // Shaking her tail, she moves it a pixel one way or the other.
    const shake = t.tailPose === "left" ? -SHAKE : t.tailPose === "right" ? SHAKE : 0;
    // A chicken always has a comb and a wattle, of the height and length she has.
    const comb = combs[t.comb];
    const wattle = wattles[t.wattle];
    if (view === "side") {
        // From the side her tail swings back and forth, bent about where it joins her.
        const swung = bend(sickle ? chickenSideTailSickleMask : chickenSideTailMask, shake * SIDE_LEAN);
        const sideTail = shaded(swung.mask, (sickle ? SIDE_SICKLE_X : 0) + swung.left, sickle ? SIDE_SICKLE_Y : SIDE_TAIL_Y, tailColours);
        return [
            {
                name: "body",
                parts: [
                    ...legsOf(view, pose, t),
                    sideTail,
                    shaded(chickenSideBodyMask, 1, SIDE_BODY_Y, coat),
                    // Folded, the wing is a mark of a darker tone on the body; spread or raised it is a shape of its own over the body.
                    ...(t.wingPose === "folded" ? [flat(chickenSideWingMask, 3, SIDE_WING_Y, coat, "shadow")] : [shaded(wingAt[t.wingPose].mask, SIDE_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, coat)])
                ]
            },
            {
                name: "head",
                parts: [
                    shaded(chickenSideHeadMask, 6, HEAD_Y, coat),
                    // From the side the comb sweeps back along the head: its base is on the top of the head, and each row above it is a column further back.
                    flat(comb.side, SIDE_COMB_BASE_X + 2 - comb.side[0].length, combY(comb.side), red, "base"),
                    flat(dot, 10, BEAK_Y, BEAK, "base"),
                    flat(wattle.side, 9, WATTLE_Y, red, "base"),
                    flat(dot, 8, EYES_Y, EYE, "base")
                ]
            }
        ];
    }
    // Spread or raised, a wing on each side is drawn behind the body, which covers where it joins; the right one is the left one turned round.
    const wings = t.wingPose === "folded" ? [] : [shaded(wingAt[t.wingPose].mask, FRONT_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, coat), shaded(mirrorMask(wingAt[t.wingPose].mask), 2 + 8, wingAt[t.wingPose].y, coat)];
    const legs = legsOf(view, pose, t);
    const body = shaded(chickenFrontBodyMask, 2, FRONT_BODY_Y, coat);
    const crown = [shaded(chickenFrontHeadMask, 3, HEAD_Y, coat), flat(comb.front, 5, combY(comb.front), red, "base")];
    // Seen from behind the tail is nearer than the body, and a sickle one rises over her back and her head: the head is drawn over the body and a normal tail, and the sickle over the head.
    if (view === "back") {
        return [
            { name: "body", parts: [...legs, ...wings, body, ...(sickle ? [] : [shaded(chickenBackTailMask, 4 + shake, BACK_TAIL_Y, tailColours)])] },
            { name: "head", parts: crown },
            ...(sickle ? [{ name: "body" as const, parts: [shaded(chickenBackTailSickleMask, BACK_SICKLE_X + shake, BACK_SICKLE_Y, tailColours)] }] : [])
        ];
    }
    return [
        {
            name: "body",
            parts: [...legs, ...wings, body, ...(t.wingPose === "folded" ? [flat(chickenFrontWingMask, 2, FRONT_WING_Y, coat, "shadow"), flat(chickenFrontWingMask, 9, FRONT_WING_Y, coat, "shadow")] : [])]
        },
        {
            name: "head",
            parts: [...crown, flat(chickenFrontBeakMask, 5, BEAK_Y, BEAK, "base"), flat(wattle.front, 5, WATTLE_Y, red, "base"), flat(dot, 4, EYES_Y, EYE, "base"), flat(dot, 7, EYES_Y, EYE, "base")]
        }
    ];
}
