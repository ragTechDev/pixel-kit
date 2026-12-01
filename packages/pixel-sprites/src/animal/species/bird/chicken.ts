import { mirrorMask, type PixelMask } from "../../../core/maskUtils";
import { rampFromHex, type HexColor } from "../../../core/customColor";
import { animalCoats, animalInk, chickenBeakColours, chickenChickCoats, chickenCombColours, chickenEarlobeColours, chickenFaceColours, chickenLegColours, chickenPlumage, type AnimalCoat } from "../../palette";
import { chickenBackTailMask } from "../../masks/bird/chicken/backTail.mask";
import { chickenBackTailSickleMask } from "../../masks/bird/chicken/backTailSickle.mask";
import { chickenFrontBeakMask } from "../../masks/bird/chicken/frontBeak.mask";
import { chickenFrontBodyMask } from "../../masks/bird/chicken/frontBody.mask";
import { chickenBackSaddleMask } from "../../masks/bird/chicken/backSaddle.mask";
import { chickenFrontHackleMask } from "../../masks/bird/chicken/frontHackle.mask";
import { chickenSideHackleMask } from "../../masks/bird/chicken/sideHackle.mask";
import { chickenSideSaddleMask } from "../../masks/bird/chicken/sideSaddle.mask";
import { chickenFrontCrestSmallMask } from "../../masks/bird/chicken/frontCrestSmall.mask";
import { chickenFrontCrestMask } from "../../masks/bird/chicken/frontCrest.mask";
import { chickenSideCrestSmallMask } from "../../masks/bird/chicken/sideCrestSmall.mask";
import { chickenSideCrestMask } from "../../masks/bird/chicken/sideCrest.mask";
import { chickenFrontMuffsMask } from "../../masks/bird/chicken/frontMuffs.mask";
import { chickenSideMuffsMask } from "../../masks/bird/chicken/sideMuffs.mask";
import { chickenFrontFacePatchMask } from "../../masks/bird/chicken/frontFace.mask";
import { chickenSideFacePatchMask } from "../../masks/bird/chicken/sideFace.mask";
import { chickenFrontBodyFluffyMask } from "../../masks/bird/chicken/frontBodyFluffy.mask";
import { chickenSideBodyFluffyMask } from "../../masks/bird/chicken/sideBodyFluffy.mask";
import { chickenSideTailFluffyMask } from "../../masks/bird/chicken/sideTailFluffy.mask";
import { chickenBackTailFluffyMask } from "../../masks/bird/chicken/backTailFluffy.mask";
import { chickenFrontFluffMask } from "../../masks/bird/chicken/frontFluff.mask";
import { chickenSideFluffMask } from "../../masks/bird/chicken/sideFluff.mask";
import { chickSideBodyMask } from "../../masks/bird/chicken/chickSideBody.mask";
import { chickSideHeadMask } from "../../masks/bird/chicken/chickSideHead.mask";
import { chickFrontBodyMask } from "../../masks/bird/chicken/chickFrontBody.mask";
import { chickFrontHeadMask } from "../../masks/bird/chicken/chickFrontHead.mask";
import { chickSideLegMask } from "../../masks/bird/chicken/chickSideLeg.mask";
import { chickFrontLegMask } from "../../masks/bird/chicken/chickFrontLeg.mask";
import { chickSideTuftMask } from "../../masks/bird/chicken/chickSideTuft.mask";
import { chickBackTuftMask } from "../../masks/bird/chicken/chickBackTuft.mask";
import { chickSideWingMask } from "../../masks/bird/chicken/chickSideWing.mask";
import { chickFrontWingMask } from "../../masks/bird/chicken/chickFrontWing.mask";
import { chickSideDownMask } from "../../masks/bird/chicken/chickSideDown.mask";
import { chickFrontDownMask } from "../../masks/bird/chicken/chickFrontDown.mask";
import { chickChestMask } from "../../masks/bird/chicken/chickChest.mask";
import { chickBackTuftLeftMask } from "../../masks/bird/chicken/chickBackTuftLeft.mask";
import { chickBackTuftRightMask } from "../../masks/bird/chicken/chickBackTuftRight.mask";
import { chickSideTuftLeftMask } from "../../masks/bird/chicken/chickSideTuftLeft.mask";
import { chickSideTuftRightMask } from "../../masks/bird/chicken/chickSideTuftRight.mask";
import { chickWingTallMask } from "../../masks/bird/chicken/chickWingTall.mask";
import { chickWingOutMask } from "../../masks/bird/chicken/chickWingOut.mask";
import { chickSideWingHangMask } from "../../masks/bird/chicken/chickSideWingHang.mask";
import { chickenFrontChestMask } from "../../masks/bird/chicken/frontChest.mask";
import { chickenSideChestMask } from "../../masks/bird/chicken/sideChest.mask";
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
import type { Ramp } from "../../../core/sprite";
import { ruminantBubbleSmallMask } from "../../masks/ruminant/bubbleSmall.mask";
import { ruminantClosedEyeMask } from "../../masks/ruminant/closedEye.mask";
import { atChickenStage } from "../ruminant/stages";
import type { LegPose } from "../../../avatar/legPoses";
import { EYE, dot, flat, own, shaded, standOn } from "../helpers";
import { animalWingPoses, chickenCombs, chickenTails, chickenWattles, type AnimalGroup, type AnimalPart, chickenStages, type AnimalHeadPose, type AnimalTraits, type AnimalView, type Species } from "../types";

