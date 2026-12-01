import { mirrorMask } from "../../../core/maskUtils";
import { rampFromHex, type HexColor } from "../../../core/customColor";
import { animalCoats, animalGrass, duckDownCoats, chickenBeakColours, chickenLegColours, type AnimalCoat } from "../../palette";
import { birdFrontChestMask } from "../../masks/bird/frontChest.mask";
import { birdSideChestMask } from "../../masks/bird/sideChest.mask";
import { duckFrontCollarMask } from "../../masks/bird/duck/frontCollar.mask";
import { ruminantGrassMidMask } from "../../masks/ruminant/grassMid.mask";
import { ruminantGrassShortMask } from "../../masks/ruminant/grassShort.mask";
import { duckSideTailUpMask } from "../../masks/bird/duck/sideTailUp.mask";
import { duckSideUpendMask } from "../../masks/bird/duck/sideUpend.mask";
import { duckSideUpendTailMask } from "../../masks/bird/duck/sideUpendTail.mask";
import { duckSideCollarMask } from "../../masks/bird/duck/sideCollar.mask";
import { patternOn } from "./pattern";
import { birdBackTailMask } from "../../masks/bird/backTail.mask";
import { duckFrontBillMask } from "../../masks/bird/duck/frontBill.mask";
import { duckFrontBodyMask } from "../../masks/bird/duck/frontBody.mask";
import { duckFrontHeadMask } from "../../masks/bird/duck/frontHead.mask";
import { birdFrontWingMask } from "../../masks/bird/frontWing.mask";
import { birdFrontLegMask } from "../../masks/bird/frontLeg.mask";
import { duckSideBillSmallMask } from "../../masks/bird/duck/sideBillSmall.mask";
import { duckFrontBillSmallMask } from "../../masks/bird/duck/frontBillSmall.mask";
import { duckSideBillMask } from "../../masks/bird/duck/sideBill.mask";
import { duckSideBodyMask } from "../../masks/bird/duck/sideBody.mask";
import { duckSideHeadMask } from "../../masks/bird/duck/sideHead.mask";
import { duckSideLegMask } from "../../masks/bird/duck/sideLeg.mask";
import { duckSideTailMask } from "../../masks/bird/duck/sideTail.mask";
import { duckSideWingMask } from "../../masks/bird/duck/sideWing.mask";
import { birdWingDownMask } from "../../masks/bird/wingDown.mask";
import { birdWingHangMask } from "../../masks/bird/wingHang.mask";
import { birdWingOutMask } from "../../masks/bird/wingOut.mask";
import { birdWingUpMask } from "../../masks/bird/wingUp.mask";
import { bend, chestRamp, tilt, eyesOf, flat, flatColour, own, partRamp, shaded, standOn, tailRamp } from "../helpers";
import type { Ramp } from "../../../core/sprite";
import type { LegPose } from "../../../avatar/legPoses";
import { atDuckStage } from "../ruminant/stages";
import { animalSwimPoses, animalWingPoses, duckStages, type AnimalEatPose, type AnimalGroup, type AnimalPart, type AnimalHeadPose, type AnimalTraits, type AnimalView, type Species } from "../types";
import { BACK_TAIL_X, FRONT_BODY_X, FRONT_CHEST_X, FRONT_HEAD_X, FRONT_LEG_XS, FRONT_LIFTED_LEG_X, FRONT_RAKED_LEG_X, FRONT_STANDING_LEG_XS, FRONT_WING_RIGHT_X, FRONT_WING_ROOT_X, SCRATCH_LIFT_FRONT, SCRATCH_LIFT_SIDE, SHAKE, SIDE_BODY_X, SIDE_CHEST_X, SIDE_HEAD_X, SIDE_LEAN, SIDE_LEG_XS, SIDE_LIFTED_LEG_X, SIDE_RAKED_LEG_X, SIDE_STANDING_LEG_XS, SIDE_WING_ROOT_X, WING_ROOT_Y } from "./layout";

