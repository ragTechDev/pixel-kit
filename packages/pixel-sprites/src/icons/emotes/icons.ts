import type { IconParts } from "../parts";
import { iconInk, iconRamps } from "../ramps";
import {
    angerMask, dizzyMask, exclamationMask, flameCore, flameMask, gloomMask, ideaBase, ideaBulb, loveMask, questionMask, sparkleMask, sweatdropMask, sweatdropShine,
    tearMask, tearShine, zzzBig, zzzSmall
} from "./emotes.mask";

/**
 * Small marks that show how someone feels: drawn small, so they can sit on an avatar (the avatar's `emote`) or be used on their own, anywhere.
 * Most are flat shapes with no outline, so they stay light on a face.
 */
export const emotesIcons = {
    sweatdrop: [{ flat: sweatdropMask, color: iconInk.drop, x: 0, y: 0 }, { flat: sweatdropShine, color: iconInk.drop_shine, x: 1, y: 0 }],
    tear: [{ flat: tearMask, color: iconInk.drop, x: 0, y: 0 }, { flat: tearShine, color: iconInk.drop_shine, x: 0, y: 0 }],
    anger: [{ flat: angerMask, color: iconInk.anger, x: 0, y: 0 }],
    eye_flame: [{ flat: flameMask, color: iconInk.flame, x: 0, y: 0 }, { flat: flameCore, color: iconInk.flame_core, x: 1, y: 0 }],
    dizzy: [{ flat: dizzyMask, color: iconInk.star, x: 0, y: 0 }],
    sparkle: [{ flat: sparkleMask, color: iconInk.star, x: 0, y: 0 }],
    zzz: [{ flat: zzzSmall, color: iconInk.sleep, x: 0, y: 2 }, { flat: zzzBig, color: iconInk.sleep, x: 4, y: 0 }],
    question: [{ flat: questionMask, color: iconInk.question, x: 0, y: 0 }],
    exclamation: [{ flat: exclamationMask, color: iconInk.anger, x: 0, y: 0 }],
    idea: [{ shaded: ideaBulb, ramp: iconRamps.gold, x: 0, y: 0 }, { flat: ideaBase, color: iconInk.legs, x: 1, y: 5 }],
    gloom: [{ shaded: gloomMask, ramp: iconRamps.storm, x: 0, y: 0 }],
    love: [{ shaded: loveMask, ramp: iconRamps.heart, x: 0, y: 0 }]
} as const satisfies IconParts;
