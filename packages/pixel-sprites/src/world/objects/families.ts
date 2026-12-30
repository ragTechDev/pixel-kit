import { campFamilies } from "./camp/camp";
import { homeFamilies } from "./home/home";
import { foodFamilies } from "./kitchen/food";
import { kitchenFamilies } from "./kitchen/kitchen";
import { japaneseKitchenBathFamilies } from "./japanese/kitchenBath";
import { shopFamilies } from "./shop/goods";
import { techFamilies } from "./workshop/tech";
import { plantFamilies } from "./nature/plants";
import type { Family } from "./params";

/** Every object that is one item with parameters, by id. */
export const families = { ...homeFamilies, ...kitchenFamilies, ...foodFamilies, ...shopFamilies, ...techFamilies, ...campFamilies, ...plantFamilies, ...japaneseKitchenBathFamilies } as const satisfies Record<string, Family>;
export type FamilyId = keyof typeof families;
export const familyIds = Object.keys(families) as FamilyId[];
