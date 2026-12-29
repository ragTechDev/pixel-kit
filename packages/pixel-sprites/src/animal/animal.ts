import { shadeMap, shadeWeakMap } from "../core/light";
import { composeSprites, type Layer, type Raster } from "../core/compose";
import { configKey } from "../core/cache";
import { legPoses, type LegPose } from "../avatar/legPoses";
import { headOrientations, type HeadOrientation } from "../avatar/orientation";
import { rampSlots, shadeMask, SLOT, type Sprite } from "../core/sprite";
import type { PixelMask } from "../core/maskUtils";
import { animalEarPoses, animalWingPoses, animalScratchPoses, animalSwimPoses, animalSitPoses, animalBlushes, capybaraStages, capybaraHeadItems, animalEatPoses, animalStages, animalFleeces, sheepStages, animalEyePoses, animalNostrils, animalSnots, animalTonguePoses, animalHeadPoses, animalTailPoses, animalViews, chickenCombs, chickenWattles, chickenTails, chickenTailPlumages, chickenChestPlumages, chickenWingPlumages, chickenHeadPlumages, chickenHacklePlumages, chickenSaddlePlumages, chickenLegShades, chickenCrests, chickenMuffs, chickenLegFeathers, chickenFluffs, chickenBeakShades, chickenFaceShades, chickenEarlobes, chickenStages, duckStages, chickenCombShades, duckPatterns, duckCollars, cowHorns, cowSpots, dogEars, dogStages, dogMarkings, dogTails, dogFurs, dogLegLengths, dogMuzzles, animalSpecies, speciesTable, type AnimalEarPose, type AnimalWingPose, type AnimalScratchPose, type AnimalSwimPose, type AnimalSitPose, type AnimalBlush, type CapybaraStage, type CapybaraHeadItem, type AnimalEatPose, type AnimalStage, type AnimalFleece, type SheepStage, type AnimalEyePose, type AnimalNostril, type AnimalSnot, type AnimalTonguePose, type AnimalHeadPose, type AnimalTailPose, type AnimalPart, type Species, type AnimalSpecies, type AnimalTraits, type AnimalView, type ChickenComb, type ChickenWattle, type ChickenTail, type ChickenTailPlumage, type ChickenChestPlumage, type ChickenWingPlumage, type ChickenHeadPlumage, type ChickenHacklePlumage, type ChickenSaddlePlumage, type ChickenLegShade, type ChickenCrest, type ChickenMuffs, type ChickenLegFeathers, type ChickenFluff, type ChickenBeakShade, type ChickenFaceShade, type ChickenEarlobe, type ChickenStage, type DuckStage, type DogStage, type DogMarking, type DogTail, type DogFur, type DogLegLength, type DogMuzzle, type ChickenCombShade, type DuckPattern, type DuckCollar, type CowHorns, type CowSpots, type DogEars } from "./species";
import { parseHex, type HexColor } from "../core/customColor";
import { SPOT_SEEDS } from "./species/ruminant/spots";
import { animalCoats, animalGrass, type AnimalCoat, type AnimalGrass } from "./palette";

