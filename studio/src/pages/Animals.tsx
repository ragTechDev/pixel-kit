import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { PixelImage } from "@ragtechdev/pixel-sprites/react";
import {
    animalChoices,
    animalCoats,
    animalCoatsFor,
    sheepFaces,
    type AnimalCoat,
    type HexColor,
    animalSize,
    animalSpecies,
    buildAnimal,
    animalEyePoses,
    animalStages,
    sheepStages,
    animalFleeces,
    animalGrass,
    animalNostrils,
    animalSnots,
    animalTonguePoses,
    drinkCycle,
    sleepCycle,
    chickenSleepCycle,
    animalHeadPoses,
    chickenCombs,
    chickenWattles,
    chickenTails,
    chickenCombShades,
    chickenCombColours,
    chickenTailPlumages,
    chickenChestPlumages,
    chickenWingPlumages,
    chickenHeadPlumages,
    chickenHacklePlumages,
    chickenSaddlePlumages,
    chickenLegShades,
    chickenLegColours,
    chickenCrests,
    chickenMuffs,
    chickenLegFeathers,
    chickenFluffs,
    chickenBeakShades,
    chickenFaceShades,
    chickenEarlobes,
    chickenBeakColours,
    chickenFaceColours,
    chickenEarlobeColours,
    chickenBreeds,
    duckBreeds,
    dogBreeds,
    duckPatterns,
    duckCollars,
    duckStages,
    chickenStages,
    chickenPlumage,
    cowSpots,
    cowHorns,
    defaultAnimalConfig,
    dogEars,
    dogStages,
    capybaraStages,
    dogMarkings,
    dogTails,
    dogFurs,
    dogLegLengths,
    dogMuzzles,
    randomAnimal,
    resolveAnimalConfig,
    SPOT_SEEDS,
    tilePalettes,
    toVariant,
    earCycle,
    earPerkCycle,
    peckCycle,
    scratchCycle,
    swimCycle,
    dabbleCycle,
    animalSwimPoses, animalSitPoses, animalBlushes, capybaraHeadItems,
    animalWingPoses,
    eatCycle,
    tailCycle,
    walkCycle,
    type AnimalConfig,
    type HeadOrientation,
    type ResolvedAnimalConfig
} from "@ragtechdev/pixel-sprites";
import { useMediaQuery } from "../hooks";
import { advance, pressed, resting, wingPoseOf, type WingMotion } from "../wingMotion";
import { variantOf, type Route } from "../router";
import { CodeBlock, SaveMenu, VariantBar, downloadPng, downloadSvg } from "../ui";

const STORAGE_KEY = "pixel-kit-studio:animal";
/** Turning goes round in this order, as for an avatar. */
const FACING: readonly HeadOrientation[] = ["front", "right", "back", "left"];
/** Seconds between steps of the walk. */
const STEP = 0.18;
/** Seconds between the poses of an idle tail swish. */
const SWISH_STEP = 0.5;
/** Seconds each pose of eating grass lasts: a bite, then the chews. */
const EAT_STEP = 0.3;
/** Seconds each frame of the sleep cycle (a snot bubble growing and popping) and of the drink cycle (the tongue lapping) lasts. */
const SLEEP_STEP = 0.6;
const DRINK_STEP = 0.2;
/** An ear wiggle is a burst of this many steps of this length every so many steps, which is a rest between. */
const WIGGLE_STEP = 0.12;
/** Seconds each pose of a chicken's peck lasts, and of her shaking her tail. */
const PECK_STEP = 0.18;
const SHAKE_STEP = 0.07;
const SCRATCH_STEP = 0.2;
/** Seconds each pose of a duck swimming, or dabbling, lasts. */
const SWIM_STEP = 0.35;
/** Seconds each pose of a wing flap lasts. */
const FLAP_STEP = 0.1;
const WIGGLE_STEPS = 8;
const WIGGLE_EVERY = 50;

