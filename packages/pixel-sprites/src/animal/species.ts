import type { LegPose } from "../avatar/legPoses";
import { liftFoot } from "../avatar/legPoses";
import type { PixelMask } from "../core/maskUtils";
import type { Ramp } from "../core/sprite";
import { animalCoats, animalInk, type AnimalCoat } from "./palette";
import { chickenBackTailMask } from "./masks/chicken/backTail.mask";
import { chickenFrontBeakMask } from "./masks/chicken/frontBeak.mask";
import { chickenFrontBodyMask } from "./masks/chicken/frontBody.mask";
import { chickenFrontCombMask } from "./masks/chicken/frontComb.mask";
import { chickenFrontHeadMask } from "./masks/chicken/frontHead.mask";
import { chickenFrontLegsMask } from "./masks/chicken/frontLegs.mask";
import { chickenFrontWattleMask } from "./masks/chicken/frontWattle.mask";
import { chickenFrontWingMask } from "./masks/chicken/frontWing.mask";
import { chickenSideBeakMask } from "./masks/chicken/sideBeak.mask";
import { chickenSideBodyMask } from "./masks/chicken/sideBody.mask";
import { chickenSideCombMask } from "./masks/chicken/sideComb.mask";
import { chickenSideHeadMask } from "./masks/chicken/sideHead.mask";
import { chickenSideLegsMask } from "./masks/chicken/sideLegs.mask";
import { chickenSideTailMask } from "./masks/chicken/sideTail.mask";
import { chickenSideWattleMask } from "./masks/chicken/sideWattle.mask";
import { chickenSideWingMask } from "./masks/chicken/sideWing.mask";
import { dogBackTailMask } from "./masks/dog/backTail.mask";
import { dogFrontBodyMask } from "./masks/dog/frontBody.mask";
import { dogFrontEarFloppyMask } from "./masks/dog/frontEarFloppy.mask";
import { dogFrontEarPointedMask } from "./masks/dog/frontEarPointed.mask";
import { dogFrontHeadMask } from "./masks/dog/frontHead.mask";
import { dogFrontLegsMask } from "./masks/dog/frontLegs.mask";
import { dogFrontNoseMask } from "./masks/dog/frontNose.mask";
import { dogFrontSnoutMask } from "./masks/dog/frontSnout.mask";
import { dogSideBodyMask } from "./masks/dog/sideBody.mask";
import { dogSideEarFloppyMask } from "./masks/dog/sideEarFloppy.mask";
import { dogSideEarPointedMask } from "./masks/dog/sideEarPointed.mask";
import { dogSideHeadMask } from "./masks/dog/sideHead.mask";
import { dogSideLegsMask } from "./masks/dog/sideLegs.mask";
import { dogSideNoseMask } from "./masks/dog/sideNose.mask";
import { dogSideSnoutMask } from "./masks/dog/sideSnout.mask";
import { dogSideTailMask } from "./masks/dog/sideTail.mask";
import { cowBackTailMask } from "./masks/cow/backTail.mask";
import { cowFrontBodyMask } from "./masks/cow/frontBody.mask";
import { cowFrontEarMask } from "./masks/cow/frontEar.mask";
import { cowFrontHeadMask } from "./masks/cow/frontHead.mask";
import { cowFrontHornMask } from "./masks/cow/frontHorn.mask";
import { cowFrontLegsMask } from "./masks/cow/frontLegs.mask";
import { cowFrontMuzzleMask } from "./masks/cow/frontMuzzle.mask";
import { cowFrontPatchAMask } from "./masks/cow/frontPatchA.mask";
import { cowFrontPatchBMask } from "./masks/cow/frontPatchB.mask";
import { cowSideBodyMask } from "./masks/cow/sideBody.mask";
import { cowSideEarMask } from "./masks/cow/sideEar.mask";
import { cowSideHeadMask } from "./masks/cow/sideHead.mask";
import { cowSideHornMask } from "./masks/cow/sideHorn.mask";
import { cowSideLegsMask } from "./masks/cow/sideLegs.mask";
import { cowSideMuzzleMask } from "./masks/cow/sideMuzzle.mask";
import { cowSidePatchAMask } from "./masks/cow/sidePatchA.mask";
import { cowSidePatchBMask } from "./masks/cow/sidePatchB.mask";
import { cowSideTailMask } from "./masks/cow/sideTail.mask";