// The heights things stand at, in the chicken's own pixels (0 is the top of the picture). The feet end on one line in every view, so each view's
// legs start where its body ends: the front body is rounder and taller than the side one, and its legs shorter.
/** A chick's legs are two rows, and end on the same line as an adult's. */
const CHICK_LEGS_Y = 10;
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
const tailRamp = (t: AnimalTraits, coat: Ramp) =>
    t.tailColor ? rampFromHex(t.tailColor as HexColor) : t.tailPlumage !== "coat" ? chickenPlumage[t.tailPlumage] : coat;
/** Her chest is a patch on the front of her body: from the side the end of it nearest her head, from the front the middle. */
const SIDE_CHEST_X = 6;
const SIDE_CHEST_Y = 5;
const FRONT_CHEST_X = 4;
const FRONT_CHEST_Y = 6;
/** The ramp her chest is drawn in, or nothing when it is the colour of the rest of her: a custom hex colour, or one of the colours of feathers. */
/** A flat colour of a chicken's, for one of her fixed colours or a custom hex colour. */
const flatColour = (hex: string, fixed: string | undefined) => (hex ? own(rampFromHex(hex as HexColor).base) : fixed ? own(fixed) : undefined);
/**
 * Her eyes and what comes from her beak. Open, an eye is a dot; asleep (`eyePose: "closed"`) it is a short line a row lower, on the row of her beak, and she has a snot bubble at her beak, as a cow has at her nostril: from the side it
 * is in front of her beak; from the front it hangs from the left or the right of the two pixels of her beak (`snotNostril`). It is small (a single blue dot) and then large (the smallest ring), in the colour of a cow's bubble, for a chicken's
 * is a small thing.
 */
function eyesOf(t: AnimalTraits, view: AnimalView, at: { open: readonly (readonly [number, number])[]; closed: readonly (readonly [number, number])[]; beak: readonly [number, number] }): AnimalPart[] {
    const parts: AnimalPart[] = t.eyePose === "closed" ? at.closed.map(([x, y]) => flat(ruminantClosedEyeMask, x, y, EYE, "base")) : at.open.map(([x, y]) => flat(dot, x, y, EYE, "base"));
    if (t.snot === "none") return parts;
    const [beakX, beakY] = at.beak;
    const ring = own(animalInk.bubble);
    if (view === "side") {
        parts.push(t.snot === "small" ? flat(dot, beakX + 1, beakY, ring, "base") : flat(ruminantBubbleSmallMask, beakX + 1, beakY - 1, ring, "base"));
    } else {
        const nx = beakX + (t.snotNostril === "left" ? 0 : 1);
        parts.push(t.snot === "small" ? flat(dot, nx, beakY + 1, ring, "base") : flat(ruminantBubbleSmallMask, nx - 1, beakY + 1, ring, "base"));
    }
    return parts;
}

