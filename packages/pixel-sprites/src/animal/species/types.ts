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
/** What colour a chicken's chest is: `coat`, the colour of the rest of her (no patch), or one of the fixed colours of feathers (`chickenPlumage`). A custom `chestColor` is used in place of either. */
export const chickenChestPlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenChestPlumage = (typeof chickenChestPlumages)[number];
/** The colour of a chicken's wings (`wingPlumage`) and of her head and neck (`headPlumage`): `coat`, or one of the colours of feathers. A custom `wingColor` or `headColor` is used in place of either. */
export const chickenWingPlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenWingPlumage = (typeof chickenWingPlumages)[number];
export const chickenHeadPlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenHeadPlumage = (typeof chickenHeadPlumages)[number];
/** The colour of the feathers of a chicken's neck, below her head (`hacklePlumage`), and of her back (`saddlePlumage`): `coat`, or one of the colours of feathers. A custom `hackleColor` or `saddleColor` is used in place of either. */
export const chickenHacklePlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenHacklePlumage = (typeof chickenHacklePlumages)[number];
export const chickenSaddlePlumages = ["coat", "black", "green", "bronze", "white"] as const;
export type ChickenSaddlePlumage = (typeof chickenSaddlePlumages)[number];
/** The colour of a chicken's legs: `yellow` (as she was drawn), `grey`, `pink`, `green` or `dark` (`chickenLegColours`). A custom `legColor` is used in place of any of them. */
export const chickenLegShades = ["yellow", "grey", "pink", "green", "dark"] as const;
export type ChickenLegShade = (typeof chickenLegShades)[number];
/** The puff of feathers on a chicken's head, as a silkie has: `none`, a `small` one or a full `puff`. It is the colour of her head, and covers most of her comb. */
export const chickenCrests = ["none", "small", "puff"] as const;
export type ChickenCrest = (typeof chickenCrests)[number];
/** The puffs of feathers on a chicken's cheeks and under her beak, as a silkie has: `none` or `muffs`. They are the colour of her head. */
export const chickenMuffs = ["none", "muffs"] as const;
export type ChickenMuffs = (typeof chickenMuffs)[number];
/** Feathers down a chicken's legs, as a silkie has: `none` or `feathered`, in the colour of her coat. */
export const chickenLegFeathers = ["none", "feathered"] as const;
export type ChickenLegFeathers = (typeof chickenLegFeathers)[number];
/** How her feathers lie: `smooth` (as she was drawn) or `fluffy`, a rounder body, a fuller tail and flecks of light on her feathers, like a silkie's down. */
export const chickenFluffs = ["smooth", "fluffy"] as const;
export type ChickenFluff = (typeof chickenFluffs)[number];
/** The colour of a chicken's beak: `orange` (as she was drawn) or `dark`. A custom `beakColor` is used in place of either. */
export const chickenBeakShades = ["orange", "dark"] as const;
export type ChickenBeakShade = (typeof chickenBeakShades)[number];
/** The bare skin of a chicken's face: `none` (as she was drawn, the colour of her head) or a patch of `dark`, `red` or `pink` round her eyes and beak. A custom `faceColor` is used in place of any of them. */
export const chickenFaceShades = ["none", "dark", "red", "pink"] as const;
export type ChickenFaceShade = (typeof chickenFaceShades)[number];
/** A chicken's earlobes, on the sides of her head: `none` or `white`, `turquoise` or `red`. A custom `earlobeColor` is used in place of any of them. */
export const chickenEarlobes = ["none", "white", "turquoise", "red"] as const;
export type ChickenEarlobe = (typeof chickenEarlobes)[number];
/**
 * How grown a chicken is: a `chick` (small, downy, with no comb or wattle, and a white one is yellow), a `juvenile` (a young chicken, male or female, bigger, with a small comb and wattle and no sickle tail) or an `adult`, as she
 * is drawn by default.
 */
