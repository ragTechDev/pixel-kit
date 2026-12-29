import type { Ramp } from "../core/sprite";

/** Fixed coat and plumage colours. A species lists which of them it can have. */
export const animalCoats = {
    white: { outline: "#6F6A62", base: "#F4F0E6", shadow: "#D6CFBF", highlight: "#FFFFFF" },
    cream: { outline: "#7A6440", base: "#EBD9AE", shadow: "#CDB78A", highlight: "#F8EFD2" },
    yellow: { outline: "#7A5E10", base: "#F4D45A", shadow: "#D6B53C", highlight: "#FAE792" },
    golden: { outline: "#6E4A18", base: "#DFA64A", shadow: "#BC8532", highlight: "#F2C97E" },
    red: { outline: "#4E1D12", base: "#A83C24", shadow: "#82301C", highlight: "#CC6A4A" },
    tan: { outline: "#5A4126", base: "#C9A272", shadow: "#A9824F", highlight: "#E0C298" },
    ginger: { outline: "#5E2C12", base: "#C8682C", shadow: "#A04F1E", highlight: "#E49456" },
    sienna: { outline: "#2E2016", base: "#A07E5C", shadow: "#7C5B43", highlight: "#BC9C78" },
    brown: { outline: "#3B2314", base: "#8A5A36", shadow: "#6A4226", highlight: "#A97C56" },
    chocolate: { outline: "#24120C", base: "#5A3320", shadow: "#42261A", highlight: "#7C4F36" },
    fawn: { outline: "#6A4E30", base: "#D9B07A", shadow: "#B88F5A", highlight: "#ECCFA0" },
    blue: { outline: "#2E3A4A", base: "#7C8CA2", shadow: "#5F6F86", highlight: "#A3B1C4" },
    black: { outline: "#0F0F14", base: "#3A3A44", shadow: "#26262E", highlight: "#5A5A68" },
    grey: { outline: "#40475A", base: "#A3ABBA", shadow: "#828B9E", highlight: "#C6CCD8" }
} as const satisfies Record<string, Ramp>;
export type AnimalCoat = keyof typeof animalCoats;

/**
 * The colours of a sheep's face, ears and legs, and of her bare skin when she is sheared, for each of her coats: a plainer shade than the wool, so her face shows. They are fixed
 * ramps from \`animalCoats\`, as the wool is.
 */
export const sheepFaces = { white: animalCoats.tan, cream: animalCoats.tan, grey: animalCoats.brown, brown: animalCoats.tan, black: animalCoats.grey } as const satisfies Partial<Record<AnimalCoat, Ramp>>;
export const sheepSkins = { white: animalCoats.cream, cream: animalCoats.tan, grey: animalCoats.white, brown: animalCoats.tan, black: animalCoats.grey } as const satisfies Partial<Record<AnimalCoat, Ramp>>;

/** The colours grass can be, for an animal grazing: fresh, bright spring growth, olive, and dry hay. */
export const animalGrass = {
    green: "#5C9A3E",
    lime: "#9AD14F",
    olive: "#8C9440",
    hay: "#D9B54C"
} as const;
export type AnimalGrass = keyof typeof animalGrass;

/**
 * The colours of a chicken's tail feathers, which are often not the colour of the rest of her: a rooster's long sickle feathers are black with a green sheen, or a bronze, and a white
 * hen's are white. A chicken's tail is her coat's colour unless it is one of these.
 */
export const chickenPlumage = {
    black: animalCoats.black,
    green: { outline: "#10301F", base: "#2B6B49", shadow: "#1D4E34", highlight: "#55A27B" },
    bronze: { outline: "#4A2A12", base: "#B2652A", shadow: "#8C4C1E", highlight: "#D58A4E" },
    white: animalCoats.white
} as const satisfies Record<string, Ramp>;
export type ChickenPlumage = keyof typeof chickenPlumage;

/** The down of a white chick, which is yellow, not white. */
export const chickenDown = { outline: "#8A6A1E", base: "#F2CF4A", shadow: "#D9AE2E", highlight: "#FBE88A" } as const satisfies Ramp;