// The heights things stand at, in the duck's own pixels (0 is the top of the picture). A duck sits lower than a chicken, with a shorter neck and shorter legs: the feet
// end on one line (row 11) in every view, so each view's legs start where its body ends.
const SIDE_LEGS_Y = 10;
const FRONT_LEGS_Y = 10;
const SIDE_BODY_Y = 5;
const FRONT_BODY_Y = 5;
/** The top of the head, in the front and the side view. */
const HEAD_Y = 1;
/** The eyes are one height in every view, and the flat bill is one row under them. */
const EYES_Y = HEAD_Y + 1;
const BILL_Y = EYES_Y + 1;
const SIDE_TAIL_Y = 4;
const BACK_TAIL_Y = 6;
const SIDE_WING_Y = 6;
const FRONT_WING_Y = 7;
/** The chest patch's rows (its x is shared with the chicken's, in `layout.ts`). */
const SIDE_CHEST_Y = SIDE_BODY_Y + 1;
const FRONT_CHEST_Y = FRONT_BODY_Y + 2;
/** The neck ring is on the lowest row of the head, where it joins the body. */
const COLLAR_Y = HEAD_Y + 3;
const SIDE_COLLAR_X = 6;
/**
 * Eating: a tuft of grass, a mid one when it bites and a short one as it chews, which moves a pixel to one side and the other. From the side the bill is on the ground (`TILT` rows lower, under the head, which
 * is tilted down) and the tuft stands up in front of it; from the front the tuft is a short one under the bill.
 */
const TILT_DEGREES = 40;
const FRONT_GRASS_X = 4;
/**
 * Swimming: the surface of the water is a row of the picture, and everything from it down (the legs, the lower body) is under it and not drawn. Foam is drawn on the surface in two phases, one for floating and the other for paddling, and
 * is a pale ring that shows on any water. A tipping duck puts its head down into the water, and its tail comes up; an upended one is head first under the water, and only its rump and tail show.
 */
const WATER_Y = 8;
const foam = own("#E6F4F9");
const FOAM = {
    float: ["011101101110", "000010000100"],
    paddle: ["110110111011", "001000010000"]
} as const;
const FRONT_COLLAR_X = 4;

// A wing that is not folded is the chicken's, turned about the shoulder: the row where it joins the body, and the end of the mask nearest the body.
const wingAt = {
    hang: { mask: birdWingHangMask, y: WING_ROOT_Y },
    up: { mask: birdWingUpMask, y: WING_ROOT_Y - 3 },
    out: { mask: birdWingOutMask, y: WING_ROOT_Y },
    down: { mask: birdWingDownMask, y: WING_ROOT_Y }
} as const;

/** Its legs: standing, or walking by `pose`; or, scratching, standing on one leg while the other is lifted and then raked back along the ground, as a chicken's are. */
function legsOf(view: AnimalView, pose: LegPose, LEGS: Ramp, t: AnimalTraits): AnimalPart[] {
    // A young duck's legs also swing a pixel as it steps from the side, since its small legs are close together and a lifted one would hardly show. The legs and the chest patch grow with the duck, so a young duck's legs are smaller and its steps still move them.
    return rawLegsOf(view, pose, LEGS, t).map((leg): AnimalPart => ({ ...leg, grow: true }));
}

function rawLegsOf(view: AnimalView, pose: LegPose, LEGS: Ramp, t: AnimalTraits) {
    const side = view === "side";
    if (t.scratchPose === "none") {
        return side
            ? standOn(duckSideLegMask, SIDE_LEG_XS, SIDE_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] }, t.duckStage === "adult" ? 0 : 1)
            : standOn(birdFrontLegMask, FRONT_LEG_XS, FRONT_LEGS_Y, LEGS, "base", view, pose, { left: [0], right: [1] });
    }
    const lifted = t.scratchPose === "lift";
    const still = { left: [], right: [] };
    if (side) {
        const standing = standOn(duckSideLegMask, SIDE_STANDING_LEG_XS, SIDE_LEGS_Y, LEGS, "base", view, "neutral", still);
        const scratching = lifted ? { ...flat(duckSideLegMask, SIDE_LIFTED_LEG_X, SIDE_LEGS_Y - SCRATCH_LIFT_SIDE, LEGS, "base"), motion: { x: 0, y: -SCRATCH_LIFT_SIDE } } : flat(mirrorMask(duckSideLegMask), SIDE_RAKED_LEG_X, SIDE_LEGS_Y, LEGS, "base");
        return [...standing, scratching];
    }
    const standing = standOn(birdFrontLegMask, FRONT_STANDING_LEG_XS, FRONT_LEGS_Y, LEGS, "base", view, "neutral", still);
    const scratching = lifted ? { ...flat(birdFrontLegMask, FRONT_LIFTED_LEG_X, FRONT_LEGS_Y - SCRATCH_LIFT_FRONT, LEGS, "base"), motion: { x: 0, y: -SCRATCH_LIFT_FRONT } } : flat(birdFrontLegMask, FRONT_RAKED_LEG_X, FRONT_LEGS_Y, LEGS, "base");
    return [scratching, ...standing];
}