/** How grown a duck is: a `duckling` (small, downy and one colour), a `juvenile` (an adult scaled down, on its way) or an `adult`. */
export const duckStages = ["duckling", "juvenile", "adult"] as const;
export type DuckStage = (typeof duckStages)[number];
export const chickenStages = ["chick", "juvenile", "adult"] as const;
export type ChickenStage = (typeof chickenStages)[number];
/** The red of a chicken's comb and wattle: `bright` (as she was drawn) or `pale`. A custom `combColor` is used in place of either. */
export const chickenCombShades = ["bright", "pale"] as const;
export type ChickenCombShade = (typeof chickenCombShades)[number];
/** How long a chicken's wattle is, hanging under her beak: `short` (one row), `medium` (two, as she was drawn) or `long` (three). */
export const chickenWattles = ["short", "medium", "long"] as const;
export type ChickenWattle = (typeof chickenWattles)[number];
/** A dog's ears: `floppy` (hanging), `pointed` (pricked up), `folded` (they stand and the tip folds over, as a collie's do) or `rose` (small and folded back, as a bulldog's or a whippet's). */
export const dogEars = ["floppy", "pointed", "folded", "rose"] as const;
export type DogEars = (typeof dogEars)[number];
/**
 * How a dog is marked, over its coat: `none`, `tuxedo` (white on the muzzle, the chest and the feet, as a collie or a boxer has), `points` (tan on the muzzle, over the eyes and on the feet, as a rottweiler or
 * a doberman has), `saddle` (a dark back and muzzle, as a German shepherd has), `brindle` (dark stripes over the coat), `merle` (dark patches over a grey or blue coat) or `spotted` (dark spots, as a dalmatian has,
 * over a white coat). Where the patches and spots fall comes from `spotSeed`; a `dogMarkingColor` replaces the colour the markings are.
 */
export const dogMarkings = ["none", "tuxedo", "points", "saddle", "brindle", "merle", "spotted"] as const;
export type DogMarking = (typeof dogMarkings)[number];
/** A dog's tail: `straight` (as it is drawn), `curled` (over its back, as a husky's, a pug's or a shiba's), `bobbed` (a short stub) or `plumed` (long, with feathers, as a setter's or a collie's). */
export const dogTails = ["straight", "curled", "bobbed", "plumed"] as const;
export type DogTail = (typeof dogTails)[number];
/** A dog's coat: `short` (as it is drawn), `long` (hair fringing its body and its hanging ears, as a setter's does), `curly` (a bumpy outline, as a poodle's) or `fluffy` (a thick coat, a pixel bigger all round with flecks of light, as a husky's). */
export const dogFurs = ["short", "long", "curly", "fluffy"] as const;
export type DogFur = (typeof dogFurs)[number];
/** How long a dog's legs are: `normal`, or `short` (the body and head stand two pixels lower on shorter legs, as a corgi's and a dachshund's do). */
export const dogLegLengths = ["normal", "short"] as const;
export type DogLegLength = (typeof dogLegLengths)[number];
/** How long a dog's muzzle is: `medium` (as it is drawn), `short` (flat-faced, as a pug's or a bulldog's) or `long` (as a collie's or a greyhound's). */
export const dogMuzzles = ["medium", "short", "long"] as const;
export type DogMuzzle = (typeof dogMuzzles)[number];
/** How grown a dog is: a `puppy` (small, with a big head for its body), a `juvenile` (a young dog, between the two) or an `adult`, which is the dog as it is drawn. */
export const dogStages = ["puppy", "juvenile", "adult"] as const;
export type DogStage = (typeof dogStages)[number];
export const cowHorns = ["horns", "none"] as const;
export type CowHorns = (typeof cowHorns)[number];
/** How spotted a cow is: plain, a spot or two, or many spots with speckles. Where they fall comes from the cow's `spotSeed`. */
/** How a duck's feathers are marked: plain, with `speckled` single flecks, `mottled` (blotches and flecks) or `patched` (a few big patches, as a pied duck has). Where they fall comes from `spotSeed`. */
export const duckPatterns = ["none", "speckled", "mottled", "patched"] as const;
export type DuckPattern = (typeof duckPatterns)[number];
/** A duck's neck ring: `none`, or a white `ring` round the neck, as a drake mallard has. */
export const duckCollars = ["none", "ring"] as const;
export type DuckCollar = (typeof duckCollars)[number];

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
 * What a duck is doing on the water: `none` (standing, or walking by its `legPose`), `float`ing with its legs and the lower part of its body under the surface, `paddle`ing (the same, with the ripples
 * the other way round), or dabbling: `tip`ping, its head down into the water and its tail coming up, and then `upend`ed, its head under and only its rump and tail showing. Play `swimCycle` or `dabbleCycle`, about a third of a second a pose.
 */
