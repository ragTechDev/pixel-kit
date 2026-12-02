import { animalCoats, animalInk, type AnimalCoat } from "../palette";
import { rampFromHex, type HexColor } from "../../core/customColor";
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
import { dogFrontEarFoldedMask } from "../masks/dog/frontEarFolded.mask";
import { dogFrontEarRoseMask } from "../masks/dog/frontEarRose.mask";
import { dogSideEarFoldedMask } from "../masks/dog/sideEarFolded.mask";
import { dogSideEarRoseMask } from "../masks/dog/sideEarRose.mask";
import { dogBackTailBobbedMask } from "../masks/dog/backTailBobbed.mask";
import { dogBackTailCurledMask } from "../masks/dog/backTailCurled.mask";
import { dogBackTailPlumedMask } from "../masks/dog/backTailPlumed.mask";
import { dogSideTailBobbedMask } from "../masks/dog/sideTailBobbed.mask";
import { dogSideTailCurledMask } from "../masks/dog/sideTailCurled.mask";
import { dogSideTailPlumedMask } from "../masks/dog/sideTailPlumed.mask";
import { dogSideHeadMask } from "../masks/dog/sideHead.mask";
import { dogSideLegMask } from "../masks/dog/sideLeg.mask";
import { dogSideSnoutMask } from "../masks/dog/sideSnout.mask";
import { dogFrontSnoutShortMask } from "../masks/dog/frontSnoutShort.mask";
import { dogSideSnoutShortMask } from "../masks/dog/sideSnoutShort.mask";
import { dogFrontSnoutLongMask } from "../masks/dog/frontSnoutLong.mask";
import { dogSideSnoutLongMask } from "../masks/dog/sideSnoutLong.mask";
import { dogSideTailMask } from "../masks/dog/sideTail.mask";
import { animalBlushMask } from "../masks/animal/blush.mask";
import { dogTongueMask } from "../masks/dog/tongue.mask";
import { animalBubbleLargeMask } from "../masks/animal/bubbleLarge.mask";
import { animalBubbleSmallMask } from "../masks/animal/bubbleSmall.mask";
import { animalClosedEyeMask } from "../masks/animal/closedEye.mask";
import { EYE, NOSE, dot, eye, flat, own, shaded, standOn, swish, type LegSpot } from "./helpers";
import { curly, flecks, fluffy, fringed } from "./dogFur";
import { markOn, type MarkedPart } from "./dogMarkings";
import { atDogStage } from "./ruminant/stages";
import { mirrorMask } from "../../core/maskUtils";
import { dogStages, type AnimalGroup, type AnimalPart, type AnimalView, type AnimalTraits, type Species } from "./types";
import type { LegPose } from "../../avatar/legPoses";
import type { Ramp } from "../../core/sprite";