/**
 * A duck is drawn in the chicken's way, in a body and a head that moves on its own, and does what a chicken does: it folds, opens and flaps its wings, shakes its tail, scratches, dips its head, and sleeps with its eyes closed and
 * a bubble at its bill. It has no comb, wattle, crest or sickle tail, and a flat bill, wide from the front and long from the side, where a chicken has a small beak.
 */
/** The tuft of grass a duck is eating: from the side it stands on the ground at the tip of the bill (`tipX`, and `under`, the row under it), from the front it is a short one under the bill. */
function grassTuft(t: AnimalTraits, side: boolean, tipX = 0, under = 0): AnimalPart[] {
    if (t.eatPose === "none") return [];
    const mask = side && t.eatPose === "reach" ? ruminantGrassMidMask : ruminantGrassShortMask;
    const x = (side ? tipX : FRONT_GRASS_X + 1) + (t.eatPose === "chew" ? 1 : t.eatPose === "chew2" ? -1 : 0);
    return [flat(mask, x, side ? under - mask.length : BILL_Y + 1, own(animalGrass[t.grass]), "base")];
}

/**
 * Pecking and eating, seen from the side, the whole head is turned down together, the bill keeping its place on it, so that the tip of the bill is on the ground, and a tuft of grass stands in front of the tip. It is
 * done after the duck is scaled to its stage, about the lower left corner of its head, so a young duck's bill is not left behind by its smaller head.
 */
function lowerHead(parts: readonly AnimalPart[], t: AnimalTraits): AnimalPart[] {
    const head = parts[0];
    const billAt = t.collar === "ring" && t.duckStage !== "duckling" ? 2 : 1;
    // A young duck's head is only a few pixels, and turned they would be a scatter of them: it keeps its shape and its bill points down from the front of it, a row lower.
    const turned = t.duckStage === "adult" ? tilt(parts, head.x, head.y + head.mask.length - 1, TILT_DEGREES) : parts.map((part, i) => (i === billAt ? { ...part, y: part.y + 1 } : part));
    const bill = turned[billAt];
    return [...turned, ...grassTuft(t, true, bill.x + bill.mask[0].length, bill.y + bill.mask.length)];
}

function groupsOf(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    const grown: AnimalTraits = t.duckStage === "duckling" ? { ...t, headPlumage: "coat", chestPlumage: "coat", wingPlumage: "coat", tailPlumage: "coat", pattern: "none", collar: "none" } : t;
    const groups = standing(view, pose, grown);
    if (t.swimPose === "none") return groups;
    // Afloat, what is under the surface is cut off (the head too, when it tips) and the foam is drawn over the cut.
    return groups.map((group) => ({
        ...group,
        parts: [...group.parts.map((part): AnimalPart => (group.name === "body" || t.swimPose === "tip" ? { ...part, clip: WATER_Y } : part)), ...(group.name === "body" ? [flat(FOAM[t.swimPose === "float" ? "float" : "paddle"], 0, WATER_Y, foam, "base")] : [])]
    }));
}

