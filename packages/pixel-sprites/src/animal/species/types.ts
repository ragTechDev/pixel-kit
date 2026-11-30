import type { LegPose } from "../../avatar/legPoses";
import type { PixelMask } from "../../core/maskUtils";
import type { Ramp } from "../../core/sprite";
import type { AnimalCoat, AnimalGrass } from "../palette";

export const animalViews = ["front", "side", "back"] as const;
export type AnimalView = (typeof animalViews)[number];

/**
 * How tall a chicken's comb is: `short` (two rows), `medium` (three, as she was drawn) or `tall` (four). A chicken always has a comb, and always a wattle: they vary, they are not left out.
 */
export const chickenCombs = ["short", "medium", "tall"] as const;
export type ChickenComb = (typeof chickenCombs)[number];
/**
 * A chicken's tail: `normal`, a short one, or a `sickle`, the long arching feathers of a rooster. Its colour is her coat's unless she has a `tailPlumage`, one of the colours
 * feathers are (`black`, `green`, `bronze`, `white`), or a custom `tailColor`.
 */
export const chickenTails = ["normal", "sickle"] as const;
export type ChickenTail = (typeof chickenTails)[number];
/** What colour a chicken's tail is: `coat`, the colour of the rest of her, or one of the fixed colours of feathers (`chickenPlumage`). */
export const chickenTailPlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenTailPlumage = (typeof chickenTailPlumages)[number];
/** The red of a chicken's comb and wattle: `bright` (as she was drawn) or `pale`. A custom `combColor` is used in place of either. */
export const chickenCombShades = ["bright", "pale"] as const;
export type ChickenCombShade = (typeof chickenCombShades)[number];
/** How long a chicken's wattle is, hanging under her beak: `short` (one row), `medium` (two, as she was drawn) or `long` (three). */
export const chickenWattles = ["short", "medium", "long"] as const;
export type ChickenWattle = (typeof chickenWattles)[number];
export const dogEars = ["floppy", "pointed"] as const;
export type DogEars = (typeof dogEars)[number];
export const cowHorns = ["horns", "none"] as const;
export type CowHorns = (typeof cowHorns)[number];
/** How spotted a cow is: plain, a spot or two, or many spots with speckles. Where they fall comes from the cow's `spotSeed`. */
export const cowSpots = ["none", "some", "many"] as const;
export type CowSpots = (typeof cowSpots)[number];

/** Where an animal holds its head, for the species that have one to move: level, raised (looking up, alert) or lowered (grazing). */
export const animalHeadPoses = ["level", "raised", "lowered"] as const;
export type AnimalHeadPose = (typeof animalHeadPoses)[number];

/**
 * Where a cow holds its tail: straight down, or swung to one side. A walking cow's tail follows its steps by itself (see the leg pose), so this
 * is for a cow standing still: play `tailCycle` slowly and it swishes while it idles.
 */
export const animalTailPoses = ["level", "left", "right"] as const;
export type AnimalTailPose = (typeof animalTailPoses)[number];
/** The poses of an idle swish in order: out to one side, back, out to the other, back. Play them in a loop, slowly. */
export const tailCycle = ["left", "level", "right", "level"] as const satisfies readonly AnimalTailPose[];

/**
 * Where a chicken holds its wings: `folded` at its sides (as it is drawn by default), or one wing turned about the shoulder: `hang`ing loose from its body, then lowered `down`,
 * spread `out` level with its back, or raised `up`. Play `spreadCycle` once from `folded` and the wings open; play `flapCycle`, a tenth of a second or so a pose, and it flaps;
 * play `foldCycle` and they close again. Run one into the next and it is a chicken that opens its wings, flaps and folds them.
 */
export const animalWingPoses = ["folded", "hang", "down", "out", "up"] as const;
export type AnimalWingPose = (typeof animalWingPoses)[number];
/** The poses of a flap in order: up, out, down, out, the way a wing sweeps. Play them in a loop, quickly. It begins where `spreadCycle` ends, with the wings out. */
export const flapCycle = ["up", "out", "down", "out"] as const satisfies readonly AnimalWingPose[];
/** The wings opening from rest, in order: loose from the body, lowered, out. Play them once from `folded`, then `flapCycle`. */
export const spreadCycle = ["hang", "down", "out"] as const satisfies readonly AnimalWingPose[];
/** The wings closing again after a flap, in order: lowered, loose from the body, then `folded`. */
export const foldCycle = ["down", "hang", "folded"] as const satisfies readonly AnimalWingPose[];