/** An animal is fully described by fixed ids, like an avatar: a species and the choices that species has. */
export interface AnimalConfig {
    species?: AnimalSpecies;
    /** Which way it faces. Left and right are the same art, flipped. */
    headOrientation?: HeadOrientation;
    legPose?: LegPose;
    /** The colour of its coat or plumage, from the colours its species has (`animalCoatsFor`). Anything else is the species' first. */
    coat?: AnimalCoat;
    /** Chicken only. */
    comb?: ChickenComb;
    /** Chicken only: how long her wattle is, `short`, `medium` or `long`. A chicken always has one. */
    wattle?: ChickenWattle;
    /** Chicken only: the red of her comb and wattle, `bright` (as she was drawn) or `pale`. */
    combShade?: ChickenCombShade;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her comb and wattle, in place of the red she has from her `combShade`. Anything that is not a hex colour is ignored. */
    combColor?: HexColor | "";
    /** Chicken only: her tail, `normal` or the long arching `sickle` of a rooster. */
    tail?: ChickenTail;
    /** Chicken only: the colour of her tail, `coat` (the colour of the rest of her) or one of the colours of feathers: `black`, `green`, `bronze` or `white`. */
    tailPlumage?: ChickenTailPlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her tail, in place of the colour it has from her coat or her `tailPlumage`, with the other tones shaded from it. Anything that is not a hex colour is ignored. */
    tailColor?: HexColor | "";
    /** Chicken only: the colour of her chest, `coat` (the colour of the rest of her) or one of the colours of feathers: `black`, `green`, `bronze` or `white`. */
    chestPlumage?: ChickenChestPlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her chest, in place of the colour it has from her coat or her `chestPlumage`, with the other tones shaded from it. Anything that is not a hex colour is ignored. */
    chestColor?: HexColor | "";
    /** Chicken only: the colour of her wings, `coat` or one of the colours of feathers: `black`, `green`, `bronze` or `white`. */
    wingPlumage?: ChickenWingPlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her wings, in place of the colour they have from her coat or her `wingPlumage`. Anything that is not a hex colour is ignored. */
    wingColor?: HexColor | "";
    /** Chicken only: the colour of her head and neck, `coat` or one of the colours of feathers: `black`, `green`, `bronze` or `white`. */
    headPlumage?: ChickenHeadPlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her head, in place of the colour it has from her coat or her `headPlumage`. Anything that is not a hex colour is ignored. */
    headColor?: HexColor | "";
    /** Chicken only: the colour of the feathers of her neck, below her head, `coat` or one of the colours of feathers: `black`, `green`, `bronze` or `white`. */
    hacklePlumage?: ChickenHacklePlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her neck feathers, in place of the colour they have from her coat or her `hacklePlumage`. Anything that is not a hex colour is ignored. */
    hackleColor?: HexColor | "";
    /** Chicken only: the colour of her back (a patch on her rump from the side, across it from behind), `coat` or one of the colours of feathers. */
    saddlePlumage?: ChickenSaddlePlumage;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her back, in place of the colour it has from her coat or her `saddlePlumage`. Anything that is not a hex colour is ignored. */
    saddleColor?: HexColor | "";
    /** Chicken only: the colour of her legs, `yellow` (as she was drawn), `grey`, `pink`, `green` or `dark`. */
    legShade?: ChickenLegShade;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her legs, in place of the colour they have from her `legShade`. Anything that is not a hex colour is ignored. */
    legColor?: HexColor | "";
    /** Chicken only: a puff of feathers on her head, `none`, `small` or `puff`, in the colour of her head, as a silkie has. */
    crest?: ChickenCrest;
    /** Chicken only: puffs of feathers on her cheeks and under her beak, `none` or `muffs`. */
    muffs?: ChickenMuffs;
    /** Chicken only: feathers down her legs, `none` or `feathered`, in the colour of her coat. */
    legFeathers?: ChickenLegFeathers;
    /** Chicken only: how her feathers lie, `smooth` or `fluffy` (a rounder body, a fuller tail and flecks of light). */
    fluff?: ChickenFluff;
    /** Chicken only: the colour of her beak, `orange` (as she was drawn) or `dark`. */
    beakShade?: ChickenBeakShade;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her beak, in place of the colour it has from her `beakShade`. Anything that is not a hex colour is ignored. */
    beakColor?: HexColor | "";
    /** Chicken only: bare skin round her eyes and beak, `none` (the colour of her head), `dark`, `red` or `pink`. */
    faceShade?: ChickenFaceShade;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for the skin of her face, in place of the colour it has from her `faceShade`. Anything that is not a hex colour is ignored. */
    faceColor?: HexColor | "";
    /** Chicken only: earlobes on the sides of her head, `none`, `white`, `turquoise` or `red`. */
    earlobe?: ChickenEarlobe;
    /** Chicken only: a hex colour (`#rgb` or `#rrggbb`) for her earlobes, in place of the colour they have from her `earlobe`. Anything that is not a hex colour is ignored. */
    earlobeColor?: HexColor | "";
    /** Chicken only: how grown she is, `chick`, `juvenile` or `adult`. An adult is the chicken as she is drawn; a juvenile is a smaller young chicken, male or female with a small comb and wattle; a chick is smaller still and downy, with no comb or wattle. */
    chickenStage?: ChickenStage;
    /** Duck only: how grown it is, `duckling`, `juvenile` or `adult`. An adult is the duck as it is drawn; a juvenile is a smaller young duck; a duckling is smaller still and downy, in one colour, with no markings or ring (its colours of feathers are ignored, a custom hex colour is not). */
    duckStage?: DuckStage;
    /** Dog only: how grown it is, `puppy`, `juvenile` or `adult`. An adult is the dog as it is drawn; a juvenile is a smaller young dog; a puppy is smaller still, with a bigger head for its body. */
    dogStage?: DogStage;
    /** Dog only: how its coat is marked, one of `dogMarkings` (`none`, `tuxedo`, `points`, `saddle`, `brindle`, `merle`, `spotted`). Where the patches and spots fall comes from `spotSeed`. */
    dogMarking?: DogMarking;
    /** Dog only: its tail, one of `dogTails` (`straight`, `curled` over its back, `bobbed` or `plumed`). */
    dogTail?: DogTail;
    /** Dog only: its coat, one of `dogFurs` (`short`, `long` with a fringe, `curly` with a bumpy outline, or `fluffy` and thick). */
    dogFur?: DogFur;
    /** Dog only: how long its legs are, `normal` or `short` (the body and head stand lower). */
    dogLegs?: DogLegLength;
    /** Dog only: how long its muzzle is, `medium`, `short` (flat-faced) or `long`. */
    dogMuzzle?: DogMuzzle;
    /** Dog only: a hex colour (`#rgb` or `#rrggbb`) for its markings, in place of the colour the marking has. Anything that is not a hex colour is ignored. */
    dogMarkingColor?: HexColor | "";
    /** Dog only. */
    ears?: DogEars;
    /** Cow only. */
    horns?: CowHorns;
    /** Cow only: how spotted its coat is, `none`, `some` or `many` (with speckles). Spots are a light colour on a dark coat and a dark one on a light coat. */
    spots?: CowSpots;
    /** Cow only: which pattern of spots, a whole number from 0 to 65535 (`SPOT_SEEDS - 1`). The same seed is always the same spots, so keeping a cow's seed keeps its markings; any other value is 0. */
    spotSeed?: number;
    /** Cow only: how grown she is, `calf`, `juvenile`, `adult` or `mother`. An adult is the cow as she is drawn; the other stages scale her (and a mother has an udder). */
    stage?: AnimalStage;
    /** Sheep only: how much wool she has, `full`, `growing` (grown back short) or `sheared` (off). */
    fleece?: AnimalFleece;
    /** Chicken only: where it holds its wings, `folded`, spread `out` or raised `up`. Play `flapCycle` quickly for a flap. */
    wingPose?: AnimalWingPose;
    /** Chicken only: scratching the ground with one foot, `none`, or the foot `lift`ed or `rake`d back. Play `scratchCycle` for a scratch. */
    scratchPose?: AnimalScratchPose;
    /** Sheep only: how grown she is, `lamb`, `juvenile` (a lamb on the way to an adult), `adult` or `pregnant` (the line of a bulging belly). An adult is the sheep as she is drawn; the others scale her. */
    sheepStage?: SheepStage;
    /**
     * Cow only: a hex colour (`#rgb` or `#rrggbb`) for her coat, in place of the coat's fixed colour. The other tones are shaded from it, as for an icon's colour; her spots, muzzle
     * and eyes keep theirs, and the spots are light on a dark colour and dark on a light one. Anything that is not a hex colour is ignored.
     */
    coatColor?: HexColor | "";
    /** Sheep only: a hex colour for her wool (the fleece, the patches growing back and the puff on her head), in place of the coat's. */
    woolColor?: HexColor | "";
    /** Sheep only: a hex colour for her body: her face, ears and legs, and her skin (a paler shade of it) when she is sheared. */
    bodyColor?: HexColor | "";
    /** Duck only: how its feathers are marked, `none`, `speckled`, `mottled` or `patched`. Where the marks fall comes from `spotSeed`, as for a cow. */
    pattern?: DuckPattern;
    /** Duck only: a hex colour (`#rgb` or `#rrggbb`) for its markings, in place of the dark tone of its coat. Anything that is not a hex colour is ignored. */
    patternColor?: HexColor | "";
    /** Duck only: a neck ring, `none` or a white `ring`. */
    collar?: DuckCollar;
    /** Duck only: a hex colour for its neck ring, in place of white. */
    collarColor?: HexColor | "";
    /** Duck only: swimming, `none`, `float`ing, `paddle`ing, dabbling (`tip`, head down and tail up, or `upend`, only its rump and tail showing). The legs and the lower body are under the surface, with ripples where it meets them. Play `swimCycle` or `dabbleCycle`. */
    swimPose?: AnimalSwimPose;
    /** Capybara only: `none`, on all fours (it walks), or `sit`ting upright on its haunches. */
    sitPose?: AnimalSitPose;
    /** Capybara only: `none`, or `blush`, a pink patch on each cheek. */
    blush?: AnimalBlush;
    /** Capybara only: how grown it is, one of `capybaraStages`: `pup`, `juvenile` or `adult` (the default, as it is drawn). */
    capybaraStage?: CapybaraStage;
    /** Capybara only: what it wears on its head, one of `capybaraHeadItems` (`none`, `leaf`, `sprout`, `daisy`, `crown`, `orange`, `lemon`, `bush`, `lotus` or `laptop`). */
    headItem?: CapybaraHeadItem;
    /** Cow and chicken: `open` eyes, or `closed` in a line. */
    eyePose?: AnimalEyePose;
    /** Cow only: the tongue `in`, or `out` under the muzzle. */
    tonguePose?: AnimalTonguePose;
    /** Cow and chicken: a snot bubble at a nostril, or at a chicken's beak, `none`, `small` or `large`. */
    snot?: AnimalSnot;
    /** Cow and chicken: which nostril the snot bubble is at, `left` or `right` (a chicken's two are the two sides of her beak, from the front). */
    snotNostril?: AnimalNostril;
    /** Cow and duck: eating grass. `none` is not; `eatCycle` is the order to play the rest in, slowly. Eating lowers the head by itself, and puts a tuft of `grass` in the mouth. */
    eatPose?: AnimalEatPose;
    /** Cow and duck: the colour of the grass it eats, one of `animalGrass` (`green`, `lime`, `olive`, `hay`). Anything else is `green`. */
    grass?: AnimalGrass;
    /** Cow and dog: where it holds its ears, `level` or flicked `up` or `down` a pixel (a cow wiggles them: play `earCycle` a few times, quickly). A dog perks or relaxes them instead, both at once (`up`, `down`) or one at a time (`upLeft`, `upRight`: `earPerkCycle`). */
    earPose?: AnimalEarPose;
    /** Cow and dog: where it holds its tail, `level` or swung `left` or `right` (a dog wags it). A walk swings it by itself; this swings it while the animal stands (`tailCycle`). */
    tailPose?: AnimalTailPose;
    /** Cow and dog: where it holds its head, `level`, `raised` or `lowered` to graze. The head is moved on its own, and the body stays put. */
    headPose?: AnimalHeadPose;
}

