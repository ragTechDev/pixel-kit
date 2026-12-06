import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import { batteryBody } from "./battery/body.mask";
import { batteryTip } from "./battery/tip.mask";
import { batteryBolt } from "./battery/bolt.mask";
import { smartphoneBody } from "./smartphone/body.mask";
import { smartphoneScreen } from "./smartphone/screen.mask";
import { smartphoneSpeaker } from "./smartphone/speaker.mask";
import { smartphoneApps } from "./smartphone/apps.mask";
import { smartphoneBar } from "./smartphone/bar.mask";
import { smartphoneHome } from "./smartphone/home.mask";
import { partSlotSocket } from "./part-slot/socket.mask";
import { partSlotPlus } from "./part-slot/plus.mask";

export const devicesIcons = {
    battery: [
        { shaded: batteryBody, ramp: iconRamps.steel, x: 0, y: 0 },
        { shaded: batteryTip, ramp: iconRamps.steel, x: 14, y: 3 },
        { flat: batteryBolt, color: iconInk.bolt, x: 5, y: 2 }
    ],
    smartphone: [
        { shaded: smartphoneBody, ramp: iconRamps.storm, x: 0, y: 0 },
        { flat: smartphoneScreen, color: iconInk.drop_shine, x: 1, y: 3 },
        { flat: smartphoneBar, color: iconInk.sleep, x: 1, y: 3 },
        { flat: smartphoneSpeaker, color: iconInk.eye, x: 3, y: 1 },
        { flat: smartphoneHome, color: iconInk.shine, x: 3, y: 14 },
        { flat: smartphoneApps, color: iconInk.seal, x: 2, y: 6 },
        { flat: smartphoneApps, color: iconInk.bolt, x: 6, y: 6 },
        { flat: smartphoneApps, color: iconInk.olive_shine, x: 2, y: 9 },
        { flat: smartphoneApps, color: iconInk.drop, x: 6, y: 9 },
        { flat: smartphoneApps, color: iconInk.heart, x: 4, y: 12 }
    ],
    part_slot: [
        { shaded: partSlotSocket, ramp: iconRamps.cream_soft, x: 0, y: 0 },
        { flat: partSlotPlus, color: iconInk.flap, x: 4, y: 4 }
    ]
} as const satisfies IconParts;
