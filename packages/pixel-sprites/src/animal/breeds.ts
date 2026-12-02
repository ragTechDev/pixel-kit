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

/**
 * Ready-made dogs: the options that make a breed, set together, as for `chickenBreeds` and `duckBreeds`. Spread one into a config (`buildAnimal({ ...dogBreeds.corgi, headOrientation: "front" })`) and change
 * what you like; each option works on its own as well. They are looks, drawn to the kit's fixed art: a colour, markings, ears, tail, coat, legs and muzzle that read as the breed, not exact copies.
 */
export const dogBreeds = {
    /** A Labrador: a pale yellow, with floppy ears, a straight tail and a short coat. */
    labrador: { species: "dog", coat: "fawn", ears: "floppy", dogTail: "straight", dogFur: "short" },
    /** A golden retriever: golden, with floppy ears and a long coat and a plumed tail. */
    goldenRetriever: { species: "dog", coat: "golden", ears: "floppy", dogTail: "plumed", dogFur: "long" },
    /** A German shepherd: golden with a dark saddle and muzzle, pointed ears, a plumed tail and a long muzzle. */
    germanShepherd: { species: "dog", coat: "golden", dogMarking: "saddle", ears: "pointed", dogTail: "plumed", dogFur: "long", dogMuzzle: "long" },
    /** A husky: grey with a white muzzle, chest and feet, pointed ears, a curled tail and a thick coat. */
    husky: { species: "dog", coat: "grey", dogMarking: "tuxedo", ears: "pointed", dogTail: "curled", dogFur: "fluffy" },
    /** A corgi: golden with white on its muzzle, chest and feet, pointed ears, a bobbed tail and short legs. */
    corgi: { species: "dog", coat: "golden", dogMarking: "tuxedo", ears: "pointed", dogTail: "bobbed", dogLegs: "short" },
    /** A dachshund: chocolate brown, with floppy ears, short legs and a long muzzle. */
    dachshund: { species: "dog", coat: "chocolate", ears: "floppy", dogLegs: "short", dogMuzzle: "long" },
    /** A poodle: cream, curly, with floppy ears, a long muzzle and a plumed tail. */
    poodle: { species: "dog", coat: "cream", ears: "floppy", dogTail: "plumed", dogFur: "curly", dogMuzzle: "long" },
    /** A pug: fawn, with small folded-back ears, a curled tail and a flat face. */
    pug: { species: "dog", coat: "fawn", ears: "rose", dogTail: "curled", dogMuzzle: "short" },
    /** A bulldog: fawn with white, with small folded-back ears, a bobbed tail, a flat face and short legs. */
    bulldog: { species: "dog", coat: "fawn", dogMarking: "tuxedo", ears: "rose", dogTail: "bobbed", dogMuzzle: "short", dogLegs: "short" },
    /** A dalmatian: white with black spots and floppy ears. */
    dalmatian: { species: "dog", coat: "white", dogMarking: "spotted", spotSeed: 5, ears: "floppy" },
    /** A border collie: black with white, folded ears, a plumed tail, a long coat and a long muzzle. */
    borderCollie: { species: "dog", coat: "black", dogMarking: "tuxedo", ears: "folded", dogTail: "plumed", dogFur: "long", dogMuzzle: "long" },
    /** A beagle: brown with white, floppy ears and a straight tail. */
    beagle: { species: "dog", coat: "brown", dogMarking: "tuxedo", ears: "floppy", dogTail: "straight" },
    /** A shiba inu: ginger with a white muzzle, chest and feet, pointed ears and a curled tail. */
    shibaInu: { species: "dog", coat: "ginger", dogMarking: "tuxedo", ears: "pointed", dogTail: "curled" },
    /** A rottweiler: black with tan points, floppy ears and a bobbed tail. */
    rottweiler: { species: "dog", coat: "black", dogMarking: "points", ears: "floppy", dogTail: "bobbed" },
    /** A doberman: black with tan points, folded ears, a bobbed tail and a long muzzle. */
    doberman: { species: "dog", coat: "black", dogMarking: "points", ears: "folded", dogTail: "bobbed", dogMuzzle: "long" },
    /** A greyhound: grey, with small folded-back ears and a long muzzle. */
    greyhound: { species: "dog", coat: "grey", ears: "rose", dogMuzzle: "long" },
    /** An Australian shepherd: a blue merle, with folded ears, a bobbed tail, a long coat and a long muzzle. */
    australianShepherd: { species: "dog", coat: "blue", dogMarking: "merle", spotSeed: 3, ears: "folded", dogTail: "bobbed", dogFur: "long", dogMuzzle: "long" }
} as const satisfies Record<string, AnimalConfig>;
export type DogBreed = keyof typeof dogBreeds;