/** The animals the kit draws. Each is a fixed table of art, so a config can only choose one of these. */
export const animalSpecies = ["chicken", "cow", "dog"] as const;
export type AnimalSpecies = (typeof animalSpecies)[number];

export const animalViews = ["front", "side", "back"] as const;
export type AnimalView = (typeof animalViews)[number];

export const chickenCombs = ["single", "none"] as const;
export type ChickenComb = (typeof chickenCombs)[number];
export const dogEars = ["floppy", "pointed"] as const;
export type DogEars = (typeof dogEars)[number];
export const cowHorns = ["horns", "none"] as const;
export type CowHorns = (typeof cowHorns)[number];

/** The choices that are not the same for every species. A choice a species does not have is ignored for it. */
export interface AnimalTraits {
    coat: string;
    comb: ChickenComb;
    ears: DogEars;
    horns: CowHorns;
}

/** One piece of an animal: a mask in a ramp (shaded), or one tone of the ramp painted flat. */
export interface AnimalPart {
    readonly mask: PixelMask;
    readonly x: number;
    readonly y: number;
    readonly ramp: Ramp;
    readonly tone?: keyof Ramp;
}

export interface Species {
    /** Every view is drawn on a canvas this size, so an animal stands in the same place as it turns and walks. */
    readonly width: number;
    readonly height: number;
    /** The coats it can have, the first being the default. */
    readonly coats: readonly AnimalCoat[];
    parts(view: AnimalView, pose: LegPose, traits: AnimalTraits): readonly AnimalPart[];
}

const dot: PixelMask = ["1"];
const flat = (mask: PixelMask, x: number, y: number, ramp: Ramp, tone: keyof Ramp): AnimalPart => ({ mask, x, y, ramp, tone });
const shaded = (mask: PixelMask, x: number, y: number, ramp: Ramp): AnimalPart => ({ mask, x, y, ramp });
const own = (colour: string): Ramp => ({ outline: colour, base: colour, shadow: colour, highlight: colour });
const BEAK = own(animalInk.beak);
const LEGS = own(animalInk.legs);
const EYE = own(animalInk.eye);
const NOSE = own(animalInk.nose);
const HORN = own(animalInk.horn);

/**
 * The legs in a pose, from the standing mask. A step lifts one half's feet a row, so the two halves take turns. From the side the
 * halves are the back legs and the front legs (an animal faces right); seen from the back, the viewer's left is the animal's left.
 */
function stepped(legs: PixelMask, pose: LegPose, view: AnimalView): PixelMask {
    if (pose === "neutral") return legs;
    const half = (pose === "contactLeft") === (view !== "back") ? "left" : "right";
    return liftFoot(legs, half, 1);
}

const chicken: Species = {
    width: 16,
    height: 16,
    coats: ["white", "brown", "black", "golden", "grey"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        const comb = t.comb === "single";
        if (view === "side") {
            return [
                flat(stepped(chickenSideLegsMask, pose, view), 4, 13, LEGS, "base"),
                shaded(chickenSideTailMask, 0, 3, coat),
                shaded(chickenSideBodyMask, 2, 6, coat),
                flat(chickenSideWingMask, 4, 8, coat, "shadow"),
                shaded(chickenSideHeadMask, 9, 2, coat),
                ...(comb ? [shaded(chickenSideCombMask, 10, 0, animalInk.comb)] : []),
                flat(chickenSideBeakMask, 14, 4, BEAK, "base"),
                flat(chickenSideWattleMask, 13, 6, animalInk.comb, "base"),
                flat(dot, 12, 3, EYE, "base")
            ];
        }
        const common = [
            flat(stepped(chickenFrontLegsMask, pose, view), 5, 14, LEGS, "base"),
            shaded(chickenFrontBodyMask, 4, 7, coat)
        ];
        const crown = [shaded(chickenFrontHeadMask, 5, 2, coat), ...(comb ? [shaded(chickenFrontCombMask, 7, 0, animalInk.comb)] : [])];
        if (view === "back") return [...common, shaded(chickenBackTailMask, 6, 6, coat), ...crown];
        return [
            ...common,
            flat(chickenFrontWingMask, 4, 9, coat, "shadow"),
            flat(chickenFrontWingMask, 11, 9, coat, "shadow"),
            ...crown,
            flat(chickenFrontBeakMask, 7, 5, BEAK, "base"),
            flat(chickenFrontWattleMask, 7, 6, animalInk.comb, "base"),
            flat(dot, 6, 4, EYE, "base"),
            flat(dot, 9, 4, EYE, "base")
        ];
    }
};