export type ResolvedAnimalConfig = Required<AnimalConfig>;

export const defaultAnimalConfig: Readonly<ResolvedAnimalConfig> = {
    species: "chicken",
    headOrientation: "right",
    legPose: "neutral",
    coat: "white",
    comb: "medium",
    wattle: "medium",
    combShade: "bright",
    combColor: "",
    tail: "normal",
    tailPlumage: "coat",
    tailColor: "",
    chestPlumage: "coat",
    chestColor: "",
    wingPlumage: "coat",
    wingColor: "",
    headPlumage: "coat",
    headColor: "",
    hacklePlumage: "coat",
    hackleColor: "",
    saddlePlumage: "coat",
    saddleColor: "",
    legShade: "yellow",
    legColor: "",
    crest: "none",
    muffs: "none",
    legFeathers: "none",
    fluff: "smooth",
    beakShade: "orange",
    beakColor: "",
    faceShade: "none",
    faceColor: "",
    earlobe: "none",
    earlobeColor: "",
    chickenStage: "adult",
    duckStage: "adult",
    dogStage: "adult",
    dogMarking: "none",
    dogTail: "straight",
    dogFur: "short",
    dogLegs: "normal",
    dogMuzzle: "medium",
    dogMarkingColor: "",
    ears: "floppy",
    horns: "horns",
    headPose: "level",
    spots: "some",
    spotSeed: 0,
    pattern: "none",
    patternColor: "",
    collar: "none",
    collarColor: "",
    tailPose: "level",
    earPose: "level",
    eatPose: "none",
    grass: "green",
    stage: "adult",
    fleece: "full",
    wingPose: "folded",
    scratchPose: "none",
    swimPose: "none",
    sitPose: "none",
    blush: "none",
    capybaraStage: "adult",
    headItem: "none",
    sheepStage: "adult",
    coatColor: "",
    woolColor: "",
    bodyColor: "",
    eyePose: "open",
    tonguePose: "in",
    snot: "none",
    snotNostril: "left"
};

/** The coats a species can have, the first being its default. */
export const animalCoatsFor = (species: AnimalSpecies): readonly AnimalCoat[] => speciesTable[species].coats;