/** Feathers down her legs: each leg gets its upper rows widened by a pixel each side, in her coat's colour, drawn where the leg is, so they move with it. */
function feathered(legs: readonly AnimalPart[], ramp: Ramp): AnimalPart[] {
    return legs.flatMap((leg) => {
        const rows = leg.mask.slice(0, Math.max(1, leg.mask.length - 1));
        const wide = rows.map((row) => "0" + row + "0").map((row) => [...row].map((_, i) => (row[i - 1] === "1" || row[i] === "1" || row[i + 1] === "1" ? "1" : "0")).join(""));
        const first = Math.min(...wide.map((r) => r.indexOf("1")));
        const last = Math.max(...wide.map((r) => r.lastIndexOf("1")));
        return [leg, flat(wide.map((r) => r.slice(first, last + 1)), leg.x - 1 + first, leg.y, ramp, "base")];
    });
}
const chestRamp = (t: AnimalTraits) => (t.chestColor ? rampFromHex(t.chestColor as HexColor) : t.chestPlumage !== "coat" ? chickenPlumage[t.chestPlumage] : undefined);
/** The ramp a part of her (her wings, her head) is drawn in: a custom hex colour, or one of the colours of feathers, or the colour of the rest of her. */
const partRamp = (color: string, plumage: "coat" | keyof typeof chickenPlumage, coat: Ramp) => (color ? rampFromHex(color as HexColor) : plumage !== "coat" ? chickenPlumage[plumage] : coat);
/** Her neck feathers are a band across the top of her body, under her head: from the side behind the head, from the front and from behind across the shoulders. Her back is a patch on her rump from the side, and across her back from behind. */
const SIDE_HACKLE_X = 3;
const SIDE_HACKLE_Y = 4;
const FRONT_HACKLE_X = 2;
const FRONT_HACKLE_Y = 5;
const SIDE_SADDLE_X = 1;
const SIDE_SADDLE_Y = 5;
const BACK_SADDLE_X = 3;
const BACK_SADDLE_Y = 6;
/** A crest stands on the top of the head: from the front and from behind it is centred on the head, from the side it sweeps back. Its rows end on the top row of the head. */
const FRONT_CREST_X = 2;
const SIDE_CREST_X = 5;
const crests = {
    small: { front: chickenFrontCrestSmallMask, side: chickenSideCrestSmallMask, sideX: SIDE_CREST_X + 1 },
    puff: { front: chickenFrontCrestMask, side: chickenSideCrestMask, sideX: SIDE_CREST_X }
} as const;
/** The row a crest of this mask starts on, so that it ends on the top row of the head. */
const crestY = (mask: readonly string[]) => HEAD_Y + 1 - mask.length;
/** The muffs, under her cheeks and her beak; the patch of bare skin round her eyes and beak; and the earlobes, which are on the cheeks, in the front and the side view. */
const FRONT_MUFFS_X = 3;
const FRONT_MUFFS_Y = 4;
const SIDE_MUFFS_X = 7;
const SIDE_MUFFS_Y = 4;
const FRONT_FACE_X = 4;
const SIDE_FACE_X = 8;
const FACE_Y = EYES_Y;
const FRONT_LOBES = [{ x: 3, y: 3 }, { x: 8, y: 3 }];
const SIDE_LOBES = [{ x: 7, y: 3 }];
/** Fluffy, her body is rounder and her tail a row longer, and her feathers have flecks of light: the flecks are laid on the body. */
const FLUFF_X = { front: 2, side: 1 };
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
function legsOf(view: AnimalView, pose: LegPose, t: AnimalTraits, legColours: Ramp) {
    const side = view === "side";
    if (t.scratchPose === "none") {
        return side
            ? standOn(chickenSideLegMask, [{ x: 4 }, { x: 6 }], SIDE_LEGS_Y, legColours, "base", view, pose, { left: [0], right: [1] })
            : standOn(chickenFrontLegMask, [{ x: 3 }, { x: 7, mirror: true }], FRONT_LEGS_Y, legColours, "base", view, pose, { left: [0], right: [1] });
    }
    const lifted = t.scratchPose === "lift";
    const still = { left: [], right: [] };
    if (side) {
        const standing = standOn(chickenSideLegMask, [{ x: 4 }], SIDE_LEGS_Y, legColours, "base", view, "neutral", still);
        const scratching = lifted ? flat(chickenSideLegMask, 7, SIDE_LEGS_Y - SCRATCH_LIFT_SIDE, legColours, "base") : flat(mirrorMask(chickenSideLegMask), 5, SIDE_LEGS_Y, legColours, "base");
        return [...standing, scratching];
    }
    const standing = standOn(chickenFrontLegMask, [{ x: 7, mirror: true }], FRONT_LEGS_Y, legColours, "base", view, "neutral", still);
    const scratching = lifted ? flat(chickenFrontLegMask, 2, FRONT_LEGS_Y - SCRATCH_LIFT_FRONT, legColours, "base") : flat(chickenFrontLegMask, 4, FRONT_LEGS_Y, legColours, "base");
    return [scratching, ...standing];
}