const CHOICES = {
    comb: { title: "Comb", hint: "How tall her comb is: short, medium or tall. A chicken always has one.", options: chickenCombs },
    combShade: { title: "Comb colour", hint: "The red of her comb and wattle: bright, or pale.", options: chickenCombShades },
    tail: { title: "Tail", hint: "A normal tail, or the long arching sickle of a rooster.", options: chickenTails },
    tailPlumage: { title: "Tail colour", hint: "The colour of the rest of her, or the colour of feathers: black, green, bronze or white.", options: chickenTailPlumages },
    chestPlumage: { title: "Chest colour", hint: "The colour of the rest of her, or the colour of feathers: black, green, bronze or white.", options: chickenChestPlumages },
    wingPlumage: { title: "Wing colour", hint: "The colour of the rest of her, or the colour of feathers: black, green, bronze or white.", options: chickenWingPlumages },
    headPlumage: { title: "Head colour", hint: "Her head and neck: the colour of the rest of her, or the colour of feathers.", options: chickenHeadPlumages },
    hacklePlumage: { title: "Neck colour", hint: "The feathers of her neck, under her head: the colour of the rest of her, or the colour of feathers.", options: chickenHacklePlumages },
    saddlePlumage: { title: "Back colour", hint: "Her back, seen from the side and from behind: the colour of the rest of her, or the colour of feathers.", options: chickenSaddlePlumages },
    legShade: { title: "Leg colour", hint: "Her legs: yellow, grey, pink, green or dark.", options: chickenLegShades },
    chickenStage: { title: "Growth stage", hint: "A chick (small and downy, with no comb or wattle; yellow, white, brown or black, and a golden or grey coat is yellow), a juvenile (a young chicken, male or female) or an adult.", options: chickenStages },
    duckStage: { title: "Growth stage", hint: "A duckling (small and downy, in one colour: yellow for a white or yellow duck, and brown, black or golden for the others), a juvenile (a young duck) or an adult.", options: duckStages },
    crest: { title: "Crest", hint: "A puff of feathers on her head, as a silkie has: none, small or a full puff. It covers most of her comb.", options: chickenCrests },
    muffs: { title: "Muffs", hint: "Puffs of feathers on her cheeks and under her beak.", options: chickenMuffs },
    legFeathers: { title: "Leg feathers", hint: "Feathers down her legs, in the colour of her coat.", options: chickenLegFeathers },
    fluff: { title: "Feathers", hint: "Smooth, or fluffy: a rounder body, a fuller tail and flecks of light, like a silkie's down.", options: chickenFluffs },
    beakShade: { title: "Beak colour", hint: "Her beak: orange, or the dark slate of a silkie.", options: chickenBeakShades },
    faceShade: { title: "Face skin", hint: "Bare skin round her eyes and beak: none, dark, red or pink.", options: chickenFaceShades },
    earlobe: { title: "Earlobes", hint: "The lobes on the sides of her head: none, white, turquoise or red.", options: chickenEarlobes },
    wattle: { title: "Wattle", hint: "How long the wattle hanging under her beak is: short, medium or long. A chicken always has one.", options: chickenWattles },
    ears: { title: "Ears", hint: "Hanging, pricked up, folded over at the tip, or small and folded back (a rose ear).", options: dogEars },
    dogLegs: { title: "Legs", hint: "Normal, or short, as a corgi's or a dachshund's.", options: dogLegLengths },
    dogMuzzle: { title: "Muzzle", hint: "Medium, short and flat-faced (a pug), or long (a collie).", options: dogMuzzles },
    dogFur: { title: "Coat", hint: "Short, long (fringed), curly (bumpy) or fluffy (thick, with flecks of light).", options: dogFurs },
    dogTail: { title: "Tail", hint: "Straight, curled over the back, bobbed or plumed.", options: dogTails },
    horns: { title: "Horns", hint: "A cow with or without horns.", options: cowHorns },
    pattern: { title: "Markings", hint: "Plain, speckled (single flecks), mottled (blotches and flecks) or patched (a few big patches, as a pied duck has), in a darker tone of its coat or a colour you pick.", options: duckPatterns },
    collar: { title: "Neck ring", hint: "None, or a white ring round the neck, as a drake mallard has.", options: duckCollars },
    spots: { title: "Spots", hint: "None, a spot or two, or many spots with speckles: a light colour on a dark coat and a dark one on a light coat.", options: cowSpots },
    headItem: { title: "On its head", hint: "Nothing, or one thing on top of its head: a leaf, a sprout, a daisy, a crown of daisies, an orange, a lemon, a bush, a lotus or a mini laptop.", options: capybaraHeadItems },
    blush: { title: "Cheeks", hint: "Plain, or with a pink blush on each cheek.", options: animalBlushes },
    sitPose: { title: "Pose", hint: "On all fours, as it walks, or sitting upright on its haunches, round as a bean.", options: animalSitPoses },
    swimPose: { title: "Swimming", hint: "On the water: floating, paddling, or dabbling: tipping its head into the water, then upended with only its rump and tail showing. The legs and the lower body are under the surface.", options: animalSwimPoses },
    wingPose: { title: "Wings", hint: "Folded at her sides, or one wing turned about the shoulder: hanging loose, lowered, out or raised, as in a flap.", options: animalWingPoses },
    sheepStage: { title: "Growth", hint: "A lamb, a juvenile, an adult, or a pregnant sheep, with the line of a bulging belly.", options: sheepStages },
    fleece: { title: "Wool", hint: "Full and fluffy, grown back short after shearing, only just growing back in patches, or sheared: slim, in the colour of her skin, with her legs showing.", options: animalFleeces },
    dogMarking: { title: "Markings", hint: "Plain, tuxedo (white muzzle, chest and feet), tan points, a dark saddle, brindle stripes, a merle or a spotted coat.", options: dogMarkings },
    capybaraStage: { title: "Growth", hint: "A pup, small and round with a big head for its body, a juvenile on the way to an adult, or an adult.", options: capybaraStages },
    dogStage: { title: "Growth", hint: "A puppy, small with a big head for its body, or an adult.", options: dogStages },
    stage: { title: "Growth", hint: "A calf, a juvenile, an adult, or a mother, heavy with a calf and with an udder.", options: animalStages },
    eyePose: { title: "Eyes", hint: "Open, or closed in a line, as in a blink or a sleep.", options: animalEyePoses },
    tonguePose: { title: "Tongue", hint: "In, or out under the muzzle.", options: animalTonguePoses },
    snot: { title: "Snot bubble", hint: "None, small, or large, about to pop.", options: animalSnots },
    snotNostril: { title: "Bubble at", hint: "Which nostril the bubble is at.", options: animalNostrils },
    grass: { title: "Grass", hint: "What she eats when you press Eat grass: fresh green, bright spring lime, olive, or dry hay.", options: Object.keys(animalGrass) as (keyof typeof animalGrass)[] },
    headPose: { title: "Head", hint: "The head moves on its own: level, raised, or lowered to graze.", options: animalHeadPoses }
} as const;