/** The choices each species has beyond its coat. */
export const animalChoices = { chicken: ["comb", "wattle", "combShade", "combColor", "tail", "tailPlumage", "tailColor", "chestPlumage", "chestColor", "wingPlumage", "wingColor", "headPlumage", "headColor", "hacklePlumage", "hackleColor", "saddlePlumage", "saddleColor", "legShade", "legColor", "crest", "muffs", "legFeathers", "fluff", "beakShade", "beakColor", "faceShade", "faceColor", "earlobe", "earlobeColor", "chickenStage", "eyePose", "snot", "snotNostril", "wingPose", "scratchPose", "headPose", "tailPose"], cow: ["coatColor", "horns", "headPose", "spots", "spotSeed", "tailPose", "earPose", "eatPose", "grass", "eyePose", "tonguePose", "snot", "snotNostril", "stage"], dog: ["ears", "dogStage", "dogMarking", "dogMarkingColor", "dogTail", "dogFur", "dogLegs", "dogMuzzle", "spotSeed", "coatColor", "headPose", "tailPose", "earPose", "eyePose", "tonguePose", "snot", "snotNostril"], duck: ["duckStage", "eatPose", "grass", "swimPose", "pattern", "patternColor", "spotSeed", "collar", "collarColor", "tailPlumage", "tailColor", "chestPlumage", "chestColor", "wingPlumage", "wingColor", "headPlumage", "headColor", "beakShade", "beakColor", "legShade", "legColor", "eyePose", "snot", "snotNostril", "wingPose", "scratchPose", "headPose", "tailPose"], sheep: ["sheepStage", "woolColor", "bodyColor", "fleece", "headPose", "tailPose", "earPose", "eatPose", "grass", "eyePose", "tonguePose", "snot", "snotNostril"], capybara: ["coatColor", "sitPose", "capybaraStage", "headItem", "blush", "eyePose"] } as const satisfies Record<AnimalSpecies, readonly string[]>;

const own = (table: object, value: unknown): boolean => typeof value === "string" && Object.prototype.hasOwnProperty.call(table, value);

/**
 * Fills in defaults and replaces any unknown value with its default, so a config from storage or the network can only select what is in the
 * fixed tables. A choice the species does not have is set to its default, so equivalent configs match.
 */
