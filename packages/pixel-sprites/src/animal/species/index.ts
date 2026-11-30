import { chicken } from "./bird/chicken";
import { cow } from "./ruminant/cow";
import { dog } from "./dog";
import { duck } from "./bird/duck";
import { simple } from "./helpers";
import { sheep } from "./ruminant/sheep";
import type { Species } from "./types";

export * from "./types";

/** The animals the kit draws. Each is a fixed table of art, so a config can only choose one of these. */
export const animalSpecies = ["chicken", "cow", "dog", "duck", "sheep"] as const;
export type AnimalSpecies = (typeof animalSpecies)[number];

export const speciesTable: Record<AnimalSpecies, Species> = { chicken: simple(chicken), cow, dog: simple(dog), duck: simple(duck), sheep };
