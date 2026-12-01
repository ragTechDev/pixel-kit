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

/**
 * Ready-made ducks: the options that make a breed or a look, set together, as for `chickenBreeds`. Spread one into a config (`buildAnimal({ ...duckBreeds.mallardDrake, headOrientation: "front" })`) and change what you like.
 */
export const duckBreeds = {
    /** A Pekin: all white, with an orange bill and orange legs. */
    pekin: { species: "duck", coat: "white", pattern: "none", collar: "none" },
    /** A drake mallard: a green head, a white ring, a chestnut chest, a grey body, a black tail and a yellow bill. */
    mallardDrake: { species: "duck", coat: "grey", headPlumage: "green", collar: "ring", chestColor: "#7a4a2e", tailPlumage: "black", beakColor: "#d9c64a", pattern: "speckled", spotSeed: 3 },
    /** A hen mallard: a mottled tan and brown, with an orange bill. */
    mallardHen: { species: "duck", coat: "tan", pattern: "mottled", patternColor: "#5a4126", spotSeed: 11, wingColor: "#8a5a36" },
    /** A Muscovy: black and white in patches, with dark legs. */
    muscovy: { species: "duck", coat: "white", pattern: "patched", patternColor: "#26262e", spotSeed: 7, legShade: "dark" },
    /** A Cayuga: black, with a green sheen on its head and a dark bill and legs. */
    cayuga: { species: "duck", coat: "black", headPlumage: "green", beakShade: "dark", legShade: "dark" },
    /** A Khaki Campbell: a plain khaki, with a darker head and a dark bill. */
    khakiCampbell: { species: "duck", coat: "tan", headColor: "#6e5a3a", beakShade: "dark" }
} as const satisfies Record<string, AnimalConfig>;
export type DuckBreed = keyof typeof duckBreeds;