export function resolveAnimalConfig(config: AnimalConfig = {}): ResolvedAnimalConfig {
    const species = animalSpecies.includes(config.species as AnimalSpecies) ? (config.species as AnimalSpecies) : defaultAnimalConfig.species;
    const def = speciesTable[species];
    const choices = animalChoices[species] as readonly string[];
    const pick = <K extends keyof ResolvedAnimalConfig>(key: K, table: object) => (own(table, config[key]) ? (config[key] as ResolvedAnimalConfig[K]) : defaultAnimalConfig[key]);
    return {
        species,
        headOrientation: pick("headOrientation", headOrientations),
        legPose: pick("legPose", legPoses),
        coat: def.coats.includes(config.coat as AnimalCoat) ? (config.coat as AnimalCoat) : def.coats[0],
        comb: choices.includes("comb") ? pick("comb", Object.fromEntries(chickenCombs.map((c) => [c, 1]))) : defaultAnimalConfig.comb,
        combShade: choices.includes("combShade") ? pick("combShade", Object.fromEntries(chickenCombShades.map((c) => [c, 1]))) : defaultAnimalConfig.combShade,
        combColor: choices.includes("combColor") ? (parseHex(config.combColor) ?? "") : "",
        tail: choices.includes("tail") ? pick("tail", Object.fromEntries(chickenTails.map((c) => [c, 1]))) : defaultAnimalConfig.tail,
        tailPlumage: choices.includes("tailPlumage") ? pick("tailPlumage", Object.fromEntries(chickenTailPlumages.map((c) => [c, 1]))) : defaultAnimalConfig.tailPlumage,
        tailColor: choices.includes("tailColor") ? (parseHex(config.tailColor) ?? "") : "",
        chestPlumage: choices.includes("chestPlumage") ? pick("chestPlumage", Object.fromEntries(chickenChestPlumages.map((c) => [c, 1]))) : defaultAnimalConfig.chestPlumage,
        chestColor: choices.includes("chestColor") ? (parseHex(config.chestColor) ?? "") : "",
        wingPlumage: choices.includes("wingPlumage") ? pick("wingPlumage", Object.fromEntries(chickenWingPlumages.map((c) => [c, 1]))) : defaultAnimalConfig.wingPlumage,
        wingColor: choices.includes("wingColor") ? (parseHex(config.wingColor) ?? "") : "",
        headPlumage: choices.includes("headPlumage") ? pick("headPlumage", Object.fromEntries(chickenHeadPlumages.map((c) => [c, 1]))) : defaultAnimalConfig.headPlumage,
        headColor: choices.includes("headColor") ? (parseHex(config.headColor) ?? "") : "",
        hacklePlumage: choices.includes("hacklePlumage") ? pick("hacklePlumage", Object.fromEntries(chickenHacklePlumages.map((c) => [c, 1]))) : defaultAnimalConfig.hacklePlumage,
        hackleColor: choices.includes("hackleColor") ? (parseHex(config.hackleColor) ?? "") : "",
        saddlePlumage: choices.includes("saddlePlumage") ? pick("saddlePlumage", Object.fromEntries(chickenSaddlePlumages.map((c) => [c, 1]))) : defaultAnimalConfig.saddlePlumage,
        saddleColor: choices.includes("saddleColor") ? (parseHex(config.saddleColor) ?? "") : "",
        legShade: choices.includes("legShade") ? pick("legShade", Object.fromEntries(chickenLegShades.map((c) => [c, 1]))) : defaultAnimalConfig.legShade,
        legColor: choices.includes("legColor") ? (parseHex(config.legColor) ?? "") : "",
        crest: choices.includes("crest") ? pick("crest", Object.fromEntries(chickenCrests.map((c) => [c, 1]))) : defaultAnimalConfig.crest,
        muffs: choices.includes("muffs") ? pick("muffs", Object.fromEntries(chickenMuffs.map((c) => [c, 1]))) : defaultAnimalConfig.muffs,
        legFeathers: choices.includes("legFeathers") ? pick("legFeathers", Object.fromEntries(chickenLegFeathers.map((c) => [c, 1]))) : defaultAnimalConfig.legFeathers,
        fluff: choices.includes("fluff") ? pick("fluff", Object.fromEntries(chickenFluffs.map((c) => [c, 1]))) : defaultAnimalConfig.fluff,
        beakShade: choices.includes("beakShade") ? pick("beakShade", Object.fromEntries(chickenBeakShades.map((c) => [c, 1]))) : defaultAnimalConfig.beakShade,
        beakColor: choices.includes("beakColor") ? (parseHex(config.beakColor) ?? "") : "",
        faceShade: choices.includes("faceShade") ? pick("faceShade", Object.fromEntries(chickenFaceShades.map((c) => [c, 1]))) : defaultAnimalConfig.faceShade,
        faceColor: choices.includes("faceColor") ? (parseHex(config.faceColor) ?? "") : "",
        earlobe: choices.includes("earlobe") ? pick("earlobe", Object.fromEntries(chickenEarlobes.map((c) => [c, 1]))) : defaultAnimalConfig.earlobe,
        earlobeColor: choices.includes("earlobeColor") ? (parseHex(config.earlobeColor) ?? "") : "",
        chickenStage: choices.includes("chickenStage") ? pick("chickenStage", Object.fromEntries(chickenStages.map((c) => [c, 1]))) : defaultAnimalConfig.chickenStage,
        duckStage: choices.includes("duckStage") ? pick("duckStage", Object.fromEntries(duckStages.map((c) => [c, 1]))) : defaultAnimalConfig.duckStage,
        dogMarking: choices.includes("dogMarking") ? pick("dogMarking", Object.fromEntries(dogMarkings.map((c) => [c, 1]))) : defaultAnimalConfig.dogMarking,
        dogTail: choices.includes("dogTail") ? pick("dogTail", Object.fromEntries(dogTails.map((c) => [c, 1]))) : defaultAnimalConfig.dogTail,
        dogFur: choices.includes("dogFur") ? pick("dogFur", Object.fromEntries(dogFurs.map((c) => [c, 1]))) : defaultAnimalConfig.dogFur,
        dogLegs: choices.includes("dogLegs") ? pick("dogLegs", Object.fromEntries(dogLegLengths.map((c) => [c, 1]))) : defaultAnimalConfig.dogLegs,
        dogMuzzle: choices.includes("dogMuzzle") ? pick("dogMuzzle", Object.fromEntries(dogMuzzles.map((c) => [c, 1]))) : defaultAnimalConfig.dogMuzzle,
        dogMarkingColor: choices.includes("dogMarkingColor") ? (parseHex(config.dogMarkingColor) ?? "") : "",
        dogStage: choices.includes("dogStage") ? pick("dogStage", Object.fromEntries(dogStages.map((c) => [c, 1]))) : defaultAnimalConfig.dogStage,
        wattle: choices.includes("wattle") ? pick("wattle", Object.fromEntries(chickenWattles.map((c) => [c, 1]))) : defaultAnimalConfig.wattle,
        ears: choices.includes("ears") ? pick("ears", Object.fromEntries(dogEars.map((c) => [c, 1]))) : defaultAnimalConfig.ears,
        horns: choices.includes("horns") ? pick("horns", Object.fromEntries(cowHorns.map((c) => [c, 1]))) : defaultAnimalConfig.horns,
        spots: choices.includes("spots") ? pick("spots", Object.fromEntries(cowSpots.map((c) => [c, 1]))) : defaultAnimalConfig.spots,
        spotSeed: choices.includes("spotSeed") && Number.isInteger(config.spotSeed) && (config.spotSeed as number) >= 0 && (config.spotSeed as number) < SPOT_SEEDS ? (config.spotSeed as number) : 0,
        pattern: choices.includes("pattern") ? pick("pattern", Object.fromEntries(duckPatterns.map((c) => [c, 1]))) : defaultAnimalConfig.pattern,
        patternColor: choices.includes("patternColor") ? (parseHex(config.patternColor) ?? "") : "",
        collar: choices.includes("collar") ? pick("collar", Object.fromEntries(duckCollars.map((c) => [c, 1]))) : defaultAnimalConfig.collar,
        collarColor: choices.includes("collarColor") ? (parseHex(config.collarColor) ?? "") : "",
        stage: choices.includes("stage") ? pick("stage", Object.fromEntries(animalStages.map((c) => [c, 1]))) : defaultAnimalConfig.stage,
        sheepStage: choices.includes("sheepStage") ? pick("sheepStage", Object.fromEntries(sheepStages.map((c) => [c, 1]))) : defaultAnimalConfig.sheepStage,
        scratchPose: choices.includes("scratchPose") ? pick("scratchPose", Object.fromEntries(animalScratchPoses.map((c) => [c, 1]))) : defaultAnimalConfig.scratchPose,
        swimPose: choices.includes("swimPose") ? pick("swimPose", Object.fromEntries(animalSwimPoses.map((c) => [c, 1]))) : defaultAnimalConfig.swimPose,
        headItem: choices.includes("headItem") ? pick("headItem", Object.fromEntries(capybaraHeadItems.map((c) => [c, 1]))) : defaultAnimalConfig.headItem,
        capybaraStage: choices.includes("capybaraStage") ? pick("capybaraStage", Object.fromEntries(capybaraStages.map((c) => [c, 1]))) : defaultAnimalConfig.capybaraStage,
        blush: choices.includes("blush") ? pick("blush", Object.fromEntries(animalBlushes.map((c) => [c, 1]))) : defaultAnimalConfig.blush,
        sitPose: choices.includes("sitPose") ? pick("sitPose", Object.fromEntries(animalSitPoses.map((c) => [c, 1]))) : defaultAnimalConfig.sitPose,
        wingPose: choices.includes("wingPose") ? pick("wingPose", Object.fromEntries(animalWingPoses.map((c) => [c, 1]))) : defaultAnimalConfig.wingPose,
        fleece: choices.includes("fleece") ? pick("fleece", Object.fromEntries(animalFleeces.map((c) => [c, 1]))) : defaultAnimalConfig.fleece,
        // A custom colour is only taken from a validated hex colour, and only by the species that have it.
        coatColor: choices.includes("coatColor") ? (parseHex(config.coatColor) ?? "") : "",
        woolColor: choices.includes("woolColor") ? (parseHex(config.woolColor) ?? "") : "",
        bodyColor: choices.includes("bodyColor") ? (parseHex(config.bodyColor) ?? "") : "",
        eyePose: choices.includes("eyePose") ? pick("eyePose", Object.fromEntries(animalEyePoses.map((c) => [c, 1]))) : defaultAnimalConfig.eyePose,
        tonguePose: choices.includes("tonguePose") ? pick("tonguePose", Object.fromEntries(animalTonguePoses.map((c) => [c, 1]))) : defaultAnimalConfig.tonguePose,
        snot: choices.includes("snot") ? pick("snot", Object.fromEntries(animalSnots.map((c) => [c, 1]))) : defaultAnimalConfig.snot,
        snotNostril: choices.includes("snotNostril") ? pick("snotNostril", Object.fromEntries(animalNostrils.map((c) => [c, 1]))) : defaultAnimalConfig.snotNostril,
        eatPose: choices.includes("eatPose") ? pick("eatPose", Object.fromEntries(animalEatPoses.map((c) => [c, 1]))) : defaultAnimalConfig.eatPose,
        grass: choices.includes("grass") ? pick("grass", animalGrass) : defaultAnimalConfig.grass,
        // The ears of a dog can be perked one at a time; a cow's go only up and down.
        earPose: choices.includes("earPose") ? pick("earPose", Object.fromEntries(animalEarPoses.filter((c) => species === "dog" || (c !== "upLeft" && c !== "upRight")).map((c) => [c, 1]))) : defaultAnimalConfig.earPose,
        tailPose: choices.includes("tailPose") ? pick("tailPose", Object.fromEntries(animalTailPoses.map((c) => [c, 1]))) : defaultAnimalConfig.tailPose,
        headPose: choices.includes("headPose") ? pick("headPose", Object.fromEntries(animalHeadPoses.map((c) => [c, 1]))) : defaultAnimalConfig.headPose
    };
}

