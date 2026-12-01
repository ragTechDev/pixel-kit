import { generator } from "./random";
import { resolveAnimalConfig, type AnimalConfig, type ResolvedAnimalConfig } from "./animal";
import { chickenCombs, chickenWattles, chickenTails, chickenTailPlumages, chickenChestPlumages, chickenWingPlumages, chickenHeadPlumages, chickenHacklePlumages, chickenSaddlePlumages, chickenLegShades, chickenStages, duckStages, chickenCombShades, duckPatterns, duckCollars, cowHorns, cowSpots, dogEars, animalSpecies, speciesTable, type AnimalSpecies } from "./species";
import { chickenBreeds } from "./breeds";
import { SPOT_SEEDS } from "./species/ruminant/spots";

/** The two kinds of chicken a random one is: an ordinary one or a silkie. */
const chickenKinds = ["ordinary", "silkie"] as const;

/**
 * A random animal, standing and facing right, of `species` (or of any, when left out). Every choice comes from the species' fixed tables.
 * The same `seed` always gives the same animal; leave it out for a different one each time.
 */
export function randomAnimal(species?: AnimalSpecies, seed: number = Math.floor(Math.random() * 4294967296)): ResolvedAnimalConfig {
    const next = generator(seed);
    const pick = <T,>(options: readonly T[]): T => options[Math.floor(next() * options.length)];
    const kind = species ?? pick(animalSpecies);
    // Every choice is drawn from its whole table (`coat` and `yellow` among them, so a part may keep her coat's colour). The feather and leg choices are drawn last, so a seed gives the same coat, comb, wattle, tail, ears, horns and spots as before.
    const base: AnimalConfig = { species: kind, coat: pick(speciesTable[kind].coats), comb: pick(chickenCombs), wattle: pick(chickenWattles), combShade: pick(chickenCombShades), tail: pick(chickenTails), tailPlumage: pick(chickenTailPlumages), ears: pick(dogEars), horns: pick(cowHorns), spots: pick(cowSpots), spotSeed: Math.floor(next() * SPOT_SEEDS) };
    const marks: AnimalConfig = { pattern: pick(duckPatterns), collar: pick(duckCollars) };
    const feathers: AnimalConfig = {
        chestPlumage: pick(chickenChestPlumages),
        wingPlumage: pick(chickenWingPlumages),
        headPlumage: pick(chickenHeadPlumages),
        hacklePlumage: pick(chickenHacklePlumages),
        saddlePlumage: pick(chickenSaddlePlumages)
    };
    // A chicken is a silkie or she is not, and never a bit of each: a silkie has all the parts that make one (the breed's crest, muffs, feathered legs, fluff, dark beak, face and legs, turquoise earlobes and short walnut comb)
    // and an ordinary chicken has none of them (no crest, muffs, feathered legs or fluff, an orange beak, no bare skin or earlobes, and legs that are not dark). Her coat and the colours of her feathers vary either way.
    const silkie = pick(chickenKinds) === "silkie";
    const { species: _species, coat: _coat, ...silkieParts } = chickenBreeds.silkie;
    const parts: AnimalConfig = silkie ? silkieParts : { legShade: pick(chickenLegShades.filter((shade) => shade !== "dark")) };
    const chickenStage = pick(chickenStages);
    // A chick is one colour (yellow, white, brown or black, from her coat), so a random one has none of the grown bird's coloured feathers, and her legs are not green.
    const chick: AnimalConfig = { tailPlumage: "coat", chestPlumage: "coat", wingPlumage: "coat", headPlumage: "coat", hacklePlumage: "coat", saddlePlumage: "coat" };
    const legs: AnimalConfig = parts.legShade === "green" ? { legShade: "yellow" } : {};
    const duckStage = pick(duckStages);
    return resolveAnimalConfig({ ...base, ...marks, ...feathers, ...parts, ...(chickenStage === "chick" ? { ...chick, ...legs } : {}), chickenStage, duckStage });
}
