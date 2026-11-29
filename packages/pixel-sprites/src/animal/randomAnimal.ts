import { resolveAnimalConfig, type AnimalConfig, type ResolvedAnimalConfig } from "./animal";
import { chickenCombs, cowHorns, dogEars, animalSpecies, speciesTable, type AnimalSpecies } from "./species";

/** A small generator (mulberry32): the same seed always gives the same run of numbers in [0, 1). */
function generator(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * A random animal, standing and facing right, of `species` (or of any, when left out). Every choice comes from the species' fixed tables.
 * The same `seed` always gives the same animal; leave it out for a different one each time.
 */
export function randomAnimal(species?: AnimalSpecies, seed: number = Math.floor(Math.random() * 4294967296)): ResolvedAnimalConfig {
    const next = generator(seed);
    const pick = <T,>(options: readonly T[]): T => options[Math.floor(next() * options.length)];
    const kind = species ?? pick(animalSpecies);
    const config: AnimalConfig = { species: kind, coat: pick(speciesTable[kind].coats), comb: pick(chickenCombs), ears: pick(dogEars), horns: pick(cowHorns) };
    return resolveAnimalConfig(config);
}