/**
 * How far a chicken shakes her tail. From behind it goes a pixel to one side and the other. From the side, where side to side is back and forth along her body, it is bent about its
 * root, which stays where it is: the top of the tail moves `SIDE_LEAN` columns and each row below it a share of that, so it swings like a tail and does not slide or hop.
 */
const SHAKE = 1;
// A shaken tail from behind records its shake as a `motion`, so a smaller chicken scales where the tail is and its shake separately, and it never shakes by less than a pixel.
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
    chickenStages,
    combs: chickenCombs,
    wattles: chickenWattles,
    tails: chickenTails,
    // Her head moves on its own, on a body that stays put: raised, it goes back and up a pixel; lowered, it goes down and forward to the ground, for a peck.
    headOffset(view: AnimalView, pose: AnimalHeadPose, t: AnimalTraits) {
        if (pose === "level") return { x: 0, y: 0 };
        // A smaller chicken's head reaches the ground sooner, and does not go as far forward: a chick's starts lower down, and a juvenile's body is smaller, so her head stays on it.
        const down = t.chickenStage === "chick" ? 3 : t.chickenStage === "juvenile" ? 3 : 4;
        const forward = t.chickenStage === "juvenile" ? 2 : 3;
        if (view === "side") return pose === "raised" ? { x: -1, y: -1 } : { x: forward, y: down };
        return { x: 0, y: pose === "raised" ? -1 : down };
    },
    // A chick is drawn on her own, not scaled down from an adult: a ball of down with a small head, no comb or wattle.
    groups: (view, pose, t) => (t.chickenStage === "chick" ? chickGroups(view, pose, t) : atChickenStage(groupsOf(view, pose, t), view, t.chickenStage))
};