// The heights things stand at, in the dog's own pixels (0 is the top of the picture). The body and the legs stand at one height in every view, so the
// feet meet one line, and the legs start where the body ends.
const LEGS_Y = 10;
const BODY_Y = 4;
/** The side view shows the face at an angle, like the cow and the sheep, so the head, the eyes, the snout and the nose stand at one height in every view. */
const HEAD_Y = 1;
const EYES_Y = 3;
const SNOUT_Y = 5;
const NOSE_Y = SNOUT_Y;
/** A puppy's nose is a pixel lower from the front, on the bottom row of its two-row snout; from the side it stays on the top row. */
const PUPPY_NOSE_DROP = 1;
/** Floppy ears hang from the head, and pointed ones stand above it. */
const FLOPPY_EAR_Y = 2;
const POINTED_EAR_Y = 0;
/** Across, the front and back views share the head, body, legs and ears, so each stands at one x in both. */
const FRONT_HEAD_X = 5;
const FRONT_BODY_X = 5;
const SIDE_BODY_X = 2;
/** Under the body's narrower bottom row (its columns 7 to 10), so each leg touches it. */
const FRONT_LEG_XS = [{ x: 5 }, { x: 11 }];
/** Where each kind of ear stands from the front and from behind: the hanging ones (floppy, rose) at the edges of the head, and the standing ones (pointed, folded) on top of it. */
const FRONT_EAR_XS = { floppy: [4, 13], rose: [4, 13], pointed: [5, 12], folded: [5, 12] } as const;
/** The ears of each kind, from the front and from the side: the left one as drawn and the right one its mirror, and whether it stands (and so perks and closes) or hangs (and so opens and closes). */
const EAR_MASKS = {
    front: { floppy: dogFrontEarFloppyMask, pointed: dogFrontEarPointedMask, folded: dogFrontEarFoldedMask, rose: dogFrontEarRoseMask },
    side: { floppy: dogSideEarFloppyMask, pointed: dogSideEarPointedMask, folded: dogSideEarFoldedMask, rose: dogSideEarRoseMask }
} as const;
const EAR_Y = { floppy: FLOPPY_EAR_Y, rose: FLOPPY_EAR_Y, pointed: POINTED_EAR_Y, folded: POINTED_EAR_Y } as const;
const BACK_TAIL_X = 8;
/** Only the front shows the face: the snout, the nose (two dots) and the eyes. */
const FRONT_SNOUT_X = 6;
const FRONT_NOSE_X = 8;
const FRONT_EYE_XS = [7, 10];
/** The cheeks, as in the side view: at the snout's top row, one each side, as far from the face's middle as the eyes. */
const FRONT_BLUSH_XS = [5, 11];
const FRONT_BLUSH_Y = SNOUT_Y;
/** The side view: the head is turned, so both ears, both eyes and both nose dots show, and the snout is set forward of the face's middle. */
const SIDE_HEAD_X = 11;
/** The ear nearer the body is drawn over the head; the far one is drawn behind it, so a floppy one stands a pixel out for the head's outline to fall on it. */
const SIDE_NEAR_EAR_X = SIDE_HEAD_X;
const SIDE_FAR_EAR_X = { floppy: SIDE_HEAD_X + 9, rose: SIDE_HEAD_X + 9, pointed: SIDE_HEAD_X + 7, folded: SIDE_HEAD_X + 7 } as const;
const SIDE_SNOUT_X = 13;
const SIDE_NOSE_X = SIDE_SNOUT_X + 3;
/** The eyes are two pixels high here, like the cow's and the sheep's, so they stand a row higher to clear the snout's outline. */
const SIDE_EYE_XS = [14, 17];
/** The cheeks, as on the cow and the sheep: the near one beside the snout, and a pixel of the far one showing past it. */
const SIDE_BLUSH_X = SIDE_SNOUT_X;
const SIDE_BLUSH_FAR_X = SIDE_SNOUT_X + 6;
/** The tail is one height in the side and back views. */
const TAIL_Y = 4;
const SIDE_TAIL_X = 1;
/** Each kind of tail, from the side and from behind, and where it stands from the straight tail's place: a curl is a row higher, a bob lower and a plume wider. */
const SIDE_TAILS = {
    straight: { mask: dogSideTailMask, dx: 0, dy: 0 },
    curled: { mask: dogSideTailCurledMask, dx: 0, dy: -2 },
    bobbed: { mask: dogSideTailBobbedMask, dx: 0, dy: 0 },
    plumed: { mask: dogSideTailPlumedMask, dx: -1, dy: -1 }
} as const;
const BACK_TAILS = {
    straight: { mask: dogBackTailMask, dx: 0, dy: 0 },
    curled: { mask: dogBackTailCurledMask, dx: -1, dy: -1 },
    bobbed: { mask: dogBackTailBobbedMask, dx: 0, dy: 1 },
    plumed: { mask: dogBackTailPlumedMask, dx: -1, dy: 0 }
} as const;
/** How far a wag moves the tail, a pixel to one side: a step does it by itself, a dog standing still does it with its tail pose. */
const WAG = 1;
/** A dog does not wiggle its ears. A pointed pair can be perked up, a row taller, and closed, the tips each leaning a pixel in towards the other; floppy ears open a little at the bottom when it is alert and close against its head when it is relaxed. */
const EAR_PERK = 1;
const EAR_CLOSE = 1;
const EAR_OPEN = 1;
/**
 * A puppy's snout is two rows high, with a flat bottom so the chin is not pointed, and a pixel narrower than its face on each side: a short, broad muzzle. It is drawn as an adult's is and then scaled with the head by the
 * stage, which keeps a width as odd or even as it was, so a head of eight across is six and a snout of six stays six: the snout is made two pixels in from each side here to be one in from each side there.
 */