export const animalSwimPoses = ["none", "float", "paddle", "tip", "upend"] as const;
export type AnimalSwimPose = (typeof animalSwimPoses)[number];
/** How a capybara holds itself: `none`, on all fours as it walks, or `sit`ting upright on its haunches, round as a bean. */
/** How grown a capybara is: a small, round `pup`, a `juvenile` on the way to an adult, or an `adult`, as it is drawn. */
export const capybaraStages = ["pup", "juvenile", "adult"] as const;
export type CapybaraStage = (typeof capybaraStages)[number];
export const animalBlushes = ["none", "blush"] as const;
export type AnimalBlush = (typeof animalBlushes)[number];
export const animalSitPoses = ["none", "sit"] as const;
export type AnimalSitPose = (typeof animalSitPoses)[number];
/** What a capybara has on its head, one of a fixed set: `none`, a `leaf`, a `sprout`, a `daisy`, a `crown` of daisies, an `orange`, a `lemon`, a `bush`, a `lotus` or a mini `laptop`. */
export const capybaraHeadItems = ["none", "leaf", "sprout", "daisy", "crown", "orange", "lemon", "bush", "lotus", "laptop"] as const;
export type CapybaraHeadItem = (typeof capybaraHeadItems)[number];
/** The poses of a swim in order: floating, then paddling. Play them in a loop. */
export const swimCycle = ["float", "paddle"] as const satisfies readonly AnimalSwimPose[];
/** The poses of a dabble in order: afloat, tipping, upended for a moment, tipping back, and afloat again. Play them in a loop. */
export const dabbleCycle = ["float", "tip", "upend", "upend", "tip", "float"] as const satisfies readonly AnimalSwimPose[];

/**
 * Where a cow holds its ears: level, or flicked up or down a pixel. Play `earCycle` a few times, quickly, and the ears wiggle.
 */
export const animalEarPoses = ["level", "up", "down", "upLeft", "upRight"] as const;
export type AnimalEarPose = (typeof animalEarPoses)[number];
/** The poses of an ear wiggle in order: up, down, up, down. Play them in a loop at a tenth of a second or so a pose, then let the ears rest. */
export const earCycle = ["up", "down"] as const satisfies readonly AnimalEarPose[];
/**
 * A dog's ears, one at a time: `upLeft` perks only its left ear and `upRight` only its right, and the other stays as it is. Left is the viewer's left from the front and from the side (the near ear)
 * and the dog's own left from behind, as for a leg. Play `earPerkCycle`, a few tenths of a second a pose, and it perks one ear, then the other. Only a dog has them: a cow's are level.
 */
export const earPerkCycle = ["upLeft", "level", "upRight", "level"] as const satisfies readonly AnimalEarPose[];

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
 * How grown a cow is: a `calf` (small, with a big head and no horns), a `juvenile` (a young cow, a heifer, a size on the way to an `adult`), an `adult` (as she is drawn by
 * default) and a `mother` (the biggest and roundest, heavy with a calf, with an udder). A stage makes the same cow bigger or smaller; her coat and spots are the
 * same in every stage.
 */
export const animalStages = ["calf", "juvenile", "adult", "mother"] as const;
export type AnimalStage = (typeof animalStages)[number];

/**
 * How grown a sheep is: a \`lamb\` (small, with a big head), a \`juvenile\` (a growing lamb, a size on the way to an adult), an \`adult\` (as she is drawn by default) and a \`pregnant\` sheep (an
 * adult's size with the line of a bulging belly). A stage makes the same sheep bigger or smaller; her wool, colours and poses are the same in every stage.
 */