function groupsOf(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    // A juvenile has a small comb and wattle, and only an adult has a rooster's sickle tail.
    const stage = t.chickenStage;
    const coat: Ramp = animalCoats[t.coat as AnimalCoat];
    // The red of her comb and her wattle: a custom colour, or the red she has.
    const red = t.combColor ? rampFromHex(t.combColor as HexColor) : chickenCombColours[t.combShade];
    const tailColours = tailRamp(t, coat);
    const chest = chestRamp(t);
    // These two are only drawn when they differ from her coat.
    const optional = (color: string, plumage: "coat" | keyof typeof chickenPlumage) => (color || plumage !== "coat" ? partRamp(color, plumage, coat) : undefined);
    const hackle = optional(t.hackleColor, t.hacklePlumage);
    const saddle = optional(t.saddleColor, t.saddlePlumage);
    // Legs, the beak, the skin of her face and her earlobes are each one flat colour.
    const legColours = flatColour(t.legColor, chickenLegColours[t.legShade])!;
    const beakColours = flatColour(t.beakColor, chickenBeakColours[t.beakShade])!;
    const faceColours = flatColour(t.faceColor, t.faceShade === "none" ? undefined : chickenFaceColours[t.faceShade]);
    const lobeColours = flatColour(t.earlobeColor, t.earlobe === "none" ? undefined : chickenEarlobeColours[t.earlobe]);
    const fluffy = t.fluff === "fluffy";
    // Her legs and the patches of colour on her grow with her.
    const legsFor = (v: AnimalView, p: LegPose) => (t.legFeathers === "feathered" ? feathered(legsOf(v, p, t, legColours), coat) : legsOf(v, p, t, legColours)).map((leg): AnimalPart => ({ ...leg, grow: true }));
    const patch = (mask: PixelMask, x: number, y: number, ramp: Ramp): AnimalPart => ({ ...flat(mask, x, y, ramp, "base"), grow: true });
    const crest = t.crest === "none" ? undefined : crests[t.crest];
    const lobes = (spots: readonly { x: number; y: number }[]) => (lobeColours ? spots.map((s) => flat(dot, s.x, s.y, lobeColours, "base")) : []);
    const wingColours = partRamp(t.wingColor, t.wingPlumage, coat);
    const headColours = partRamp(t.headColor, t.headPlumage, coat);
    const sickle = t.tail === "sickle" && stage === "adult";
    // Shaking her tail, she moves it a pixel one way or the other.
    const shake = t.tailPose === "left" ? -SHAKE : t.tailPose === "right" ? SHAKE : 0;
    // A chicken always has a comb and a wattle, of the height and length she has.
    const comb = combs[stage === "juvenile" ? "short" : t.comb];
    const wattle = wattles[stage === "juvenile" ? "short" : t.wattle];
    if (view === "side") {
        // From the side her tail swings back and forth, bent about where it joins her.
        const swung = bend(sickle ? chickenSideTailSickleMask : fluffy ? chickenSideTailFluffyMask : chickenSideTailMask, shake * SIDE_LEAN);
        const sideTail = shaded(swung.mask, (sickle ? SIDE_SICKLE_X : 0) + swung.left, sickle ? SIDE_SICKLE_Y : SIDE_TAIL_Y, tailColours);
        return [
            {
                name: "body",
                parts: [
                    ...legsFor(view, pose),
                    sideTail,
                    shaded(fluffy ? chickenSideBodyFluffyMask : chickenSideBodyMask, 1, SIDE_BODY_Y, coat),
                    ...(fluffy ? [flat(chickenSideFluffMask, FLUFF_X.side, SIDE_BODY_Y, coat, "highlight")] : []),
                    ...(saddle ? [patch(chickenSideSaddleMask, SIDE_SADDLE_X, SIDE_SADDLE_Y, saddle)] : []),
                    ...(hackle ? [patch(chickenSideHackleMask, SIDE_HACKLE_X, SIDE_HACKLE_Y, hackle)] : []),
                    ...(chest ? [patch(chickenSideChestMask, SIDE_CHEST_X, SIDE_CHEST_Y, chest)] : []),
                    // Folded, the wing is a mark of a darker tone on the body; spread or raised it is a shape of its own over the body.
                    ...(t.wingPose === "folded" ? [flat(chickenSideWingMask, 3, SIDE_WING_Y, wingColours, "shadow")] : [shaded(wingAt[t.wingPose].mask, SIDE_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, wingColours)])
                ]
            },
            {
                name: "head",
                parts: [
                    shaded(chickenSideHeadMask, 6, HEAD_Y, headColours),
                    ...(faceColours ? [patch(chickenSideFacePatchMask, SIDE_FACE_X, FACE_Y, faceColours)] : []),
                    // From the side the comb sweeps back along the head: its base is on the top of the head, and each row above it is a column further back.
                    ...(comb ? [flat(comb.side, SIDE_COMB_BASE_X + 2 - comb.side[0].length, combY(comb.side), red, "base")] : []),
                    ...(crest ? [shaded(crest.side, crest.sideX, crestY(crest.side), headColours)] : []),
                    flat(dot, 10, BEAK_Y, beakColours, "base"),
                    ...(t.muffs === "muffs" ? [shaded(chickenSideMuffsMask, SIDE_MUFFS_X, SIDE_MUFFS_Y, headColours)] : []),
                    ...lobes(SIDE_LOBES),
                    ...(wattle ? [flat(wattle.side, 9, WATTLE_Y, red, "base")] : []),
                    ...eyesOf(t, "side", { open: [[8, EYES_Y]], closed: [[8, BEAK_Y]], beak: [10, BEAK_Y] })
                ]
            }
        ];
    }
    // Spread or raised, a wing on each side is drawn behind the body, which covers where it joins; the right one is the left one turned round.
    const wings = t.wingPose === "folded" ? [] : [shaded(wingAt[t.wingPose].mask, FRONT_WING_ROOT_X + 1 - wingAt[t.wingPose].mask[0].length, wingAt[t.wingPose].y, wingColours), { ...shaded(mirrorMask(wingAt[t.wingPose].mask), 2 + 8, wingAt[t.wingPose].y, wingColours), mirrored: true as const }];
    const legs = legsFor(view, pose);
    const body = shaded(fluffy ? chickenFrontBodyFluffyMask : chickenFrontBodyMask, 2, FRONT_BODY_Y, coat);
    const down = fluffy ? [flat(chickenFrontFluffMask, FLUFF_X.front, FRONT_BODY_Y, coat, "highlight")] : [];
    // From the front there is her chest and her neck feathers; from behind her neck feathers and her back.
    const patches =
        view === "front"
            ? [...(hackle ? [patch(chickenFrontHackleMask, FRONT_HACKLE_X, FRONT_HACKLE_Y, hackle)] : []), ...(chest ? [patch(chickenFrontChestMask, FRONT_CHEST_X, FRONT_CHEST_Y, chest)] : [])]
            : [...(hackle ? [patch(chickenFrontHackleMask, FRONT_HACKLE_X, FRONT_HACKLE_Y, hackle)] : []), ...(saddle ? [patch(chickenBackSaddleMask, BACK_SADDLE_X, BACK_SADDLE_Y, saddle)] : [])];
    const crown = [shaded(chickenFrontHeadMask, 3, HEAD_Y, headColours), ...(view === "front" && faceColours ? [patch(chickenFrontFacePatchMask, FRONT_FACE_X, FACE_Y, faceColours)] : []), ...(comb ? [flat(comb.front, 5, combY(comb.front), red, "base")] : []), ...(crest ? [shaded(crest.front, FRONT_CREST_X, crestY(crest.front), headColours)] : [])];
    // Seen from behind, her head is further away than her body, which is in front of it, and so is her tail, a sickle one over her back too: the head is drawn first, and her body over it. When she pecks, her head goes down behind her body.
    if (view === "back") {
        return [
            { name: "head", parts: crown },
            { name: "body", parts: [...legs, ...wings, body, ...down, ...patches, ...(sickle ? [] : [{ ...shaded(fluffy ? chickenBackTailFluffyMask : chickenBackTailMask, 4 + shake, BACK_TAIL_Y, tailColours), ...(shake ? { motion: { x: shake, y: 0 } } : {}) }])] },
            ...(sickle ? [{ name: "body" as const, parts: [shaded(chickenBackTailSickleMask, BACK_SICKLE_X + shake, BACK_SICKLE_Y, tailColours)] }] : [])
        ];
    }
    return [
        {
            name: "body",
            parts: [...legs, ...wings, body, ...down, ...patches, ...(t.wingPose === "folded" ? [flat(chickenFrontWingMask, 2, FRONT_WING_Y, wingColours, "shadow"), flat(chickenFrontWingMask, 9, FRONT_WING_Y, wingColours, "shadow")] : [])]
        },
        {
            name: "head",
            parts: [...crown, flat(chickenFrontBeakMask, 5, BEAK_Y, beakColours, "base"), ...(t.muffs === "muffs" ? [shaded(chickenFrontMuffsMask, FRONT_MUFFS_X, FRONT_MUFFS_Y, headColours)] : []), ...lobes(FRONT_LOBES), ...(wattle ? [flat(wattle.front, 5, WATTLE_Y, red, "base")] : []), ...eyesOf(t, "front", { open: [[4, EYES_Y], [7, EYES_Y]], closed: [[3, BEAK_Y], [7, BEAK_Y]], beak: [5, BEAK_Y] })]
        }
    ];
}