const PUPPY_SNOUT_INSET = 1;
const puppySnout = (width: number): readonly string[] => [`0${"1".repeat(width - 1)}0`, "1".repeat(width)];
/**
 * The three muzzles, from the front and from the side: the snout (the plain one is the mask the view draws), how far it stands from the plain snout's place, and how far the nose and the tongue move with it: a long muzzle
 * has its nose at the tip, two rows down from the front and two pixels along from the side.
 */
const MUZZLES = {
    medium: { front: { mask: undefined, dx: 0, noseDy: 0, noseDx: 0 }, side: { mask: undefined, dx: 0, noseDy: 0, noseDx: 0 } },
    short: { front: { mask: dogFrontSnoutShortMask, dx: 1, noseDy: 0, noseDx: 0 }, side: { mask: dogSideSnoutShortMask, dx: 1, noseDy: 0, noseDx: 0 } },
    long: { front: { mask: dogFrontSnoutLongMask, dx: 1, noseDy: 2, noseDx: 0 }, side: { mask: dogSideSnoutLongMask, dx: 0, noseDy: 0, noseDx: 2 } }
} as const;
/** How far short legs lower the body and the head: the legs lose this many rows, and everything else moves down by as many pixels, so the feet stay on the ground. */
const SHORT_LEGS = 2;
/** How many rows tall a dog's legs are, from the side and from the front. */
const DOG_LEG_ROWS = 4;
/**
 * How far the feet swing from the side as the dog walks, in pixels: the foot that is lifted goes this far forward, and the one on the ground this far back, so the legs swing forward and backward, not just up and
 * down. A leg swings about its hip, the top of it, which stays under the body, and its foot is what moves (the leg is bent that way, as a tail is). A step of the same distance (the dog\'s `stride` in the play
 * demo) keeps its feet on the ground where they were.
 */
export const DOG_LEG_SWING = 2;
/** The tongue hangs below the snout, from its middle. */
const TONGUE_Y = SNOUT_Y + 3;

/** How far the head moves for each pose, relative to the body, which stays put: raised it comes back and up a little (alert), lowered it goes forward and down. */
const headMoves = { side: { raised: { x: -1, y: -2 }, lowered: { x: 2, y: 3 } }, front: { raised: { x: 0, y: -2 }, lowered: { x: 0, y: 3 } } } as const;
/** A juvenile's goes a little less far than an adult's, and a puppy's, nearer the ground already, less still: a tongue out still stops on the line the feet stand on. */
const juvenileHeadMoves = { side: { raised: { x: -1, y: -2 }, lowered: { x: 2, y: 2 } }, front: { raised: { x: 0, y: -2 }, lowered: { x: 0, y: 2 } } } as const;
/** A puppy's head is nearer the ground already, so it goes less far: its tongue, out, still stops on the line its feet stand on. */
const puppyHeadMoves = { side: { raised: { x: -1, y: -1 }, lowered: { x: 1, y: 1 } }, front: { raised: { x: 0, y: -1 }, lowered: { x: 0, y: 1 } } } as const;

export const dog: Species = {
    coats: ["brown", "black", "white", "golden", "grey", "ginger", "chocolate", "cream", "fawn", "blue"],
    headOffset(view, pose, t) {
        if (pose === "level") return { x: 0, y: 0 };
        const move = (t.dogStage === "puppy" ? puppyHeadMoves : t.dogStage === "juvenile" ? juvenileHeadMoves : headMoves)[view === "side" ? "side" : "front"][pose];
        // On short legs the head already stands lower, so lowering it goes less far (and a tongue out is cut off at the ground).
        return pose === "lowered" && t.dogLegs === "short" ? { x: move.x, y: Math.max(1, move.y - SHORT_LEGS) } : move;
    },
    // The legs end here, and so does the picture.
    ground: LEGS_Y + DOG_LEG_ROWS,
    dogStages,
    // The dog at its stage of growth: drawn as an adult, then scaled (see `atDogStage`).
    groups(view, pose, t) {
        return atDogStage(adultGroups(view, pose, t), view, t.dogStage);
    }
};

