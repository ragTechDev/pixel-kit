import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import { waterDropBody } from "./water-drop/body.mask";
import { waterDropShine } from "./water-drop/shine.mask";
import { saplingStem } from "./sapling/stem.mask";
import { saplingLeft } from "./sapling/left.mask";
import { saplingRight } from "./sapling/right.mask";
import { saplingSoil } from "./sapling/soil.mask";
import { sunRays } from "./sun/rays.mask";
import { sunDisc } from "./sun/disc.mask";
import { oliveBody } from "./olive/body.mask";
import { oliveStem } from "./olive/stem.mask";
import { oliveShine } from "./olive/shine.mask";
import { oliveLeafBody } from "./olive-leaf/body.mask";
import { oliveLeafVein } from "./olive-leaf/vein.mask";
import { rainCloud } from "./rain/cloud.mask";
import { rainDrops } from "./rain/drops.mask";

export const natureIcons = {
    water_drop: [
        { shaded: waterDropBody, ramp: iconRamps.water, x: 0, y: 0 },
        { flat: waterDropShine, color: iconInk.shine, x: 2, y: 8 }
    ],
    sapling: [
        { shaded: saplingStem, ramp: iconRamps.wicker, x: 6, y: 6 },
        { shaded: saplingLeft, ramp: iconRamps.grass, x: 0, y: 4 },
        { shaded: saplingRight, ramp: iconRamps.grass, x: 8, y: 2 },
        { shaded: saplingSoil, ramp: iconRamps.soil, x: 1, y: 12 }
    ],
    sun: [
        { flat: sunRays, color: iconInk.ray, x: 0, y: 0 },
        { shaded: sunDisc, ramp: iconRamps.gold, x: 4, y: 4 }
    ],
    // An olive and a leaf of an olive tree, drawn to sit together (an olive branch): the leaf is long and silvery, the olive a dark green fruit.
    olive: [
        { flat: oliveStem, color: iconInk.dark, x: 8, y: 1 },
        { shaded: oliveBody, ramp: iconRamps.olive, x: 4, y: 3 },
        { flat: oliveShine, color: iconInk.olive_shine, x: 6, y: 5 }
    ],
    olive_leaf: [
        { shaded: oliveLeafBody, ramp: iconRamps.olive_leaf, x: 0, y: 5 },
        { flat: oliveLeafVein, color: iconInk.olive_vein, x: 1, y: 7 }
    ],
    rain: [
        { shaded: rainCloud, ramp: iconRamps.dove, x: 0, y: 0 },
        { flat: rainDrops, color: iconInk.river, x: 0, y: 8 }
    ]
} as const satisfies IconParts;
