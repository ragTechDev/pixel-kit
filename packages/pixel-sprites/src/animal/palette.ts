import type { Ramp } from "../core/sprite";

/** Fixed coat and plumage colours. A species lists which of them it can have. */
export const animalCoats = {
    white: { outline: "#6F6A62", base: "#F4F0E6", shadow: "#D6CFBF", highlight: "#FFFFFF" },
    cream: { outline: "#7A6440", base: "#EBD9AE", shadow: "#CDB78A", highlight: "#F8EFD2" },
    golden: { outline: "#6E4A18", base: "#DFA64A", shadow: "#BC8532", highlight: "#F2C97E" },
    ginger: { outline: "#5E2C12", base: "#C8682C", shadow: "#A04F1E", highlight: "#E49456" },
    brown: { outline: "#3B2314", base: "#8A5A36", shadow: "#6A4226", highlight: "#A97C56" },
    black: { outline: "#0F0F14", base: "#3A3A44", shadow: "#26262E", highlight: "#5A5A68" },
    grey: { outline: "#40475A", base: "#A3ABBA", shadow: "#828B9E", highlight: "#C6CCD8" },
    // White with black patches (a cow's patches are painted by the species, in `animalInk.patch`).
    spotted: { outline: "#6F6A62", base: "#F4F0E6", shadow: "#D6CFBF", highlight: "#FFFFFF" }
} as const satisfies Record<string, Ramp>;
export type AnimalCoat = keyof typeof animalCoats;

/** Fixed colours for the parts every animal of a kind shares: comb, beak, horns, muzzle, eyes. */
export const animalInk = {
    patch: { outline: "#0F0F14", base: "#3A3A44", shadow: "#26262E", highlight: "#5A5A68" },
    comb: { outline: "#7A2E3A", base: "#E0525F", shadow: "#B53A4A", highlight: "#F4909A" },
    muzzle: { outline: "#8A4A54", base: "#EBA4AC", shadow: "#CC8590", highlight: "#F7CBD0" },
    beak: "#E8A83A",
    legs: "#D9902E",
    horn: "#F2E8C8",
    eye: "#1E1E26",
    nose: "#22222A"
} as const;
