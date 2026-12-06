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
import { copperWireCoil } from "./copper-wire/coil.mask";
import { copperWireStrands } from "./copper-wire/strands.mask";
import { flatTinCreases } from "./flat-tin/creases.mask";
import { flatTinSheet } from "./flat-tin/sheet.mask";
import { laptopBase } from "./laptop/base.mask";
import { laptopDisplay } from "./laptop/display.mask";
import { laptopKeys } from "./laptop/keys.mask";
import { laptopScreen } from "./laptop/screen.mask";
import { partSlotSocket } from "./part-slot/socket.mask";
import { partSlotPlus } from "./part-slot/plus.mask";

export const devicesIcons = {
    // A loose coil of copper wire with a bare tip: scrap pulled out of a wall, to be sold, traded or used.
    copper_wire: [
        { shaded: copperWireCoil, ramp: iconRamps.copper, x: 2, y: 4 },
        { flat: copperWireStrands, color: iconRamps.copper.highlight, x: 2, y: 4 }
    ],
    // A tin can stamped flat, creased and crumpled at the edges: scrap that can be hammered out and used again.
    flat_tin: [
        { shaded: flatTinSheet, ramp: iconRamps.steel, x: 2, y: 5 },
        { flat: flatTinCreases, color: iconRamps.steel.shadow, x: 2, y: 5 }
    ],
    // An open laptop seen from the front: a lit screen in a dark bezel above a keyboard of rows of keys.
    laptop: [
        { shaded: laptopScreen, ramp: iconRamps.storm, x: 1, y: 2 },
        { flat: laptopDisplay, color: iconInk.drop_shine, x: 2, y: 2 },
        { shaded: laptopBase, ramp: iconRamps.steel, x: 0, y: 12 },
        { flat: laptopKeys, color: iconRamps.steel.outline, x: 0, y: 12 }
    ],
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