/**
 * What a chicken's feet are doing: `none` (standing, or walking by her `legPose`), or scratching the ground with one foot, which she lifts (`lift`) and rakes back along the ground
 * (`rake`) while she stands on the other. Play `scratchCycle`, a fifth of a second or so a pose, and she scratches.
 */
export const animalScratchPoses = ["none", "lift", "rake"] as const;
export type AnimalScratchPose = (typeof animalScratchPoses)[number];
/** The poses of a scratch in order: the foot lifted, then raked back. Play them in a loop. */
export const scratchCycle = ["lift", "rake"] as const satisfies readonly AnimalScratchPose[];

/**
 * Where a cow holds its ears: level, or flicked up or down a pixel. Play `earCycle` a few times, quickly, and the ears wiggle.
 */
export const animalEarPoses = ["level", "up", "down"] as const;
export type AnimalEarPose = (typeof animalEarPoses)[number];
/** The poses of an ear wiggle in order: up, down, up, down. Play them in a loop at a tenth of a second or so a pose, then let the ears rest. */
export const earCycle = ["up", "down"] as const satisfies readonly AnimalEarPose[];

/**
 * What a cow is doing with the grass in her mouth, in a cycle: she `reach`es down and bites a long tuft, then chews it (`chew`, `chew2`) with her
 * muzzle moving from side to side and the tuft getting shorter. Eating lowers her head by itself. Play `eatCycle` slowly, a few tenths of a second a pose.
 */
export const animalEatPoses = ["none", "reach", "chew", "chew2"] as const;
export type AnimalEatPose = (typeof animalEatPoses)[number];
export const eatCycle = ["reach", "chew", "chew2", "chew", "chew2"] as const satisfies readonly AnimalEatPose[];

/** A cow's eyes: open, or closed in a line, for a blink or a sleep. */
export const animalEyePoses = ["open", "closed"] as const;
export type AnimalEyePose = (typeof animalEyePoses)[number];
/**
 * A cow's tongue: `in`, or coming out under the muzzle in stages, `peek` (the top of it), `half` and `out` (all of it), for drinking or a lick. It grows
 * from the muzzle a row at a time, so playing them in order is the tongue slowly appearing.
 */
export const animalTonguePoses = ["in", "peek", "half", "out"] as const;
export type AnimalTonguePose = (typeof animalTonguePoses)[number];
/** A snot bubble at a nostril: none, a small one, or a large one about to pop. A new frame with none is the pop. */
export const animalSnots = ["none", "small", "large"] as const;
export type AnimalSnot = (typeof animalSnots)[number];
/** Which nostril a snot bubble is at: the left or the right one of the two the cow shows. */
export const animalNostrils = ["left", "right"] as const;
export type AnimalNostril = (typeof animalNostrils)[number];

/**
 * How grown a cow is: a `calf` (small, with a big head and no horns), a `young` cow (a heifer, a size on the way to an `adult`), an `adult` (as she is drawn by
 * default) and a `mother` (the biggest and roundest, heavy with a calf, with an udder). A stage makes the same cow bigger or smaller; her coat and spots are the
 * same in every stage.
 */
export const animalStages = ["calf", "young", "adult", "mother"] as const;
export type AnimalStage = (typeof animalStages)[number];

/**
 * How grown a sheep is: a \`lamb\` (small, with a big head), a \`growing\` lamb (a size on the way to an adult), an \`adult\` (as she is drawn by default) and a \`pregnant\` sheep (an
 * adult's size with the line of a bulging belly). A stage makes the same sheep bigger or smaller; her wool, colours and poses are the same in every stage.
 */
export const sheepStages = ["lamb", "growing", "adult", "pregnant"] as const;
export type SheepStage = (typeof sheepStages)[number];

/**
 * The head poses of a chicken pecking, in order: her head `raised` as she looks at the ground, `lowered` to it, and back `level`. Play them in a loop, a fifth of a second or so a
 * pose, and she pecks. Her head is moved on its own (see `animalHeadPoses`), and her body stays where it is.
 */
export const peckCycle = ["raised", "lowered", "level"] as const satisfies readonly AnimalHeadPose[];

/**
 * How much wool a sheep has: `full` (as she is drawn by default, round and fluffy), `growing` (her wool grown back short after shearing: a smaller, smoother body and a
 * smaller puff on her head), `patchy` (only just growing back: patches of wool on her skin and a tuft on her head) or `sheared` (the fleece off: a slim body in the colour
 * of her skin, with her legs showing and no puff on her head).
 */
export const animalFleeces = ["full", "growing", "patchy", "sheared"] as const;
export type AnimalFleece = (typeof animalFleeces)[number];