/**
 * A chick, drawn on her own: a ball of down, yellow, white, brown or black (`chickenChickCoats`), with a small round head, a tiny beak, no comb or wattle, stubby legs and a tuft for a tail. A chick has no crest, muffs,
 * earlobes, leg feathers or sickle, nor the neck and back feathers of a grown bird, and her feathers are never one of the colours of a grown bird's (`chestPlumage` and the like are ignored). Her legs, her beak, the bare skin of her face, and a custom hex colour for her head, wings, tail or chest, are what she has set.
 */
function chickGroups(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    const coat: Ramp = chickenChickCoats[t.coat as keyof typeof chickenChickCoats];
    // A chick is one colour: the fixed colours of feathers (green, bronze and the like) are a grown bird's and do not apply to her. A custom colour, which is asked for by hex, does.
    const tailColours = t.tailColor ? rampFromHex(t.tailColor as HexColor) : coat;
    const chest = t.chestColor ? rampFromHex(t.chestColor as HexColor) : undefined;
    const wingColours = partRamp(t.wingColor, "coat", coat);
    const headColours = partRamp(t.headColor, "coat", coat);
    const legColours = flatColour(t.legColor, chickenLegColours[t.legShade])!;
    const beakColours = flatColour(t.beakColor, chickenBeakColours[t.beakShade])!;
    const faceColours = flatColour(t.faceColor, t.faceShade === "none" ? undefined : chickenFaceColours[t.faceShade]);
    const legs = chickLegs(view, pose, t, legColours);
    // Only the end of her tail wiggles: the rest of it stays where it is.
    const wiggle = t.tailPose;
    if (view === "side") {
        const tuft = wiggle === "left" ? chickSideTuftLeftMask : wiggle === "right" ? chickSideTuftRightMask : chickSideTuftMask;
        // Folded, the wing is a mark on her body; opened, it moves a pixel towards her head, from her shoulder: hanging it is a bigger mark; lowered, spread or raised it is a shape of its own, behind her back, out from her side, or standing up from her back.
        const wing =
            t.wingPose === "folded" ? flat(chickSideWingMask, 4, 8, wingColours, "shadow")
            : t.wingPose === "hang" ? flat(chickSideWingHangMask, 5, 8, wingColours, "shadow")
            : t.wingPose === "down" ? shaded(chickWingTallMask, 4, 9, wingColours)
            : t.wingPose === "out" ? shaded(chickWingOutMask, 2, 8, wingColours)
            : shaded(chickWingTallMask, 5, 5, wingColours);
        return [
            {
                name: "body",
                parts: [
                    ...legs,
                    shaded(tuft, 2, 7, tailColours),
                    shaded(chickSideBodyMask, 3, 7, coat),
                    flat(chickSideDownMask, 3, 7, coat, "highlight"),
                    ...(chest ? [flat(chickChestMask, 7, 8, chest, "base")] : []),
                    wing
                ]
            },
            {
                name: "head",
                parts: [
                    shaded(chickSideHeadMask, 6, 4, headColours),
                    ...(faceColours ? [flat(chickChestMask, 9, 5, faceColours, "base")] : []),
                    flat(dot, 11, 6, beakColours, "base"),
                    ...eyesOf(t, "side", { open: [[9, 5]], closed: [[8, 6]], beak: [11, 6] })
                ]
            }
        ];
    }
    const body = [shaded(chickFrontBodyMask, 3, 7, coat), flat(chickFrontDownMask, 3, 7, coat, "highlight")];
    const head = shaded(chickFrontHeadMask, 3, 4, headColours);
    // A wing on each side, the right one the left one turned round, behind her body (which covers where it joins): folded they are a mark on her sides.
    const spread = {
        hang: { mask: chickWingTallMask, x: 2, y: 8 },
        down: { mask: chickWingTallMask, x: 2, y: 9 },
        out: { mask: chickWingOutMask, x: 1, y: 8 },
        up: { mask: chickWingTallMask, x: 2, y: 6 }
    } as const;
    const wings = t.wingPose === "folded" ? [] : [shaded(spread[t.wingPose].mask, spread[t.wingPose].x, spread[t.wingPose].y, wingColours), shaded(mirrorMask(spread[t.wingPose].mask), 12 - spread[t.wingPose].x - spread[t.wingPose].mask[0].length, spread[t.wingPose].y, wingColours)];
    const marks = t.wingPose === "folded" ? [flat(chickFrontWingMask, 3, 8, wingColours, "shadow"), flat(chickFrontWingMask, 8, 8, wingColours, "shadow")] : [];
    if (view === "back") {
        const tuft = wiggle === "left" ? chickBackTuftLeftMask : wiggle === "right" ? chickBackTuftRightMask : chickBackTuftMask;
        return [
            // From behind her head is further away than her body, which is over it.
            { name: "head", parts: [head] },
            { name: "body", parts: [...legs, ...wings, ...body, shaded(tuft, 4, 8, tailColours), ...marks] }
        ];
    }
    return [
        { name: "body", parts: [...legs, ...wings, ...body, ...(chest ? [flat(chickChestMask, 5, 8, chest, "base")] : []), ...marks] },
        { name: "head", parts: [head, ...(faceColours ? [flat(chickChestMask, 5, 5, faceColours, "base")] : []), flat(chickenFrontBeakMask, 5, 6, beakColours, "base"), ...eyesOf(t, "front", { open: [[4, 5], [7, 5]], closed: [[3, 6], [7, 6]], beak: [5, 6] })] }
    ];
}