function standing(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    // A duckling is one colour, its down: it has none of the colours of feathers, markings or ring of a grown duck.
    const coat = t.duckStage === "duckling" ? duckDownCoats[t.coat as keyof typeof duckDownCoats] : animalCoats[t.coat as AnimalCoat];
    // Each part is its coat's colour, a colour of feathers (a mallard's green head) or a custom hex colour; the chest is only drawn when it is another colour. The bill and the legs are one flat colour each.
    const headColours = partRamp(t.headColor, t.headPlumage, coat);
    const wingColours = partRamp(t.wingColor, t.wingPlumage, coat);
    const tailColours = tailRamp(t, coat);
    const chest = chestRamp(t);
    const legColours = flatColour(t.legColor, chickenLegColours[t.legShade])!;
    const BEAK = flatColour(t.beakColor, chickenBeakColours[t.beakShade])!;
    const markColours = t.patternColor ? own(rampFromHex(t.patternColor as HexColor).base) : own(coat.outline);
    const ringColours = t.collarColor ? own(rampFromHex(t.collarColor as HexColor).base) : own(animalCoats.white.base);
    const marks = (shape: readonly string[], x: number, y: number, salt: number) => {
        const mask = patternOn(shape, t.pattern, t.spotSeed, salt);
        return mask ? [flat(mask, x, y, markColours, "base")] : [];
    };
    const shake = t.tailPose === "left" ? -SHAKE : t.tailPose === "right" ? SHAKE : 0;
    const wing = wingAt[t.wingPose as keyof typeof wingAt];
    // A young duck has a smaller bill, to go with its smaller head.
    const young = t.duckStage !== "adult";
    // Scaled down, a young duck's eyes and bill would be on one row, so its bill is put a row lower to start with.
    const billY = BILL_Y + (young ? 1 : 0);
    const swimming = t.swimPose !== "none";
    const dabbling = t.swimPose === "tip";
    // Upended, its head is under the water and what shows is its rump with its tail straight up, seen from the side and from behind; from the front, only the tail over its back.
    if (t.swimPose === "upend") {
        if (view === "side") return [{ name: "body", parts: [shaded(duckSideUpendTailMask, 3, 1, tailColours), shaded(duckSideUpendMask, 2, 4, coat), ...marks(duckSideUpendMask, 2, 4, 4)] }, { name: "head", parts: [] }];
        if (view === "back") return [{ name: "head", parts: [] }, { name: "body", parts: [shaded(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y - 1, coat), ...marks(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y - 1, 3), shaded(birdBackTailMask, BACK_TAIL_X, 1, tailColours)] }];
        return [{ name: "body", parts: [shaded(birdBackTailMask, BACK_TAIL_X, 2, tailColours), shaded(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y, coat), ...marks(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y, 2)] }, { name: "head", parts: [] }];
    }
    const sideHead = (): AnimalPart[] => [shaded(duckSideHeadMask, SIDE_HEAD_X, HEAD_Y, headColours), ...(t.collar === "ring" ? [flat(duckSideCollarMask, SIDE_COLLAR_X, COLLAR_Y, ringColours, "base")] : []), flat(young ? duckSideBillSmallMask : duckSideBillMask, 10, billY, BEAK, "base"), ...eyesOf(t, "side", { open: [[8, EYES_Y]], closed: [[7, EYES_Y]], beak: [12, billY] })];
    if (view === "side") {
        const swung = bend(duckSideTailMask, shake * SIDE_LEAN);
        return [
            {
                name: "body",
                parts: [
                    ...(swimming ? [] : legsOf(view, pose, legColours, t)),
                    dabbling ? shaded(duckSideTailUpMask, 0, SIDE_TAIL_Y - 2, tailColours) : shaded(swung.mask, swung.left, SIDE_TAIL_Y, tailColours),
                    shaded(duckSideBodyMask, SIDE_BODY_X, SIDE_BODY_Y, coat),
                    ...marks(duckSideBodyMask, SIDE_BODY_X, SIDE_BODY_Y, 1),
                    ...(chest ? [{ ...flat(birdSideChestMask, SIDE_CHEST_X, SIDE_CHEST_Y, chest, "base"), grow: true as const }] : []),
                    // Folded, the wing is a mark of a darker tone on the body; spread or raised it is a shape of its own over the body.
                    t.wingPose === "folded" ? flat(duckSideWingMask, 2, SIDE_WING_Y, wingColours, "shadow") : shaded(wing.mask, SIDE_WING_ROOT_X + 1 - wing.mask[0].length, wing.y, wingColours)
                ]
            },
            {
                name: "head",
                parts: sideHead()
            }
        ];
    }
    const legs = swimming ? [] : legsOf(view, pose, legColours, t);
    // Spread or raised, a wing on each side is drawn behind the body, which covers where it joins; the right one is the left one turned round.
    const wings = t.wingPose === "folded" ? [] : [shaded(wing.mask, FRONT_WING_ROOT_X + 1 - wing.mask[0].length, wing.y, wingColours), { ...shaded(mirrorMask(wing.mask), FRONT_WING_RIGHT_X, wing.y, wingColours), mirrored: true as const }];
    const body = shaded(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y, coat);
    const head = shaded(duckFrontHeadMask, FRONT_HEAD_X, HEAD_Y, headColours);
    const ring = t.collar === "ring" ? [flat(duckFrontCollarMask, FRONT_COLLAR_X, COLLAR_Y, ringColours, "base")] : [];
    // From behind her head is further away than her body, which is over it, and so is her tail.
    if (view === "back") {
        const tail = { ...shaded(birdBackTailMask, BACK_TAIL_X + shake, BACK_TAIL_Y - (dabbling ? 2 : 0), tailColours), ...(shake ? { motion: { x: shake, y: 0 } } : {}) };
        return [{ name: "head", parts: [head] }, { name: "body", parts: [...legs, ...wings, body, tail, ...marks(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y, 3), ...ring] }];
    }
    return [
        { name: "body", parts: [...legs, ...wings, body, ...marks(duckFrontBodyMask, FRONT_BODY_X, FRONT_BODY_Y, 2), ...(chest ? [{ ...flat(birdFrontChestMask, FRONT_CHEST_X, FRONT_CHEST_Y, chest, "base"), grow: true as const }] : []), ...(t.wingPose === "folded" ? [flat(birdFrontWingMask, 2, FRONT_WING_Y, wingColours, "shadow"), flat(birdFrontWingMask, 9, FRONT_WING_Y, wingColours, "shadow")] : [])] },
        { name: "head", parts: [head, ...ring, flat(young ? duckFrontBillSmallMask : duckFrontBillMask, young ? 5 : 4, billY, BEAK, "base"), ...grassTuft(t, false), ...eyesOf(t, "front", { open: [[4, EYES_Y], [7, EYES_Y]], closed: [[3, EYES_Y], [7, EYES_Y]], beak: [5, billY] })] }
    ];
}