export const sheepStages = ["lamb", "juvenile", "adult", "pregnant"] as const;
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
    chestPlumage: ChickenChestPlumage;
    /** A validated hex colour for her chest, or "" for the colour she has from her coat or her `chestPlumage`. */
    chestColor: string;
    wingPlumage: ChickenWingPlumage;
    /** A validated hex colour for her wings, or "" for the colour they have from her coat or her `wingPlumage`. */
    wingColor: string;
    headPlumage: ChickenHeadPlumage;
    /** A validated hex colour for her head, or "" for the colour it has from her coat or her `headPlumage`. */
    headColor: string;
    hacklePlumage: ChickenHacklePlumage;
    /** A validated hex colour for her neck feathers, or "" for the colour they have from her coat or her `hacklePlumage`. */
    hackleColor: string;
    saddlePlumage: ChickenSaddlePlumage;
    /** A validated hex colour for her back, or "" for the colour it has from her coat or her `saddlePlumage`. */
    saddleColor: string;
    legShade: ChickenLegShade;
    /** A validated hex colour for her legs, or "" for the colour they have from her `legShade`. */
    legColor: string;
    crest: ChickenCrest;
    muffs: ChickenMuffs;
    legFeathers: ChickenLegFeathers;
    fluff: ChickenFluff;
    beakShade: ChickenBeakShade;
    /** A validated hex colour for her beak, or "" for the colour it has from her `beakShade`. */
    beakColor: string;
    faceShade: ChickenFaceShade;
    /** A validated hex colour for the skin of her face, or "" for the colour it has from her `faceShade`. */
    faceColor: string;
    earlobe: ChickenEarlobe;
    /** A validated hex colour for her earlobes, or "" for the colour they have from her `earlobe`. */
    earlobeColor: string;
    chickenStage: ChickenStage;
    duckStage: DuckStage;
    dogStage: DogStage;
    dogMarking: DogMarking;
    dogTail: DogTail;
    dogFur: DogFur;
    dogLegs: DogLegLength;
    dogMuzzle: DogMuzzle;
    /** A validated hex colour for a dog's markings, or "" for the colour the marking has. */
    dogMarkingColor: string;
    ears: DogEars;
    horns: CowHorns;
    spots: CowSpots;
    pattern: DuckPattern;
    /** A validated hex colour for a duck's markings, or "" for the dark outline tone of its coat. */
    patternColor: string;
    collar: DuckCollar;
    /** A validated hex colour for a duck's neck ring, or "" for white. */
    collarColor: string;
    tailPose: AnimalTailPose;
    stage: AnimalStage;
    fleece: AnimalFleece;
    wingPose: AnimalWingPose;
    scratchPose: AnimalScratchPose;
    swimPose: AnimalSwimPose;
    sitPose: AnimalSitPose;
    blush: AnimalBlush;
    capybaraStage: CapybaraStage;
    headItem: CapybaraHeadItem;
    /** Where the head is held, so that a bird can tilt its bill to the ground when the head is lowered. A species with a head pose moves the head by `headOffset`; this is for what is drawn on it. */
    headPose: AnimalHeadPose;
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
    readonly sway?: { readonly base: PixelMask; readonly lean: number; readonly reach: number; readonly from?: "bottom" };
    /** For a shape that has to stay in the middle of what it is on, such as the puff of wool on a head: a growth stage moves it by its middle, not its corner, so rounding does not leave it to one side of the head it is scaled with. */
    readonly centred?: true;
    /** For a leg that is another leg's mirror image: it is scaled as the leg it is the mirror of and then flipped, so the two stay the same at every size. */
    readonly mirrored?: true;
    /** For a small flat mark that is part of a shape and has to grow with it (a patch of another colour on a body, a leg): a growth stage scales it. Small marks that do not have it (an eye, a nostril) keep their size. */
    readonly grow?: true;
    /** For a part that is partly under water: the row of the picture (before the group is moved) from which it is cut off, so that what is below the surface is not drawn and nothing is outlined along the cut. */
    readonly clip?: number;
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
    /** The row of its picture the feet stand on, below which nothing is drawn (the canvas ends there), for a species whose head can reach down past its feet: a dog's long tongue, lowered on short legs, is cut off at the ground. */
    readonly ground?: number;
    /** The stages of growth it goes through, if it has them. */
    readonly stages?: readonly AnimalStage[];
    /** The stages of growth of a chicken, if it has them. */
    readonly chickenStages?: readonly ChickenStage[];
    /** The stages of growth of a duck, if it has them. */
    readonly duckStages?: readonly DuckStage[];
    /** The stages of growth of a dog, if it has them. */
    readonly dogStages?: readonly DogStage[];
    readonly capybaraStages?: readonly CapybaraStage[];
    /** The states of its wool, if it has them. */
    readonly fleeces?: readonly AnimalFleece[];
    /** The positions of its wings, if it can move them. */
    readonly wingPoses?: readonly AnimalWingPose[];
    /** The poses it can swim in, if it can swim. */
    readonly swimPoses?: readonly AnimalSwimPose[];
    /** The ways it can hold itself, if it can sit up. */
    readonly sitPoses?: readonly AnimalSitPose[];
    /** The things it can wear on its head, if it can wear any. */
    readonly headItems?: readonly CapybaraHeadItem[];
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
