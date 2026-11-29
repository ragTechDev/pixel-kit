import { composeSprites, type Layer, type Raster } from "../core/compose";
import { configKey } from "../core/cache";
import { legPoses, type LegPose } from "../avatar/legPoses";
import { headOrientations, type HeadOrientation } from "../avatar/orientation";
import { rampSlots, shadeMask, SLOT, type Sprite } from "../core/sprite";
import type { PixelMask } from "../core/maskUtils";
import { chickenCombs, cowHorns, dogEars, animalSpecies, speciesTable, type AnimalPart, type AnimalSpecies, type AnimalTraits, type AnimalView, type ChickenComb, type CowHorns, type DogEars } from "./species";
import { animalCoats, type AnimalCoat } from "./palette";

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
    /** Dog only. */
    ears?: DogEars;
    /** Cow only. */
    horns?: CowHorns;
}

export type ResolvedAnimalConfig = Required<AnimalConfig>;

export const defaultAnimalConfig: Readonly<ResolvedAnimalConfig> = {
    species: "chicken",
    headOrientation: "right",
    legPose: "neutral",
    coat: "white",
    comb: "single",
    ears: "floppy",
    horns: "horns"
};

/** The coats a species can have, the first being its default. */
export const animalCoatsFor = (species: AnimalSpecies): readonly AnimalCoat[] => speciesTable[species].coats;

/** The choices each species has beyond its coat. */
export const animalChoices = { chicken: ["comb"], cow: ["horns"], dog: ["ears"] } as const satisfies Record<AnimalSpecies, readonly string[]>;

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
        ears: choices.includes("ears") ? pick("ears", Object.fromEntries(dogEars.map((c) => [c, 1]))) : defaultAnimalConfig.ears,
        horns: choices.includes("horns") ? pick("horns", Object.fromEntries(cowHorns.map((c) => [c, 1]))) : defaultAnimalConfig.horns
    };
}

/** A key that is the same for every config that draws the same animal. */
export const animalKey = (config: AnimalConfig = {}): string => configKey(resolveAnimalConfig(config));

const sprites = new WeakMap<PixelMask, Sprite>();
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

function layerOf(part: AnimalPart): Layer {
    if (part.tone) {
        const colour = part.ramp[part.tone];
        return { sprite: flatSprite(part.mask), slots: ["", colour, colour, colour, colour], x: part.x, y: part.y };
    }
    return { sprite: shadedSprite(part.mask), slots: rampSlots(part.ramp), x: part.x, y: part.y };
}

function flipped(raster: Raster): Raster {
    const px = new Uint8Array(raster.px.length);
    for (let y = 0; y < raster.height; y += 1) {
        for (let x = 0; x < raster.width; x += 1) px[y * raster.width + x] = raster.px[y * raster.width + (raster.width - 1 - x)];
    }
    return { ...raster, px };
}

const viewOf: Record<HeadOrientation, AnimalView> = { front: "front", back: "back", left: "side", right: "side" };
const built = new Map<string, Raster>();

/**
 * Returns the (memoised) picture of an animal: every view is drawn on its species' canvas (`animalSize`), so it stands in the same
 * place as it turns and walks. It faces right by default; `headOrientation` turns it, and `legPose` takes a step (the same poses and
 * `walkCycle` as an avatar).
 */
export function buildAnimal(config: AnimalConfig = {}): Raster {
    const resolved = resolveAnimalConfig(config);
    const key = configKey(resolved);
    let raster = built.get(key);
    if (!raster) {
        const def = speciesTable[resolved.species];
        const traits: AnimalTraits = { coat: resolved.coat, comb: resolved.comb, ears: resolved.ears, horns: resolved.horns };
        const layers = def.parts(viewOf[resolved.headOrientation], resolved.legPose, traits).map(layerOf);
        raster = composeSprites(layers, { x: 0, y: 0, width: def.width, height: def.height });
        if (resolved.headOrientation === "left") raster = flipped(raster);
        built.set(key, raster);
    }
    return raster;
}

/** The size in pixels of every picture of a species. */
export const animalSize = (species: AnimalSpecies): { width: number; height: number } => ({ width: speciesTable[species].width, height: speciesTable[species].height });
