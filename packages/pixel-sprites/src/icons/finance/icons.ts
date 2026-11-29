import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import { coinMask } from "./coin.mask";
import { coinMarkMask } from "./mark.mask";

export const financeIcons = {
    // A gold coin stamped with an S, for a price or a purse.
    money: [
        { shaded: coinMask, ramp: iconRamps.gold, x: 0, y: 0 },
        { flat: coinMarkMask, color: iconInk.dark, x: 4, y: 2 }
    ]
} as const satisfies IconParts;