/** The custom colours a species can have (`animalChoices` says which), with the fixed colour each replaces, to start the colour picker at. */
const COLOURS = {
    coatColor: { title: "Colour", hint: "Her coat. Her spots keep their colour.", fixed: (look: ResolvedAnimalConfig) => animalCoats[look.coat as AnimalCoat].base },
    woolColor: { title: "Wool", hint: "Her fleece, the patches of it growing back and the puff on her head.", fixed: (look: ResolvedAnimalConfig) => animalCoats[look.coat as AnimalCoat].base },
    bodyColor: { title: "Body", hint: "Her face, ears and legs, and her skin when she is sheared.", fixed: (look: ResolvedAnimalConfig) => sheepFaces[look.coat as keyof typeof sheepFaces].base },
    combColor: { title: "Comb", hint: "Her comb and wattle, in place of the red they have.", fixed: (look: ResolvedAnimalConfig) => chickenCombColours[look.combShade].base },
    tailColor: { title: "Tail", hint: "Her tail feathers, in place of the colour they have from her coat or her tail colour.", fixed: (look: ResolvedAnimalConfig) => (look.tailPlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.tailPlumage].base) },
    chestColor: { title: "Chest", hint: "Her chest, in place of the colour it has from her coat or her chest colour.", fixed: (look: ResolvedAnimalConfig) => (look.chestPlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.chestPlumage].base) },
    wingColor: { title: "Wings", hint: "Her wings, in place of the colour they have from her coat or her wing colour.", fixed: (look: ResolvedAnimalConfig) => (look.wingPlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.wingPlumage].base) },
    headColor: { title: "Head", hint: "Her head and neck, in place of the colour they have from her coat or her head colour.", fixed: (look: ResolvedAnimalConfig) => (look.headPlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.headPlumage].base) },
    hackleColor: { title: "Neck", hint: "The feathers of her neck, in place of the colour they have from her coat or her neck colour.", fixed: (look: ResolvedAnimalConfig) => (look.hacklePlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.hacklePlumage].base) },
    saddleColor: { title: "Back", hint: "Her back, in place of the colour it has from her coat or her back colour.", fixed: (look: ResolvedAnimalConfig) => (look.saddlePlumage === "coat" ? animalCoats[look.coat as AnimalCoat].base : chickenPlumage[look.saddlePlumage].base) },
    dogMarkingColor: { title: "Markings", hint: "The markings, in place of the colour they have.", fixed: (look: ResolvedAnimalConfig) => (look.dogMarking === "tuxedo" ? animalCoats.white : look.dogMarking === "points" ? animalCoats.tan : look.dogMarking === "brindle" ? animalCoats[look.coat as AnimalCoat] : animalCoats.black).base },
    patternColor: { title: "Markings", hint: "The flecks, blotches or patches, in place of the dark tone of its coat.", fixed: (look: ResolvedAnimalConfig) => animalCoats[look.coat as AnimalCoat].outline },
    collarColor: { title: "Neck ring", hint: "The ring, in place of white.", fixed: () => animalCoats.white.base },
    legColor: { title: "Legs", hint: "Her legs, in place of the colour they have from her leg colour.", fixed: (look: ResolvedAnimalConfig) => chickenLegColours[look.legShade] },
    beakColor: { title: "Beak", hint: "Her beak, in place of the colour it has from her beak colour.", fixed: (look: ResolvedAnimalConfig) => chickenBeakColours[look.beakShade] },
    faceColor: { title: "Face", hint: "The bare skin of her face, in place of the colour it has from her face skin.", fixed: (look: ResolvedAnimalConfig) => chickenFaceColours[look.faceShade === "none" ? "dark" : look.faceShade] },
    earlobeColor: { title: "Earlobes", hint: "Her earlobes, in place of the colour they have from her earlobes choice.", fixed: (look: ResolvedAnimalConfig) => chickenEarlobeColours[look.earlobe === "none" ? "turquoise" : look.earlobe] }
} as const;
type ColourField = keyof typeof COLOURS;

