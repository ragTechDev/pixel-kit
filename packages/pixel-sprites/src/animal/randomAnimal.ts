import { generator } from "./random";
import { resolveAnimalConfig, type AnimalConfig, type ResolvedAnimalConfig } from "./animal";
import { chickenCombs, chickenWattles, chickenTails, chickenTailPlumages, chickenCombShades, cowHorns, cowSpots, dogEars, animalSpecies, speciesTable, type AnimalSpecies } from "./species";
import { SPOT_SEEDS } from "./species/ruminant/spots";

/**
 * A random animal, standing and facing right, of `species` (or of any, when left out). Every choice comes from the species' fixed tables.
 * The same `seed` always gives the same animal; leave it out for a different one each time.
 */
export function randomAnimal(species?: AnimalSpecies, seed: number = Math.floor(Math.random() * 4294967296)): ResolvedAnimalConfig {
    const next = generator(seed);
    const pick = <T,>(options: readonly T[]): T => options[Math.floor(next() * options.length)];
    const kind = species ?? pick(animalSpecies);
    const config: AnimalConfig = { species: kind, coat: pick(speciesTable[kind].coats), comb: pick(chickenCombs), wattle: pick(chickenWattles), combShade: pick(chickenCombShades), tail: pick(chickenTails), tailPlumage: pick(chickenTailPlumages), ears: pick(dogEars), horns: pick(cowHorns), spots: pick(cowSpots), spotSeed: Math.floor(next() * SPOT_SEEDS) };
    return resolveAnimalConfig(config);
}
