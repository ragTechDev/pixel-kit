import { getMaskWidth } from "../../core/maskUtils";
import { plateBurgerBottomMask } from "../masks/objects/plate/burgerBottom.mask";
import { plateBurgerLettuceMask } from "../masks/objects/plate/burgerLettuce.mask";
import { plateBurgerPattyMask } from "../masks/objects/plate/burgerPatty.mask";
import { plateBurgerSeedsMask } from "../masks/objects/plate/burgerSeeds.mask";
import { plateBurgerTopMask } from "../masks/objects/plate/burgerTop.mask";
import { plateCakeBodyMask } from "../masks/objects/plate/cakeBody.mask";
import { plateCakeCherryMask } from "../masks/objects/plate/cakeCherry.mask";
import { plateCakeFillingMask } from "../masks/objects/plate/cakeFilling.mask";
import { plateCakeIcingMask } from "../masks/objects/plate/cakeIcing.mask";
import { plateNoodlesGreensMask } from "../masks/objects/plate/noodlesGreens.mask";
import { plateNoodlesMoundMask } from "../masks/objects/plate/noodlesMound.mask";
import { plateNoodlesStrandsMask } from "../masks/objects/plate/noodlesStrands.mask";
import { platePizzaCheeseMask } from "../masks/objects/plate/pizzaCheese.mask";
import { platePizzaCrustMask } from "../masks/objects/plate/pizzaCrust.mask";
import { platePizzaToppingMask } from "../masks/objects/plate/pizzaTopping.mask";
import { platePlateMask } from "../masks/objects/plate/plate.mask";
import { plateWellMask } from "../masks/objects/plate/well.mask";
import { plateSaladCabbageMask } from "../masks/objects/plate/saladCabbage.mask";
import { plateSaladLeavesMask } from "../masks/objects/plate/saladLeaves.mask";
import { plateSaladSliceMask } from "../masks/objects/plate/saladSlice.mask";
import { plateSaladTomatoMask } from "../masks/objects/plate/saladTomato.mask";
import type { Dish, PlateId } from "../types";
import type { ObjectPart } from "./objectParts";

// Food, served: a 16x16 ground object to carry, hand over or eat, like the picked fruit and vegetables. Each is a plate with a dish on it,
// and `plate_empty` is what is left when the dish has been eaten.

/** The dishes a restaurant serves, in the order a menu lists them. */
export const dishes = ["burger", "pizza", "noodles", "salad", "cake"] as const satisfies readonly Dish[];

/** Every plate: one per dish, and the empty one. */
export const plateIds: readonly PlateId[] = [...dishes.map((d) => `plate_${d}` as const), "plate_empty"];

/** The empty plate, with its well. The dishes are laid over it. */
const bare: readonly ObjectPart[] = [
    { mask: platePlateMask, ramp: "plate", x: 1, y: 8 },
    { mask: plateWellMask, ramp: "plate", tone: "shadow", x: 3, y: 9 }
];

/** A mask centred across the 16-pixel tile. */
const across = (mask: ObjectPart["mask"]) => Math.floor((16 - getMaskWidth(mask)) / 2);

const food: Record<Dish, readonly ObjectPart[]> = {
    burger: [
        { mask: plateBurgerBottomMask, ramp: "food_bun", x: across(plateBurgerBottomMask), y: 9 },
        { mask: plateBurgerPattyMask, ramp: "food_patty", x: across(plateBurgerPattyMask), y: 7 },
        { mask: plateBurgerLettuceMask, ramp: "leaf", x: across(plateBurgerLettuceMask), y: 6 },
        { mask: plateBurgerTopMask, ramp: "food_bun", x: across(plateBurgerTopMask), y: 3 },
        { mask: plateBurgerSeedsMask, ramp: "food_bun", tone: "highlight", x: across(plateBurgerSeedsMask), y: 4 }
    ],
    pizza: [
        { mask: platePizzaCrustMask, ramp: "food_bun", x: across(platePizzaCrustMask), y: 6 },
        { mask: platePizzaCheeseMask, ramp: "veg_corn", x: across(platePizzaCheeseMask), y: 7 },
        { mask: platePizzaToppingMask, ramp: "fruit_red", tone: "shadow", x: 5, y: 8 },
        { mask: platePizzaToppingMask, ramp: "fruit_red", tone: "shadow", x: 9, y: 9 },
        { mask: platePizzaToppingMask, ramp: "leaf", tone: "highlight", x: 7, y: 10 }
    ],
    noodles: [
        { mask: plateNoodlesMoundMask, ramp: "food_noodle", x: across(plateNoodlesMoundMask), y: 5 },
        { mask: plateNoodlesStrandsMask, ramp: "food_noodle", tone: "shadow", x: 4, y: 7 },
        { mask: plateNoodlesGreensMask, ramp: "leaf", tone: "highlight", x: 6, y: 5 }
    ],
    salad: [
        { mask: plateSaladLeavesMask, ramp: "leaf", x: across(plateSaladLeavesMask), y: 6 },
        { mask: plateSaladCabbageMask, ramp: "veg_cabbage", x: across(plateSaladCabbageMask), y: 5 },
        { mask: plateSaladTomatoMask, ramp: "fruit_red", x: 3, y: 7 },
        { mask: plateSaladTomatoMask, ramp: "fruit_red", x: 10, y: 6 },
        { mask: plateSaladSliceMask, ramp: "veg_carrot", tone: "highlight", x: 7, y: 8 }
    ],
    cake: [
        { mask: plateCakeBodyMask, ramp: "food_bun", x: across(plateCakeBodyMask), y: 7 },
        { mask: plateCakeFillingMask, ramp: "fruit_red", tone: "shadow", x: across(plateCakeFillingMask), y: 9 },
        { mask: plateCakeIcingMask, ramp: "cloth_white", x: across(plateCakeIcingMask), y: 5 },
        { mask: plateCakeCherryMask, ramp: "fruit_red", x: across(plateCakeCherryMask), y: 3 }
    ]
};

export const plateItemParts = Object.fromEntries([
    ...dishes.map((d) => [`plate_${d}`, [...bare, ...food[d]]]),
    ["plate_empty", bare]
]) as unknown as Record<PlateId, readonly ObjectPart[]>;