/** A key that is the same for every config that draws the same animal. */
export const animalKey = (config: AnimalConfig = {}): string => configKey(resolveAnimalConfig(config));

const sprites = shadeWeakMap<PixelMask, Sprite>();
function shadedSprite(mask: PixelMask): Sprite {
    let sprite = sprites.get(mask);
    if (!sprite) {
        sprite = shadeMask(mask);
        sprites.set(mask, sprite);
    }
    return sprite;
}

function flatSprite(mask: PixelMask): Sprite {
    const width = mask[0].length;
    const px = new Uint8Array(width * mask.length);
    mask.forEach((row, y) => [...row].forEach((c, x) => c === "1" && (px[y * width + x] = SLOT.base)));
    return { width, height: mask.length, originX: 0, originY: 0, px };
}

/** A part as a layer, moved by `dx` and `dy` (where its group is). */
function layerOf(part: AnimalPart, dx: number, dy: number, shiftY = dy): Layer {
    const [x, y] = [part.x + dx, part.y + dy];
    const cut = (sprite: Sprite): Sprite => {
        if (part.clip === undefined) return sprite;
        // What is under the water is not drawn: the rows of the sprite from the surface down are cut off, whatever the group has been moved by.
        const rows = Math.max(0, Math.min(sprite.height, part.clip + shiftY - (y + sprite.originY)));
        return rows === sprite.height ? sprite : { ...sprite, height: rows, px: sprite.px.slice(0, rows * sprite.width) };
    };
    if (part.tone) {
        const colour = part.ramp[part.tone];
        return { sprite: cut(flatSprite(part.mask)), slots: ["", colour, colour, colour, colour], x, y };
    }
    return { sprite: cut(shadedSprite(part.mask)), slots: rampSlots(part.ramp), x, y };
}

function flipped(raster: Raster): Raster {
    const px = new Uint8Array(raster.px.length);
    for (let y = 0; y < raster.height; y += 1) {
        for (let x = 0; x < raster.width; x += 1) px[y * raster.width + x] = raster.px[y * raster.width + (raster.width - 1 - x)];
    }
    return { ...raster, px };
}

const viewOf: Record<HeadOrientation, AnimalView> = { front: "front", back: "back", left: "side", right: "side" };

/** Where a part's pixels are, with the outline `shadeMask` adds round a shaded one. */
const extent = (part: AnimalPart) => {
    const pad = part.tone ? 0 : 1;
    return { left: part.x - pad, top: part.y - pad, right: part.x + part.mask[0].length + pad, bottom: part.y + part.mask.length + pad };
};

interface Canvas {
    readonly width: number;
    readonly height: number;
    /** How far to move everything, so that the top-left of the most extreme part is the top-left of the canvas. */
    readonly shift: { readonly x: number; readonly y: number };
}

const canvases = new Map<AnimalSpecies, Canvas>();

/**
 * The canvas of a species, worked out from its masks: the smallest rectangle that holds every part, in every view, leg pose, head pose and
 * choice the species has. It is the same for all of them, so an animal stays where it is as it turns, steps and lifts its head, and it
 * changes by itself when a mask is drawn bigger or smaller or moved.
 */
/** How far the head group moves: the head pose (or lowered, when eating), and on top of that the bob of a chew. */
function headMove(def: Species, view: AnimalView, headPose: AnimalHeadPose, eatPose: AnimalEatPose, traits: AnimalTraits): { x: number; y: number } {
    if (!def.headOffset) return { x: 0, y: 0 };
    const base = def.headOffset(view, eatPose !== "none" ? "lowered" : headPose, traits);
    const bob = eatPose !== "none" && def.eatOffset ? def.eatOffset(view, eatPose) : { x: 0, y: 0 };
    return { x: base.x + bob.x, y: base.y + bob.y };
}