/** A chick's legs: standing, or walking by `pose`; or, scratching, standing on one leg while the other is lifted and then raked back along the ground, as an adult's are. */
function chickLegs(view: AnimalView, pose: LegPose, t: AnimalTraits, ramp: Ramp): AnimalPart[] {
    const side = view === "side";
    if (t.scratchPose === "none") {
        return side
            ? standOn(chickSideLegMask, [{ x: 5 }, { x: 7 }], CHICK_LEGS_Y, ramp, "base", view, pose, { left: [0], right: [1] })
            : standOn(chickFrontLegMask, [{ x: 4 }, { x: 7 }], CHICK_LEGS_Y, ramp, "base", view, pose, { left: [0], right: [1] });
    }
    const lifted = t.scratchPose === "lift";
    const still = { left: [], right: [] };
    if (side) {
        const standing = standOn(chickSideLegMask, [{ x: 5 }], CHICK_LEGS_Y, ramp, "base", view, "neutral", still);
        return [...standing, lifted ? flat(chickSideLegMask, 8, CHICK_LEGS_Y - 1, ramp, "base") : flat(mirrorMask(chickSideLegMask), 6, CHICK_LEGS_Y, ramp, "base")];
    }
    const standing = standOn(chickFrontLegMask, [{ x: 7 }], CHICK_LEGS_Y, ramp, "base", view, "neutral", still);
    return [lifted ? flat(chickFrontLegMask, 3, CHICK_LEGS_Y - 1, ramp, "base") : flat(chickFrontLegMask, 5, CHICK_LEGS_Y, ramp, "base"), ...standing];
}