/** The ready-made breeds, for the species that have them. */
const BREEDS: Partial<Record<string, Record<string, AnimalConfig>>> = { duck: duckBreeds, dog: dogBreeds };

/** The ready-made duck or dog a look is, if it is exactly one (every choice the breed sets is the same), and nothing once anything has been changed. */
function breedOf(look: ResolvedAnimalConfig): string | undefined {
    const same = (breed: AnimalConfig) => {
        const resolved = resolveAnimalConfig(breed);
        return (Object.keys(resolved) as (keyof ResolvedAnimalConfig)[]).every((k) => k === "headOrientation" || k === "legPose" || resolved[k] === look[k]);
    };
    const breeds = BREEDS[look.species];
    return breeds && Object.keys(breeds).find((name) => same(breeds[name]));
}

function loadLook(): AnimalConfig {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        // resolveAnimalConfig drops anything that is not in the fixed lists.
        if (saved) return resolveAnimalConfig(JSON.parse(saved));
    } catch {
        // No storage (private window, blocked): start from the default.
    }
    return {};
}

function Options<T extends string>({ title, hint, options, value, make, onPick, extra }: { title: string; hint?: string; extra?: ReactNode; options: readonly T[]; value: T; make: (option: T) => ReturnType<typeof buildAnimal>; onPick: (option: T) => void }) {
    return (
        <div className="opt-section">
            <div className="h opt-title">{title}</div>
            {hint && <p className="muted opt-note">{hint}</p>}
            <div className="opt-grid">
                {options.map((o) => (
                    <button key={o} className="opt" aria-pressed={value === o} onClick={() => onPick(o)}>
                        <span className="opt-art" aria-hidden><PixelImage raster={make(o)} pixelSize={3} /></span>
                        <span>{o}</span>
                    </button>
                ))}
                {extra}
            </div>
        </div>
    );
}

/** The options a custom colour sits beside: the colour field goes with the row whose colours it replaces. */
const BESIDE: Partial<Record<keyof typeof CHOICES | "coat", readonly ColourField[]>> = {
    coat: ["coatColor", "woolColor", "bodyColor"],
    combShade: ["combColor"],
    dogMarking: ["dogMarkingColor"],
    tailPlumage: ["tailColor"],
    chestPlumage: ["chestColor"],
    wingPlumage: ["wingColor"],
    headPlumage: ["headColor"],
    hacklePlumage: ["hackleColor"],
    saddlePlumage: ["saddleColor"],
    legShade: ["legColor"],
    beakShade: ["beakColor"],
    faceShade: ["faceColor"],
    earlobe: ["earlobeColor"]
};

/** What a chick does not have, or does not change: a comb and wattle, a crest, muffs, leg feathers, earlobes, the colours of feathers of a grown bird and a sickle tail. */
const CHICK_IGNORES = new Set<string>(["comb", "wattle", "combShade", "tail", "tailPlumage", "chestPlumage", "wingPlumage", "headPlumage", "hacklePlumage", "saddlePlumage", "crest", "muffs", "legFeathers", "fluff", "earlobe"]);