const dog: Species = {
    width: 16,
    height: 16,
    coats: ["brown", "black", "white", "golden", "grey", "ginger"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        const floppy = t.ears === "floppy";
        if (view === "side") {
            return [
                flat(stepped(dogSideLegsMask, pose, view), 2, 12, coat, "base"),
                shaded(dogSideTailMask, 0, 5, coat),
                shaded(dogSideBodyMask, 2, 7, coat),
                shaded(dogSideHeadMask, 9, 4, coat),
                shaded(floppy ? dogSideEarFloppyMask : dogSideEarPointedMask, 10, floppy ? 4 : 2, coat),
                shaded(dogSideSnoutMask, 13, 6, coat),
                flat(dogSideNoseMask, 15, 6, NOSE, "base"),
                flat(dot, 12, 5, EYE, "base")
            ];
        }
        const ears = (): AnimalPart[] =>
            floppy
                ? [shaded(dogFrontEarFloppyMask, 2, 3, coat), shaded(dogFrontEarFloppyMask, 12, 3, coat)]
                : [shaded(dogFrontEarPointedMask, 4, 0, coat), shaded(dogFrontEarPointedMask, 10, 0, coat)];
        const common = [flat(stepped(dogFrontLegsMask, pose, view), 4, 14, coat, "base"), shaded(dogFrontBodyMask, 4, 9, coat)];
        if (view === "back") return [...common, shaded(dogBackTailMask, 7, 8, coat), ...ears(), shaded(dogFrontHeadMask, 4, 2, coat)];
        return [
            ...common,
            shaded(dogFrontHeadMask, 4, 2, coat),
            ...ears(),
            shaded(dogFrontSnoutMask, 6, 6, coat),
            flat(dogFrontNoseMask, 7, 6, NOSE, "base"),
            flat(dot, 5, 4, EYE, "base"),
            flat(dot, 10, 4, EYE, "base")
        ];
    }
};

const cow: Species = {
    width: 24,
    height: 20,
    coats: ["spotted", "white", "brown", "black", "ginger", "cream"],
    parts(view, pose, t) {
        const coat = animalCoats[t.coat as AnimalCoat];
        // A spotted cow is white with black patches.
        const patch = t.coat === "spotted" ? animalInk.patch : undefined;
        const horns = t.horns === "horns";
        if (view === "side") {
            return [
                flat(stepped(cowSideLegsMask, pose, view), 3, 15, coat, "base"),
                flat(cowSideTailMask, 1, 8, coat, "shadow"),
                shaded(cowSideBodyMask, 3, 7, coat),
                ...(patch ? [flat(cowSidePatchAMask, 6, 8, patch, "base"), flat(cowSidePatchBMask, 13, 10, patch, "base")] : []),
                ...(horns ? [flat(cowSideHornMask, 18, 4, HORN, "base")] : []),
                shaded(cowSideEarMask, 15, 6, coat),
                shaded(cowSideHeadMask, 16, 6, coat),
                shaded(cowSideMuzzleMask, 21, 10, animalInk.muzzle),
                flat(dot, 19, 8, EYE, "base")
            ];
        }
        const common = [
            flat(stepped(cowFrontLegsMask, pose, view), 6, 17, coat, "base"),
            shaded(cowFrontBodyMask, 6, 9, coat),
            ...(patch ? [flat(cowFrontPatchAMask, 7, 10, patch, "base"), flat(cowFrontPatchBMask, 13, 12, patch, "base")] : [])
        ];
        const head = [
            ...(horns ? [flat(cowFrontHornMask, 8, 1, HORN, "base"), flat(cowFrontHornMask, 15, 1, HORN, "base")] : []),
            shaded(cowFrontEarMask, 6, 4, coat),
            shaded(cowFrontEarMask, 16, 4, coat),
            shaded(cowFrontHeadMask, 8, 3, coat)
        ];
        if (view === "back") return [...common, flat(cowBackTailMask, 11, 10, coat, "shadow"), ...head];
        return [
            ...common,
            ...head,
            shaded(cowFrontMuzzleMask, 9, 8, animalInk.muzzle),
            flat(dot, 10, 6, EYE, "base"),
            flat(dot, 13, 6, EYE, "base")
        ];
    }
};

export const speciesTable: Record<AnimalSpecies, Species> = { chicken, cow, dog };