/** Where an adult duck's head goes for a head pose. */
function adultHeadOffset(view: AnimalView, pose: AnimalHeadPose, t: AnimalTraits): { x: number; y: number } {

    // Dabbling, the head goes down into the water, forward from the side.
    if (t.swimPose === "tip") return view === "side" ? { x: 3, y: 4 } : { x: 0, y: 4 };
    // Afloat, the head stays up (it does not peck at the water) and bobs forward and back as it swims: back when floating, a pixel forward when paddling, as seen from the side.
    if (t.swimPose !== "none") return { x: t.swimPose === "paddle" && view === "side" ? 1 : 0, y: 0 };
    if (pose === "level") return { x: 0, y: 0 };
    if (view === "side") return pose === "raised" ? { x: -1, y: -1 } : { x: 3, y: 3 };
    return { x: 0, y: pose === "raised" ? -1 : 5 };
}

/** A leg: a part that grows with the duck and is one flat colour (a chest patch, the only other, is not). */
const isLeg = (part: AnimalPart) => part.grow === true && part.ramp.base === part.ramp.outline && part.ramp.base === part.ramp.shadow;

export const duck: Species = {
    coats: ["white", "yellow", "brown", "black", "grey", "cream", "tan"],
    wingPoses: animalWingPoses,
    swimPoses: animalSwimPoses,
    // Chewing bobs the head: up a pixel on one chew and back on the next, as a cow's does.
    eatOffset(_view: AnimalView, pose: AnimalEatPose) {
        return { x: 0, y: pose === "chew" ? -1 : 0 };
    },
    // Its head moves on its own, on a body that stays put: raised, it goes back and up a pixel; lowered, it goes down and forward to the water, to dip.
    headOffset(view: AnimalView, pose: AnimalHeadPose, t: AnimalTraits) {
        const o = adultHeadOffset(view, pose, t);
        // A duckling's head is against its body, so it bobs by tucking back a pixel when floating and sitting where it is when paddling, not by going forward off its body.
        if (t.duckStage === "duckling" && (t.swimPose === "float" || t.swimPose === "paddle") && view === "side") return { x: t.swimPose === "float" ? -1 : 0, y: 0 };
        // A smaller duck's head goes less far, but never less than a pixel when it goes at all.
        const k = t.duckStage === "duckling" ? 0.4 : t.duckStage === "juvenile" ? 0.6 : 1;
        const scaled = (d: number) => (d === 0 || k === 1 ? d : Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * k)));
        return { x: scaled(o.x), y: scaled(o.y) };
    },
    duckStages,
    groups(view, pose, t) {
        let staged = atDuckStage(groupsOf(view, pose, t), view, t.duckStage);
        // A duckling's body comes down to its feet, so its legs are drawn over it: they are small, and drawn behind the body they would not be seen (or when one is lifted to scratch or step).
        if (t.duckStage === "duckling") staged = staged.map((group) => (group.name === "body" ? { ...group, parts: [...group.parts.filter((part) => !isLeg(part)), ...group.parts.filter(isLeg)] } : group));
        return view === "side" && t.headPose === "lowered" && t.swimPose === "none" ? staged.map((group) => (group.name === "head" ? { ...group, parts: lowerHead(group.parts, t) } : group)) : staged;
    }
};