export function AnimalsPage({ route }: { route: Route }) {
    const [cfg, setCfg] = useState<AnimalConfig>(loadLook);
    const [walking, setWalking] = useState(false);
    const [step, setStep] = useState(0);
    const [idleStep, setIdleStep] = useState(0);
    const [earTick, setEarTick] = useState(0);
    // The button keeps the ears wiggling; without it they wiggle in a short burst every so often.
    const [wiggling, setWiggling] = useState(false);
    // A dog can perk one ear at a time instead of both together.
    const [perkingOne, setPerkingOne] = useState(false);
    // A chicken flapping her wings: the button opens them from rest, flaps them round and round, and when it is pressed again she finishes the flap and folds them.
    const [wings, setWings] = useState<WingMotion>(resting);
    // A chicken pecking (her head raised, lowered, level) and shaking her tail: each button plays its cycle round and round.
    const [pecking, setPecking] = useState(false);
    const [peckStep, setPeckStep] = useState(0);
    const [shaking, setShaking] = useState(false);
    const [shakeStep, setShakeStep] = useState(0);
    const [scratching, setScratching] = useState(false);
    const [swimming, setSwimming] = useState<"swim" | "dabble" | null>(null);
    const [swimStep, setSwimStep] = useState(0);
    const [scratchStep, setScratchStep] = useState(0);
    // Eating plays the bite and the chews round and round; the cow lowers her head to it.
    const [eating, setEating] = useState(false);
    const [eatStep, setEatStep] = useState(0);
    // Sleeping (eyes shut, a snot bubble growing and popping) and drinking (head down, eyes shut, the tongue lapping) play their cycles round and round.
    const [sleeping, setSleeping] = useState(false);
    const [sleepStep, setSleepStep] = useState(0);
    const [drinking, setDrinking] = useState(false);
    const [drinkStep, setDrinkStep] = useState(0);
    const phone = useMediaQuery("(max-width: 720px)");

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        } catch {
            // Not remembered.
        }
    }, [cfg]);

    // The walk plays the same four poses as an avatar's.
    useEffect(() => {
        if (!walking) return;
        const id = setInterval(() => setStep((s) => (s + 1) % walkCycle.length), STEP * 1000);
        return () => clearInterval(id);
    }, [walking]);

    useEffect(() => {
        if (!eating) return;
        const id = setInterval(() => setEatStep((s) => (s + 1) % eatCycle.length), EAT_STEP * 1000);
        return () => clearInterval(id);
    }, [eating]);

    useEffect(() => {
        if (!sleeping) return;
        const id = setInterval(() => setSleepStep((s) => (s + 1) % sleepCycle.length), SLEEP_STEP * 1000);
        return () => clearInterval(id);
    }, [sleeping]);
    useEffect(() => {
        if (!drinking) return;
        const id = setInterval(() => setDrinkStep((s) => (s + 1) % drinkCycle.length), DRINK_STEP * 1000);
        return () => clearInterval(id);
    }, [drinking]);

    useEffect(() => {
        if (wings.phase === "rest") return;
        const id = setInterval(() => setWings(advance), FLAP_STEP * 1000);
        return () => clearInterval(id);
    }, [wings.phase === "rest"]);

    useEffect(() => {
        if (!pecking) return;
        const id = setInterval(() => setPeckStep((s) => (s + 1) % peckCycle.length), PECK_STEP * 1000);
        return () => clearInterval(id);
    }, [pecking]);
    useEffect(() => {
        if (!shaking) return;
        const id = setInterval(() => setShakeStep((s) => (s + 1) % tailCycle.length), SHAKE_STEP * 1000);
        return () => clearInterval(id);
    }, [shaking]);

    useEffect(() => {
        if (!scratching) return;
        const id = setInterval(() => setScratchStep((s) => (s + 1) % scratchCycle.length), SCRATCH_STEP * 1000);
        return () => clearInterval(id);
    }, [scratching]);

    // Now and then a cow wiggles her ears (a burst, then a rest). The other species have no ear pose, so nothing changes for them.
    useEffect(() => {
        const id = setInterval(() => setEarTick((n) => (n + 1) % WIGGLE_EVERY), WIGGLE_STEP * 1000);
        return () => clearInterval(id);
    }, []);

    // Standing still, a cow's tail swishes slowly (the other species have no tail pose, so nothing changes for them).
    useEffect(() => {
        if (walking) return;
        const id = setInterval(() => setIdleStep((s) => (s + 1) % tailCycle.length), SWISH_STEP * 1000);
        return () => clearInterval(id);
    }, [walking]);

    const look = resolveAnimalConfig(cfg);
    // The cow and the sheep graze, doze, drink and wiggle their ears: they have the buttons for it. A dog does all of them but graze.
    const grazer = look.species === "cow" || look.species === "sheep";
    const dozer = grazer || look.species === "dog";
    const earMoves = look.species === "dog" && perkingOne ? earPerkCycle : earCycle;
    const earPose = wiggling || perkingOne || earTick < WIGGLE_STEPS ? earMoves[earTick % earMoves.length] : "level";
    const wingPose = wingPoseOf(wings);
    // A chicken pecking raises and lowers her head, and shaking her tail she wags it; a standing chicken holds her tail still (the other species swish theirs slowly).
    const isBird = look.species === "chicken" || look.species === "duck";
    useEffect(() => {
        if (!swimming) return;
        const cycle = swimming === "swim" ? swimCycle : dabbleCycle;
        const id = setInterval(() => setSwimStep((s) => (s + 1) % cycle.length), SWIM_STEP * 1000);
        return () => clearInterval(id);
    }, [swimming]);

    const chickenMoves = isBird ? { ...(pecking ? { headPose: peckCycle[peckStep] } : {}), ...(shaking ? { tailPose: tailCycle[shakeStep] } : {}), ...(scratching ? { scratchPose: scratchCycle[scratchStep] } : {}), ...(swimming && look.species === "duck" ? { swimPose: (swimming === "swim" ? swimCycle : dabbleCycle)[swimStep % (swimming === "swim" ? swimCycle : dabbleCycle).length] } : {}) } : {};
    const eatPose = eating && !walking ? eatCycle[eatStep] : "none";
    // A cow blinks every couple of seconds, and is not eating, sleeping or drinking when she does.
    const blinking = earTick % 25 === 10;
    const shownLook: ResolvedAnimalConfig = walking
        ? { ...look, legPose: walkCycle[step], earPose, ...(wingPose ? { wingPose } : {}), ...chickenMoves, ...(blinking ? { eyePose: "closed" as const } : {}) }
        : {
              ...look,
              tailPose: isBird || sleeping ? "level" : tailCycle[idleStep],
              earPose: sleeping ? "level" : earPose,
              eatPose,
              ...(wingPose ? { wingPose } : {}),
              ...(sleeping ? {} : chickenMoves),
              ...(blinking ? { eyePose: "closed" as const } : {}),
              ...(sleeping ? (isBird ? chickenSleepCycle : sleepCycle)[sleepStep] : drinking ? drinkCycle[drinkStep] : {})
          };
    const variant = variantOf(route);
    const raster = toVariant(buildAnimal(shownLook), variant);
    const { width, height } = animalSize(look.species);
    // One zoom for every species, fitted to the biggest of them as it is drawn (the size and colour choices change that), so a chicken looks as
    // small beside the cow here as it is, and the scene of a phone, which is shorter, always holds it.
    const biggest = Math.max(...animalSpecies.map((s) => {
        const r = toVariant(buildAnimal({ species: s }), variant);
        return Math.max(r.width, r.height);
    }));
    const px = Math.max(1, Math.floor((phone ? 150 : 230) / biggest));
    const choose = <K extends keyof AnimalConfig>(field: K, value: AnimalConfig[K]) => setCfg((prev) => ({ ...resolveAnimalConfig(prev), [field]: value }));
    // Changing species keeps what carries over (the way it faces) and lets the rest fall back.
    const pickSpecies = (species: ResolvedAnimalConfig["species"]) => setCfg((prev) => ({ headOrientation: resolveAnimalConfig(prev).headOrientation, species }));
    // The turn arrows go round the four ways an animal can face.
    const facing = FACING.indexOf(look.headOrientation);
    const turn = (by: number) => setCfg((prev) => ({ ...resolveAnimalConfig(prev), headOrientation: FACING[(Math.max(0, facing) + by + FACING.length) % FACING.length] }));
    const own = animalChoices[look.species] as readonly (keyof typeof CHOICES)[];
    const colourFields = (Object.keys(COLOURS) as ColourField[]).filter((field) => (animalChoices[look.species] as readonly string[]).includes(field));
    // A custom colour is shown beside the options it replaces; any that has no row of its own would be listed on its own.
    const placed = new Set<ColourField>(Object.values(BESIDE).flat());
    const loose = colourFields.filter((field) => !placed.has(field));
    const pickers = (key: keyof typeof BESIDE) => {
        const fields = (BESIDE[key] ?? []).filter((field) => colourFields.includes(field));
        return fields.length > 0 ? fields.map((field) => tile(field)) : null;
    };
    // A custom colour is a tile in the same row as the options it replaces, the size of one of them.
    const tile = (field: ColourField) => (
        <div key={field} className="opt opt-custom" title={COLOURS[field].hint}>
            <label className="opt-art swatch-custom" aria-pressed={!!look[field]} style={{ background: look[field] || "conic-gradient(#e24d4d, #e8c557, #5e9a55, #3e9c9a, #4a6fa5, #8a63b0, #e24d4d)" }}>
                <input type="color" aria-label={`Custom ${COLOURS[field].title.toLowerCase()} colour`} value={look[field] || COLOURS[field].fixed(look)}
                    onChange={(e) => choose(field, e.target.value.toLowerCase() as HexColor)} />
            </label>
            <span>Custom{look[field] ? ` ${look[field]}` : ""}</span>
            {look[field] && <button className="opt-clear" aria-label={`Clear custom ${COLOURS[field].title.toLowerCase()} colour`} onClick={() => choose(field, "")}>×</button>}
        </div>
    );
    const swatches = (fields: readonly ColourField[]) => (
        <div className="swatches">
            {fields.map((field) => (
                <div key={field} className="swatch-item" title={COLOURS[field].hint}>
                    <label className="swatch swatch-custom" aria-pressed={!!look[field]} style={{ background: look[field] || "conic-gradient(#e24d4d, #e8c557, #5e9a55, #3e9c9a, #4a6fa5, #8a63b0, #e24d4d)" }}>
                        <input type="color" aria-label={`Custom ${COLOURS[field].title.toLowerCase()} colour`} value={look[field] || COLOURS[field].fixed(look)}
                            onChange={(e) => choose(field, e.target.value.toLowerCase() as HexColor)} />
                    </label>
                    <span className="swatch-name">Custom {COLOURS[field].title.toLowerCase()}</span>
                    {look[field] && <button className="btn" onClick={() => choose(field, "")}>Clear</button>}
                </div>
            ))}
        </div>
    );

    const changed = (Object.keys(defaultAnimalConfig) as (keyof ResolvedAnimalConfig)[])
        .filter((k) => k === "species" || k === "coat" || own.includes(k as keyof typeof CHOICES) || k === "headOrientation")
        .filter((k) => !(look.species === "chicken" && look.chickenStage === "chick" && CHICK_IGNORES.has(k)))
        .filter((k) => k === "species" || look[k] !== (k === "coat" ? animalCoatsFor(look.species)[0] : defaultAnimalConfig[k]));
    const props = changed.map((k) => (typeof look[k] === "number" ? `${k}={${look[k]}}` : `${k}="${look[k]}"`)).join(" ");

    return (
        <div className="stack">
            <p className="muted" style={{ maxWidth: 720 }}>
                Animals are drawn like avatars: from fixed masks and fixed colours, from the front, the side and the back, with the same walk poses. Each species has its own coats and choices. Your animal is saved in this browser.
            </p>
            <VariantBar route={route} native={{ width, height }} sizeLabel="Pixels" />

            <div className="creator">
                <div className="stage-col">
                    <section className="panel stage-card" aria-label="Your animal">
                        <div className="scene" style={{ "--sky": tilePalettes.summer.sky, "--grass": tilePalettes.summer.grass } as CSSProperties}>
                            <div className="scene-avatar">
                                <PixelImage raster={raster} pixelSize={px} title={`Your ${look.species}`} />
                            </div>
                            <div className="scene-shadow" />
                            <button className="btn turn turn-left" onClick={() => turn(-1)} aria-label="Turn left">◀</button>
                            <button className="btn turn turn-right" onClick={() => turn(1)} aria-label="Turn right">▶</button>
                            <span className="scene-label">Facing {look.headOrientation}{walking ? `, ${shownLook.legPose}` : ""}{wiggling && dozer ? (look.headOrientation === "back" && look.species !== "dog" ? ", ears hidden from behind" : look.species === "dog" ? ", perking ears" : ", wiggling ears") : ""}</span>
                        </div>
                    </section>
                    <div className="stage-actions">
                        <button className="btn primary" onClick={() => { setCfg((prev) => ({ ...randomAnimal(look.species), headOrientation: resolveAnimalConfig(prev).headOrientation })); }}>Random</button>
                        {look.species === "chicken" && <button className="btn" onClick={() => setCfg((prev) => ({ ...chickenBreeds.silkie, headOrientation: resolveAnimalConfig(prev).headOrientation }))}>Silkie</button>}
                        <button className="btn" aria-pressed={walking} onClick={() => { setStep(0); setWalking((w) => !w); setSleeping(false); setDrinking(false); }}>{walking ? "Stop walking" : "Walk"}</button>
                        {(grazer || look.species === "duck") && <button className="btn" aria-pressed={eating} onClick={() => { setEatStep(0); setEating((e) => !e); setSleeping(false); setDrinking(false); }}>{eating ? "Stop eating" : "Eat grass"}</button>}
                        {(dozer || isBird) && <button className="btn" aria-pressed={sleeping} onClick={() => { setSleepStep(0); setSleeping((s) => !s); setDrinking(false); setEating(false); setWalking(false); }}>{sleeping ? "Wake up" : "Sleep"}</button>}
                        {dozer && <button className="btn" aria-pressed={drinking} onClick={() => { setDrinkStep(0); setDrinking((d) => !d); setSleeping(false); setEating(false); setWalking(false); }}>{drinking ? "Stop drinking" : "Drink water"}</button>}
                        {isBird && <button className="btn" aria-pressed={wings.phase === "opening" || wings.phase === "flapping" || wings.phase === "finishing"} onClick={() => setWings(pressed)}>{wings.phase === "opening" || wings.phase === "flapping" || wings.phase === "finishing" ? "Stop flapping" : "Flap wings"}</button>}
                        {isBird && <button className="btn" aria-pressed={pecking} onClick={() => { setPeckStep(0); setPecking((p) => !p); }}>{pecking ? "Stop pecking" : "Peck"}</button>}
                        {isBird && <button className="btn" aria-pressed={shaking} onClick={() => { setShakeStep(0); setShaking((p) => !p); }}>{shaking ? "Stop shaking" : "Shake tail"}</button>}
                        {isBird && <button className="btn" aria-pressed={scratching} onClick={() => { setScratchStep(0); setScratching((p) => !p); }}>{scratching ? "Stop scratching" : "Scratch"}</button>}
                        {look.species === "duck" && <button className="btn" aria-pressed={swimming === "swim"} onClick={() => { setSwimStep(0); setSwimming((p) => (p === "swim" ? null : "swim")); }}>{swimming === "swim" ? "Stop swimming" : "Swim"}</button>}
                        {look.species === "duck" && <button className="btn" aria-pressed={swimming === "dabble"} onClick={() => { setSwimStep(0); setSwimming((p) => (p === "dabble" ? null : "dabble")); }}>{swimming === "dabble" ? "Stop dabbling" : "Dabble"}</button>}
                        {look.species === "dog" && <button className="btn" aria-pressed={perkingOne} onClick={() => { setPerkingOne((p) => !p); setWiggling(false); }}>{perkingOne ? "Stop perking" : "Perk one ear"}</button>}
                        {dozer && <button className="btn" aria-pressed={wiggling} onClick={() => { setWiggling((w) => !w); setPerkingOne(false); }}>{look.species === "dog" ? (wiggling ? "Stop perking" : "Perk both ears") : wiggling ? "Stop wiggling" : "Wiggle ears"}</button>}
                        <button className="btn" onClick={() => setCfg({})}>Reset</button>
                        <SaveMenu onPng={() => downloadPng(look.species, raster, 4)} onSvg={() => downloadSvg(look.species, raster, 4)} />
                    </div>
                </div>

                <section className="panel dressing" aria-label="Customise">
                    <Options title="Species" options={animalSpecies} value={look.species} make={(species) => buildAnimal({ species })} onPick={pickSpecies} />
                    <Options title="Coat" hint="Each species has its own colours." options={animalCoatsFor(look.species)} value={look.coat} make={(coat) => buildAnimal({ ...look, coat, coatColor: "", woolColor: "", bodyColor: "", tailColor: "", chestColor: "", wingColor: "", headColor: "", hackleColor: "", saddleColor: "", legColor: "", beakColor: "", faceColor: "", earlobeColor: "", combColor: "", headOrientation: "right" })} extra={pickers("coat")} onPick={(coat) => setCfg((prev) => ({ ...resolveAnimalConfig(prev), coat, coatColor: "", woolColor: "", bodyColor: "", tailColor: "", chestColor: "", wingColor: "", headColor: "", hackleColor: "", saddleColor: "", legColor: "", beakColor: "", faceColor: "", earlobeColor: "" }))} />
                    {BREEDS[look.species] && (
                        <Options<string> title="Breed" hint="A ready-made look: pick one, then change anything you like below." options={Object.keys(BREEDS[look.species]!)} value={breedOf(look) ?? ""}
                            make={(breed) => buildAnimal({ ...BREEDS[look.species]![breed], headOrientation: "right" })}
                            onPick={(breed) => setCfg((prev) => ({ ...BREEDS[look.species]![breed], headOrientation: resolveAnimalConfig(prev).headOrientation }))} />
                    )}
                    {loose.length > 0 && (
                        <div className="opt-section">
                            <div className="h opt-title">Custom colour</div>
                            <p className="muted opt-note">Pick any colour; the other tones are shaded from it. It is in the code below as a hex colour.</p>
                            {swatches(loose)}
                        </div>
                    )}
                    {own.filter((field) => field in CHOICES && !(look.species === "chicken" && look.chickenStage === "chick" && CHICK_IGNORES.has(field))).map((field) => (
                        <div key={field}>
                            <Options title={CHOICES[field].title} hint={CHOICES[field].hint} options={CHOICES[field].options as readonly string[]} value={look[field]}
                                extra={pickers(field)} make={(option) => buildAnimal({ ...look, [field]: option, ...(field === "grass" ? { eatPose: "reach" as const } : {}), headOrientation: "right" })} onPick={(option) => choose(field, option as never)} />
                            {/* Where the spots fall comes from a seed: a new one is a new pattern, so every cow can be told apart. */}
                            {(field === "spots" ? look.spots !== "none" : field === "pattern" ? look.pattern !== "none" : field === "dogMarking" && (look.dogMarking === "merle" || look.dogMarking === "spotted")) && (
                                <button className="btn" style={{ marginTop: 8 }} onClick={() => choose("spotSeed", Math.floor(Math.random() * SPOT_SEEDS))}>{field === "pattern" || field === "dogMarking" ? "New markings" : "New spots"} (pattern {look.spotSeed})</button>
                            )}
                        </div>
                    ))}
                </section>
            </div>

            <div className="panel stack">
                <span className="h">Code</span>
                <CodeBlock code={`import { Animal } from "@ragtechdev/pixel-sprites/react";\n\n<Animal ${props} pixelSize={4} />`} />
                <p className="muted">Without React, <code>buildAnimal(config)</code> returns the picture, and <code>randomAnimal("{look.species}")</code> a random one. For a walk, step <code>legPose</code> through <code>walkCycle</code>, as for an avatar.</p>
            </div>
        </div>
    );
}
