import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import { batteryBody } from "./battery/body.mask";
import { batteryTip } from "./battery/tip.mask";
import { batteryBolt } from "./battery/bolt.mask";
import { partSlotSocket } from "./part-slot/socket.mask";
import { partSlotPlus } from "./part-slot/plus.mask";

export const devicesIcons = {
    battery: [
        { shaded: batteryBody, ramp: iconRamps.steel, x: 0, y: 0 },
        { shaded: batteryTip, ramp: iconRamps.steel, x: 14, y: 3 },
        { flat: batteryBolt, color: iconInk.bolt, x: 5, y: 2 }
    ],
    part_slot: [
        { shaded: partSlotSocket, ramp: iconRamps.cream_soft, x: 0, y: 0 },
        { flat: partSlotPlus, color: iconInk.flap, x: 4, y: 4 }
    ]
} as const satisfies IconParts;