/**
 * The colour of a chick for each coat. A chick is one of a few colours: yellow, white, brown or black. A white, brown or black coat is a white, brown or black chick, and a golden or
 * a grey one is yellow, the usual colour of a chick.
 */
export const chickenChickCoats = { white: animalCoats.white, brown: animalCoats.brown, black: animalCoats.black, golden: chickenDown, grey: chickenDown } as const satisfies Record<string, Ramp>;

/**
 * The colour of a duckling for each coat of a duck: the down of a duckling is yellow for a white, yellow or cream duck (a Pekin's is), and brown, black or golden for the duck of that colour. A grey
 * (mallard) or tan duck has a brown one.
 */
export const duckDownCoats = { white: chickenDown, yellow: chickenDown, cream: chickenDown, brown: animalCoats.brown, tan: animalCoats.golden, grey: animalCoats.brown, black: animalCoats.black } as const satisfies Record<string, Ramp>;

/** The reds of a chicken's comb and wattle, which are the same red: `bright` (as she was drawn, the red of `animalInk.comb`) and a `pale` one, a pinker red that is darker than the orange of her beak, so the two are not mistaken for one another. */
export const chickenCombColours = {
    bright: { outline: "#7A2E3A", base: "#E0525F", shadow: "#B53A4A", highlight: "#F4909A" },
    pale: { outline: "#8F434E", base: "#E2808A", shadow: "#C26871", highlight: "#F2B0B6" }
} as const satisfies Record<string, Ramp>;
export type ChickenCombColour = keyof typeof chickenCombColours;

/** Fixed colours for the parts every animal of a kind shares: comb, beak, horns, muzzle, eyes. */
export const animalInk = {
    patch: { outline: "#0F0F14", base: "#3A3A44", shadow: "#26262E", highlight: "#5A5A68" },
    comb: { outline: "#7A2E3A", base: "#E0525F", shadow: "#B53A4A", highlight: "#F4909A" },
    muzzle: { outline: "#8A4A54", base: "#EBA4AC", shadow: "#CC8590", highlight: "#F7CBD0" },
    beak: "#E8A83A",
    tongue: "#E2607A",
    bubble: "#CFE9F7",
    legs: "#D9902E",
    horn: "#F2E8C8",
    eye: "#1E1E26",
    nose: "#22222A",
    capybaraNose: "#4E382A",
    blush: "#E58C96"
} as const;

/** The colours a chicken's legs can be: `yellow` (as she was drawn, the colour of `animalInk.legs`), `grey`, `pink`, `green` or `dark`. Legs are one flat colour. A custom `legColor` is used in place of any of them. */
export const chickenLegColours = {
    yellow: animalInk.legs,
    grey: "#8A8F98",
    pink: "#E8A0A0",
    green: "#6E8B4E",
    dark: "#3A3A40"
} as const;
export type ChickenLegColour = keyof typeof chickenLegColours;
/** The colours a chicken's beak can be: `orange` (as she was drawn, `animalInk.beak`) or `dark`, the slate beak of a silkie. A custom `beakColor` is used in place of either. */
export const chickenBeakColours = { orange: animalInk.beak, dark: "#4A4F58" } as const;
export type ChickenBeakColour = keyof typeof chickenBeakColours;
/** The colours of the bare skin of a chicken's face, round her eyes and beak (`faceShade`): `dark`, as a silkie's is, `red` or `pink`. A custom `faceColor` is used in place of any of them. */
export const chickenFaceColours = { dark: "#3B2F3F", red: "#C9484F", pink: "#E8A0A0" } as const;
export type ChickenFaceColour = keyof typeof chickenFaceColours;
/** The colours of a chicken's earlobes (`earlobe`): `white`, `turquoise` (a silkie's) or `red`. A custom `earlobeColor` is used in place of any of them. */
export const chickenEarlobeColours = { white: "#F2F0E8", turquoise: "#4FC1C0", red: "#C9484F" } as const;
export type ChickenEarlobeColour = keyof typeof chickenEarlobeColours;
