import { campFamilies } from "./camp/camp";
import { homeFamilies } from "./home/home";
import { japaneseFamilies } from "./home/japanese";
import { foodFamilies } from "./kitchen/food";
import { kitchenFamilies } from "./kitchen/kitchen";
import { shopFamilies } from "./shop/goods";
import { techFamilies } from "./workshop/tech";
import { plantFamilies } from "./nature/plants";
import type { Family } from "./params";

/** Every object that is one item with parameters, by id. */
export const families = { ...homeFamilies, ...japaneseFamilies, ...kitchenFamilies, ...foodFamilies, ...shopFamilies, ...techFamilies, ...campFamilies, ...plantFamilies } as const satisfies Record<string, Family>;
export type FamilyId = keyof typeof families;
export const familyIds = Object.keys(families) as FamilyId[];