/** The choices that are not the same for every species. A choice a species does not have is ignored for it. */
export interface AnimalTraits {
    coat: string;
    comb: ChickenComb;
    wattle: ChickenWattle;
    combShade: ChickenCombShade;
    /** A validated hex colour for her comb and wattle, or "" for the red she has from her `combShade`. */
    combColor: string;
    tail: ChickenTail;
    tailPlumage: ChickenTailPlumage;
    /** A validated hex colour for her tail, or "" for the colour it has from her coat or her plumage. */
    tailColor: string;
    ears: DogEars;
    horns: CowHorns;
    spots: CowSpots;
    tailPose: AnimalTailPose;
    stage: AnimalStage;
    fleece: AnimalFleece;
    wingPose: AnimalWingPose;
    scratchPose: AnimalScratchPose;
    sheepStage: SheepStage;
    /** A validated hex colour for the cow's coat, or "" for the coat's own fixed colour. */
    coatColor: string;
    /** The same for a sheep's wool, and for her body (her face, ears, legs and bare skin). */
    woolColor: string;
    bodyColor: string;
    earPose: AnimalEarPose;
    eatPose: AnimalEatPose;
    eyePose: AnimalEyePose;
    tonguePose: AnimalTonguePose;
    snot: AnimalSnot;
    snotNostril: AnimalNostril;
    grass: AnimalGrass;
    /** A whole number from 0 up to `SPOT_SEEDS`: which pattern of spots. */
    spotSeed: number;
}

/** One piece of an animal: a mask in a ramp (shaded), or one tone of the ramp painted flat. */
export interface AnimalPart {
    readonly mask: PixelMask;
    readonly x: number;
    readonly y: number;
    readonly ramp: Ramp;
    readonly tone?: keyof Ramp;
    /** For a leg in a step: how far the pose has moved it from where it stands (`x` its swing, `y` its lift, which is negative), already in `x` and `y`. A growth stage scales where the leg stands and its motion separately, so a small animal's legs still move. */
    readonly motion?: { readonly x: number; readonly y: number };
    /** For a tail that is swung to one side: the straight mask, how far it is swung and the room left for the swing. The part's own mask is already bent, and a growth stage scales the straight mask and bends it again, so a small animal's tail swings as far each way. */
    readonly sway?: { readonly base: PixelMask; readonly lean: number; readonly reach: number };
    /** For a shape that has to stay in the middle of what it is on, such as the puff of wool on a head: a growth stage moves it by its middle, not its corner, so rounding does not leave it to one side of the head it is scaled with. */
    readonly centred?: true;
    /** For a leg that is another leg's mirror image: it is scaled as the leg it is the mirror of and then flipped, so the two stay the same at every size. */
    readonly mirrored?: true;
}

/**
 * The pieces of an animal that move together. A species draws its groups back to front, and each group can be moved on its own: the
 * `head` (the head with its ears, horns, muzzle and face) is moved by a head pose, so a head can be raised or lowered on a body that
 * stays where it is. Everything else (body, legs, tail, markings) is the `body`.
 */
export interface AnimalGroup {
    readonly name: "body" | "head";
    readonly parts: readonly AnimalPart[];
}

export interface Species {
    /** The coats it can have, the first being the default. */
    readonly coats: readonly AnimalCoat[];
    /** How far a head pose moves the head group in a view. Only a species with a head to move has it. */
    headOffset?(view: AnimalView, pose: AnimalHeadPose, traits: AnimalTraits): { readonly x: number; readonly y: number };
    /** How far eating moves the head group on top of the lowered head, so it bobs as she chews. */
    eatOffset?(view: AnimalView, pose: AnimalEatPose): { readonly x: number; readonly y: number };
    /** The stages of growth it goes through, if it has them. */
    readonly stages?: readonly AnimalStage[];
    /** The states of its wool, if it has them. */
    readonly fleeces?: readonly AnimalFleece[];
    /** The positions of its wings, if it can move them. */
    readonly wingPoses?: readonly AnimalWingPose[];
    /** The heights of its comb and the lengths of its wattle, if it has them. */
    readonly combs?: readonly ChickenComb[];
    readonly wattles?: readonly ChickenWattle[];
    /** The tails it can have, if it has a choice. */
    readonly tails?: readonly ChickenTail[];
    /** The stages of growth of a sheep, if it has them. */
    readonly sheepStages?: readonly SheepStage[];
    groups(view: AnimalView, pose: LegPose, traits: AnimalTraits): readonly AnimalGroup[];
}

/** A species with no head pose, as it is drawn: all of it is one list of parts, which `simple` makes into a single group. */
export type Simple = Omit<Species, "groups" | "headOffset"> & { parts(view: AnimalView, pose: LegPose, traits: AnimalTraits): readonly AnimalPart[] };
