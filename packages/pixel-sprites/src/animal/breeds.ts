import type { AnimalConfig } from "./animal";

/**
 * Ready-made chickens: the options that make a breed, set together. Spread one into a config (`buildAnimal({ ...chickenBreeds.silkie, coat: "black" })`) and change what you like;
 * each option works on its own as well.
 */
export const chickenBreeds = {
    /** A silkie: down for feathers, a puff on her head, muffs, feathered legs, a small dark walnut comb, a dark beak and face, turquoise earlobes and dark legs. */
    silkie: {
        species: "chicken",
        coat: "white",
        comb: "short",
        wattle: "short",
        combColor: "#7a2f55",
        tail: "normal",
        crest: "puff",
        muffs: "muffs",
        legFeathers: "feathered",
        fluff: "fluffy",
        beakShade: "dark",
        faceShade: "dark",
        earlobe: "turquoise",
        legShade: "dark"
    }
} as const satisfies Record<string, AnimalConfig>;
export type ChickenBreed = keyof typeof chickenBreeds;