function canvasOf(species: AnimalSpecies): Canvas {
    let found = canvases.get(species);
    if (found) return found;
    const def = speciesTable[species];
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    const headPoses = def.headOffset ? animalHeadPoses : (["level"] as const);
    // The faces with the most on them: a tongue out and a large bubble at either nostril, so the canvas holds them as well as the plain one.
    const faces = [
        { eyePose: "open", tonguePose: "in", snot: "none", snotNostril: "left" },
        { eyePose: "closed", tonguePose: "out", snot: "large", snotNostril: "left" },
        { eyePose: "closed", tonguePose: "out", snot: "large", snotNostril: "right" }
    ] as const;
    const stages = def.stages ?? (["adult"] as const);
    const fleeces = def.fleeces ?? (["full"] as const);
    const wingPoseList = def.wingPoses ?? (["folded"] as const);
    const sheepStageList = def.sheepStages ?? (["adult"] as const);
    const chickenStageList = def.chickenStages ?? (["adult"] as const);
    const duckStageList = def.duckStages ?? (["adult"] as const);
    const dogStageList = def.dogStages ?? (["adult"] as const);
    const capybaraStageList = def.capybaraStages ?? (["adult"] as const);
    // Only a dog has its tail and its coat to choose, so the others are drawn with one. A dog's go together, one for one, so each is on the canvas without drawing every pair.
    const dogLooks = species === "dog" ? dogTails.map((tail, i) => ({ dogTail: tail, dogFur: dogFurs[i % dogFurs.length], dogLegs: dogLegLengths[i % dogLegLengths.length], dogMuzzle: dogMuzzles[i % dogMuzzles.length] })) : [{ dogTail: dogTails[0], dogFur: dogFurs[0], dogLegs: dogLegLengths[0], dogMuzzle: dogMuzzles[0] }];
    const combList = def.combs ?? (["medium"] as const);
    const wattleList = def.wattles ?? (["medium"] as const);
    const tailList = def.tails ?? (["normal"] as const);
    // Only a dog has ears to choose and only a cow horns, so the others need not be drawn with each.
    const earList = species === "dog" ? dogEars : dogEars.slice(0, 1);
    const hornList = species === "cow" ? cowHorns : cowHorns.slice(0, 1);
    const eatPoses = def.eatOffset ? animalEatPoses : (["none"] as const);
    // A coat changes colours and never where anything is, so one is enough to find the extents.
    for (const coat of def.coats.slice(0, 1)) {
        // Her combs and wattles go together, one for one (the tallest comb with the longest wattle): the canvas needs the extremes of each, and they do not depend on one another.
        for (const [ci, comb] of combList.entries()) {
            const wattle = wattleList[Math.min(ci, wattleList.length - 1)];
            const tail = tailList[Math.min(ci, tailList.length - 1)];
            for (const ears of earList) {
                for (const horns of hornList) {
                    for (const eatPose of eatPoses) for (const face of faces) for (const stage of stages) for (const fleece of fleeces) for (const sheepStage of sheepStageList) for (const chickenStage of chickenStageList) for (const duckStage of duckStageList) for (const dogStage of dogStageList) for (const capybaraStage of capybaraStageList) for (const { dogTail, dogFur, dogLegs, dogMuzzle } of dogLooks) for (const [wi, wingPose] of wingPoseList.entries()) {
                        // A chicken shakes her tail as well as moving her wings and her head: her tail poses go with her wing poses, one for one, so each is on the canvas.
                        const tailPose = animalTailPoses[wi % animalTailPoses.length];
                        const scratchPose = animalScratchPoses[wi % animalScratchPoses.length];
                        const traits: AnimalTraits = { coat, comb, wattle, combShade: "bright", combColor: "", tail, tailPlumage: "coat", tailColor: "", chestPlumage: "coat", chestColor: "", wingPlumage: "coat", wingColor: "", headPlumage: "coat", headColor: "", hacklePlumage: "coat", hackleColor: "", saddlePlumage: "coat", saddleColor: "", legShade: "yellow", legColor: "", crest: "none", muffs: "none", legFeathers: "none", fluff: "smooth", beakShade: "orange", beakColor: "", faceShade: "none", faceColor: "", earlobe: "none", earlobeColor: "", chickenStage, ears, horns, spots: "many", spotSeed: 0, pattern: "none", patternColor: "", collar: "none", collarColor: "", tailPose, earPose: species === "dog" ? "up" : "level", eatPose, grass: "green", stage, fleece, sheepStage, wingPose, scratchPose, duckStage, dogStage, dogMarking: "none", dogMarkingColor: "", dogTail, dogFur, dogLegs, dogMuzzle, swimPose: def.swimPoses ? animalSwimPoses[wi % animalSwimPoses.length] : "none", sitPose: "none", blush: "none", capybaraStage, headItem: "none", headPose: "level", coatColor: "", woolColor: "", bodyColor: "", ...face };
                        for (const view of animalViews) {
                            for (const legPose of Object.keys(legPoses) as LegPose[]) {
                                for (const headPose of headPoses) {
                                    // A chicken sleeps with her head level: the bubble at her beak is not drawn with her head down at the ground, and the canvas has no room for that.
                                    if ((species === "chicken" || species === "duck") && face.snot !== "none" && (headPose !== "level" || eatPose !== "none")) continue;
                                    for (const group of (def.sitPoses ?? (["none"] as const)).flatMap((sitPose) => (def.headItems ?? (["none"] as const)).flatMap((headItem) => def.groups(view, legPose, { ...traits, sitPose, headItem, headPose: eatPose !== "none" ? "lowered" : headPose })))) {
                                        const move = group.name === "head" ? headMove(def, view, headPose, eatPose, traits) : { x: 0, y: 0 };
                                        for (const part of group.parts) {
                                            const e = extent(part);
                                            left = Math.min(left, e.left + move.x);
                                            top = Math.min(top, e.top + move.y);
                                            right = Math.max(right, e.right + move.x);
                                            bottom = Math.max(bottom, e.bottom + move.y);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    found = { width: right - left, height: (def.ground ?? bottom) - top, shift: { x: -left, y: -top } };
    canvases.set(species, found);
    return found;
}
const built = shadeMap<string, Raster>();
const builtGroups = shadeMap<string, { body: Raster; head: Raster }>();

/** The layers of an animal group by group, in the order the species draws them (back to front), each placed on the species' canvas, the head moved by its pose. */
function groupLayers(resolved: ResolvedAnimalConfig): { groups: { name: "body" | "head"; layers: Layer[] }[]; canvas: Canvas } {
    const def = speciesTable[resolved.species];
    const traits: AnimalTraits = { coat: resolved.coat, comb: resolved.comb, wattle: resolved.wattle, combShade: resolved.combShade, combColor: resolved.combColor, tail: resolved.tail, tailPlumage: resolved.tailPlumage, tailColor: resolved.tailColor, chestPlumage: resolved.chestPlumage, chestColor: resolved.chestColor, wingPlumage: resolved.wingPlumage, wingColor: resolved.wingColor, headPlumage: resolved.headPlumage, headColor: resolved.headColor, hacklePlumage: resolved.hacklePlumage, hackleColor: resolved.hackleColor, saddlePlumage: resolved.saddlePlumage, saddleColor: resolved.saddleColor, legShade: resolved.legShade, legColor: resolved.legColor, crest: resolved.crest, muffs: resolved.muffs, legFeathers: resolved.legFeathers, fluff: resolved.fluff, beakShade: resolved.beakShade, beakColor: resolved.beakColor, faceShade: resolved.faceShade, faceColor: resolved.faceColor, earlobe: resolved.earlobe, earlobeColor: resolved.earlobeColor, chickenStage: resolved.chickenStage, duckStage: resolved.duckStage, dogStage: resolved.dogStage, dogMarking: resolved.dogMarking, dogTail: resolved.dogTail, dogFur: resolved.dogFur, dogLegs: resolved.dogLegs, dogMuzzle: resolved.dogMuzzle, dogMarkingColor: resolved.dogMarkingColor, ears: resolved.ears, horns: resolved.horns, spots: resolved.spots, spotSeed: resolved.spotSeed, pattern: resolved.pattern, patternColor: resolved.patternColor, collar: resolved.collar, collarColor: resolved.collarColor, tailPose: resolved.tailPose, earPose: resolved.earPose, eatPose: resolved.eatPose, grass: resolved.grass, eyePose: resolved.eyePose, tonguePose: resolved.tonguePose, snot: resolved.snot, snotNostril: resolved.snotNostril, stage: resolved.stage, fleece: resolved.fleece, sheepStage: resolved.sheepStage, wingPose: resolved.wingPose, scratchPose: resolved.scratchPose, swimPose: resolved.swimPose, sitPose: resolved.sitPose, blush: resolved.blush, capybaraStage: resolved.capybaraStage, headItem: resolved.headItem, headPose: resolved.eatPose !== "none" ? "lowered" : resolved.headPose, coatColor: resolved.coatColor, woolColor: resolved.woolColor, bodyColor: resolved.bodyColor };
    const view = viewOf[resolved.headOrientation];
    const canvas = canvasOf(resolved.species);
    // Each group is placed on its own: the head is moved by the head pose, relative to the body, which stays where it is.
    const groups = def.groups(view, resolved.legPose, traits).map((group) => {
        const move = group.name === "head" ? headMove(def, view, resolved.headPose, resolved.eatPose, traits) : { x: 0, y: 0 };
        return { name: group.name, layers: group.parts.map((part) => layerOf(part, canvas.shift.x + move.x, canvas.shift.y + move.y, canvas.shift.y)) };
    });
    return { groups, canvas };
}

/**
 * Returns the (memoised) picture of an animal: every view is drawn on its species' canvas (`animalSize`, worked out from the masks), so it stands in the same
 * place as it turns and walks. It faces right by default; `headOrientation` turns it, and `legPose` takes a step (the same poses and
 * `walkCycle` as an avatar).
 */
export function buildAnimal(config: AnimalConfig = {}): Raster {
    const resolved = resolveAnimalConfig(config);
    const key = configKey(resolved);
    let raster = built.get(key);
    if (!raster) {
        const { groups, canvas } = groupLayers(resolved);
        raster = composeSprites(groups.flatMap((g) => g.layers), { x: 0, y: 0, width: canvas.width, height: canvas.height });
        if (resolved.headOrientation === "left") raster = flipped(raster);
        built.set(key, raster);
    }
    return raster;
}

/**
 * The same picture in two parts on the same canvas: the `body` (body, legs, tail, markings) and the `head` (the head with its ears, horns and face, in the pose
 * it is held in). Drawn one over the other at the same place they are the animal; drawn apart, they let something stand between them, such as a cow's
 * body behind a trough and her head and tongue over it. A species with no head to move has all of it in `body` and an empty `head`.
 */
export function buildAnimalParts(config: AnimalConfig = {}): { body: Raster; head: Raster } {
    const resolved = resolveAnimalConfig(config);
    const key = configKey(resolved);
    let parts = builtGroups.get(key);
    if (!parts) {
        const { groups, canvas } = groupLayers(resolved);
        const bounds = { x: 0, y: 0, width: canvas.width, height: canvas.height };
        const made = (name: "body" | "head") => {
            const raster = composeSprites(groups.filter((g) => g.name === name).flatMap((g) => g.layers), bounds);
            return resolved.headOrientation === "left" ? flipped(raster) : raster;
        };
        parts = { body: made("body"), head: made("head") };
        builtGroups.set(key, parts);
    }
    return parts;
}

/** The size in pixels of every picture of a species: the smallest canvas that holds all of its parts in every view and pose. */
export const animalSize = (species: AnimalSpecies): { width: number; height: number } => {
    const { width, height } = canvasOf(species);
    return { width, height };
};