/** The groups of an adult dog, which every stage is made from. */
function adultGroups(view: AnimalView, pose: LegPose, t: AnimalTraits): readonly AnimalGroup[] {
    // A custom hex colour replaces the coat, shaded the way a cow's is.
    const coat = t.coatColor ? rampFromHex(t.coatColor as HexColor) : animalCoats[t.coat as AnimalCoat];
    // A step wags the tail by itself, and a dog standing still wags it with its tail pose. The shift is a motion, so a puppy's tail moves a pixel too.
    // A puppy's snout stands inside its head, a pixel in from each side.
    // A cheek is two pixels across, and a puppy's, one.
    const cheek = (x: number, y: number): AnimalPart => flat(t.dogStage === "puppy" ? dot : animalBlushMask, x, y, animalInk.muzzle, "shadow");
    // A puppy's face is its own whatever the muzzle: a short, broad one.
    const puppy = t.dogStage === "puppy";
    const muzzle = MUZZLES[puppy ? "medium" : t.dogMuzzle][view === "side" ? "side" : "front"];
    const noseY = puppy ? NOSE_Y + (view === "side" ? 0 : PUPPY_NOSE_DROP) : NOSE_Y + muzzle.noseDy;
    // Tan points include a spot above each eye.
    const brows = (xs: readonly number[]): AnimalPart[] => (t.dogMarking === "points" ? xs.map((x) => ({ ...flat(dot, x, EYES_Y - 1, t.dogMarkingColor ? rampFromHex(t.dogMarkingColor as HexColor) : animalCoats.tan, "base"), grow: true as const })) : []);
    const snout = (mask: readonly string[], x: number, head: readonly string[], headX: number): AnimalPart =>
        puppy ? shaded(puppySnout(head[0].length - 2 * PUPPY_SNOUT_INSET), headX + PUPPY_SNOUT_INSET, SNOUT_Y, coat) : shaded(muzzle.mask ?? mask, x + muzzle.dx, SNOUT_Y, coat);
    const lean = t.tailPose === "left" ? -WAG : t.tailPose === "right" ? WAG : pose === "contactLeft" ? -WAG : pose === "contactRight" ? WAG : 0;
    const tail = (mask: readonly string[], x: number, y: number): AnimalPart => ({ ...shaded(mask, x + lean, y, coat), ...(lean ? { motion: { x: lean, y: 0 } } : {}) });
    // A part of the dog and the marking over it, if it has one: a shape (and where it stands) painted again, in the colour of the marking, straight after it.
    let salt = 0;
    const marked = (part: AnimalPart, kind: MarkedPart): AnimalPart[] => [part, ...markOn(t, coat, part, kind, view, (salt += 1))];
    // The body and the head in the dog's coat: a curly one has a bumpy outline and a fluffy one is thick, a pixel bigger on every side (so a pixel up and to the left) with flecks of light; a long coat
    // fringes the body. The marking is painted over the shape as it comes out.
    const coated = (mask: readonly string[], x: number, y: number, kind: "body" | "head"): AnimalPart[] => {
        const fur = t.dogFur;
        if (fur === "curly" || fur === "fluffy") {
            const big = fur === "curly" ? curly(mask) : fluffy(mask);
            return [...marked(shaded(big, x - 1, y - 1, coat), kind), ...(fur === "fluffy" ? [{ ...flat(flecks(big), x - 1, y - 1, coat, "highlight"), grow: true as const }] : [])];
        }
        return marked(shaded(fur === "long" && kind === "body" ? fringed(mask) : mask, x, y, coat), kind);
    };
    // The legs grow with a puppy, which they would not as small flat marks.
    // Short legs lose rows, and stand lower by as many, so the feet are where they were; the legs are noted, because everything else is lowered afterwards. A young dog keeps its legs as long as any
    // (they would be a row or two once scaled, and a body lowered over them would hide them), and its body is squashed instead: its top stands lower by as much and its bottom stays where it was.
    const drop = t.dogLegs === "short" ? SHORT_LEGS : 0;
    const young = t.dogStage !== "adult";
    const legRows = young ? 0 : drop;
    const legParts = new Set<AnimalPart>();
    const legs = (mask: readonly string[], spots: readonly LegSpot[]): AnimalPart[] =>
        standOn(mask.slice(legRows), spots, LEGS_Y + legRows, coat, "base", view, pose, { left: [0], right: [1] }).flatMap((part) => marked(swung({ ...part, grow: true as const }), "leg").map((p) => (legParts.add(p), p)));
    // From the side a leg in a step swings about its hip: the foot of a lifted one goes forward and the foot of one on the ground goes back, with the top of it where it was under the body.
    const swung = (part: AnimalPart): AnimalPart => {
        if (view !== "side" || pose === "neutral") return part;
        const lean = (part.motion?.y ?? 0) < 0 ? DOG_LEG_SWING : -DOG_LEG_SWING;
        return { ...part, mask: swish(part.mask, lean, DOG_LEG_SWING), x: part.x - DOG_LEG_SWING, sway: { base: part.mask, lean, reach: DOG_LEG_SWING } };
    };
    const settle = (groups: readonly AnimalGroup[]): readonly AnimalGroup[] =>
        drop === 0
            ? groups
            : groups.map((g) => {
                  // The body is the biggest shaded shape of the group, and the markings and flecks over it are the same size at the same place.
                  const shaded = g.name === "body" ? g.parts.filter((p) => !p.tone && !legParts.has(p)) : [];
                  const body = shaded.reduce<AnimalPart | undefined>((a, c) => (!a || c.mask[0].length * c.mask.length > a.mask[0].length * a.mask.length ? c : a), undefined);
                  return {
                      name: g.name,
                      parts: g.parts.map((p) => {
                          if (legParts.has(p)) return p;
                          const over = young && body && p.x === body.x && p.y === body.y && p.mask.length === body.mask.length;
                          return over ? { ...p, mask: p.mask.slice(drop), y: p.y + drop } : { ...p, y: p.y + drop };
                      })
                  };
              });
    // An ear that stands (a pointed or a folded one) perked up (`up`) is a row taller, standing from the same base, and closed (`down`) its tip leans in a pixel. An ear that hangs (a floppy or a rose one) stays hung from
    // the top of it, and its lower rows open outward a pixel (`up`) or close in against the head (`down`). `outward` is which way is out for this ear, -1 for the left one; a right ear is the left one's mirror.
    const stands = t.ears === "pointed" || t.ears === "folded";
    const ear = (side: "front" | "side", x: number, outward: -1 | 1): AnimalPart => {
        const base = EAR_MASKS[side][t.ears];
        // Long hair makes a hanging ear a row longer.
        const drawn = !stands && t.dogFur === "long" ? [...base, base[base.length - 1]] : base;
        const wide = drawn[0].length > 1;
        const mask = outward === 1 && wide ? mirrorMask(drawn) : drawn;
        // The base of a two-pixel ear is its inner column, which stands where a one-pixel ear does.
        const at = wide && outward === -1 ? x - 1 : x;
        const y = EAR_Y[t.ears];
        // One ear at a time: `upLeft` and `upRight` perk the ear on that side, the dog's left being the viewer's left except from behind.
        const left = outward === (view === "back" ? 1 : -1);
        const pose = t.earPose === "upLeft" ? (left ? "up" : "level") : t.earPose === "upRight" ? (left ? "level" : "up") : t.earPose;
        if (pose === "level") return shaded(mask, at, y, coat);
        if (stands && pose === "up") return shaded([mask[0], ...mask], at, y - EAR_PERK, coat);
        const reach = stands ? EAR_CLOSE : EAR_OPEN;
        const lean = (pose === "up" ? outward : -outward) * reach;
        const from = stands ? "bottom" : "top";
        return { ...shaded(swish(mask, lean, reach, from), at - reach, y, coat), sway: { base: mask, lean, reach, ...(from === "bottom" ? { from } : {}) } };
    };
    // Closed eyes are a line a pixel lower than the open ones, reaching outward; a tongue hangs under the snout; and a snot bubble is a ring round one of the two nostrils.
    const eyeAt = (x: number, closedX: number): AnimalPart => (t.eyePose === "closed" ? flat(animalClosedEyeMask, closedX, EYES_Y + 1, EYE, "base") : flat(eye, x, EYES_Y, EYE, "base"));
    const tongue = (mask: readonly string[], x: number): AnimalPart[] => {
        if (t.tonguePose === "in") return [];
        // It comes out a row at a time: the top third, two thirds, then all of it.
        const rows = t.tonguePose === "peek" ? Math.ceil(mask.length / 3) : t.tonguePose === "half" ? Math.ceil((2 * mask.length) / 3) : mask.length;
        return [flat(mask.slice(0, rows), x, TONGUE_Y + (puppy ? 0 : muzzle.noseDy), own(animalInk.tongue), "base")];
    };
    const bubble = (nostrils: readonly [number, number]): AnimalPart[] => {
        if (t.snot === "none") return [];
        const nx = nostrils[t.snotNostril === "left" ? 0 : 1];
        return t.snot === "small" ? [flat(animalBubbleSmallMask, nx - 1, noseY - 1, own(animalInk.bubble), "base")] : [flat(animalBubbleLargeMask, nx - 2, noseY - 2, own(animalInk.bubble), "base")];
    };
    if (view === "side") {
        const nostrils = [SIDE_NOSE_X + muzzle.noseDx, SIDE_NOSE_X + muzzle.noseDx + 1] as const;
        return settle([
            {
                name: "body",
                parts: [
                    ...legs(dogSideLegMask, [{ x: 3 }, { x: 12 }]),
                    tail(SIDE_TAILS[t.dogTail].mask, SIDE_TAIL_X + SIDE_TAILS[t.dogTail].dx, TAIL_Y + SIDE_TAILS[t.dogTail].dy),
                    ...coated(dogSideBodyMask, SIDE_BODY_X, BODY_Y, "body")
                ]
            },
            {
                name: "head",
                parts: [
                    ear("side", SIDE_FAR_EAR_X[t.ears], 1),
                    ...coated(dogSideHeadMask, SIDE_HEAD_X, HEAD_Y, "head"),
                    ear("side", SIDE_NEAR_EAR_X, -1),
                    ...marked(snout(dogSideSnoutMask, SIDE_SNOUT_X, dogSideHeadMask, SIDE_HEAD_X), "snout"),
                    cheek(SIDE_BLUSH_X, NOSE_Y),
                    flat(dot, SIDE_BLUSH_FAR_X, NOSE_Y, animalInk.muzzle, "shadow"),
                    ...tongue(dogTongueMask, SIDE_NOSE_X + muzzle.noseDx),
                    flat(dot, nostrils[0], noseY, NOSE, "base"),
                    flat(dot, nostrils[1], noseY, NOSE, "base"),
                    ...bubble(nostrils),
                    ...brows(SIDE_EYE_XS),
                    eyeAt(SIDE_EYE_XS[0], SIDE_EYE_XS[0] - 1),
                    eyeAt(SIDE_EYE_XS[1], SIDE_EYE_XS[1])
                ]
            }
        ]);
    }
    const ears = (): AnimalPart[] => FRONT_EAR_XS[t.ears].map((x, i) => ear("front", x, i ? 1 : -1));
    const standing: AnimalGroup = {
        name: "body",
        parts: [
            ...legs(dogFrontLegMask, FRONT_LEG_XS),
            ...coated(dogFrontBodyMask, FRONT_BODY_X, BODY_Y, "body"),
            ...(view === "back" ? [tail(BACK_TAILS[t.dogTail].mask, BACK_TAIL_X + BACK_TAILS[t.dogTail].dx, TAIL_Y + BACK_TAILS[t.dogTail].dy)] : [])
        ]
    };
    // From behind the head is behind the body and the tail, which are drawn over its chin.
    if (view === "back") return settle([{ name: "head", parts: [...ears(), ...coated(dogFrontHeadMask, FRONT_HEAD_X, HEAD_Y, "head")] }, standing]);
    const nostrils = [FRONT_NOSE_X, FRONT_NOSE_X + 1] as const;
    return settle([
        standing,
        {
            name: "head",
            parts: [
                ...ears(),
                ...coated(dogFrontHeadMask, FRONT_HEAD_X, HEAD_Y, "head"),
                ...marked(snout(dogFrontSnoutMask, FRONT_SNOUT_X, dogFrontHeadMask, FRONT_HEAD_X), "snout"),
                ...FRONT_BLUSH_XS.map((x) => cheek(x, FRONT_BLUSH_Y)),
                ...tongue(dogTongueMask, FRONT_NOSE_X),
                flat(dot, nostrils[0], noseY, NOSE, "base"),
                flat(dot, nostrils[1], noseY, NOSE, "base"),
                ...bubble(nostrils),
                ...brows(FRONT_EYE_XS),
                eyeAt(FRONT_EYE_XS[0], FRONT_EYE_XS[0] - 1),
                eyeAt(FRONT_EYE_XS[1], FRONT_EYE_XS[1])
            ]
        }
    ]);
}
