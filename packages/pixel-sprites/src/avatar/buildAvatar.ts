import { shadeWeakMap } from "../core/light";
import { bodyPoses, floorLegs, headHeights, LEAN_SHIFT, leans, lieSides, poseAvatar, withMark, type BodyPose, type FloorLegs, type HeadHeight, type Lean, type LieSide, type Point } from "./bodyPoses";
import { allEmoteLayers, emoteLayers, emotes, type Emote } from "./emotes";
import { armSides, gestureFigure, gestureRoom, gesturePoses, isGesturePose, oneArmGestures, type ArmSide, type PlacedMask } from "./armGestures";
import { composeSprites, layerBounds, type Bounds, type Layer, type Raster } from "../core/compose";
import { configKey } from "../core/cache";
import { mirrorMask, type PixelMask } from "../core/maskUtils";
import { clothesPalettes, complexions, eyePalettes, hairPalettes, skinPalettes, tintedSkin, type Complexion } from "../core/palette";
import { defineSprite, rampSlots, shadeMask, SLOT, type Sprite } from "../core/sprite";
import { eyesFrontMask } from "./masks/eyesFront.mask";
import { eyesSideMask } from "./masks/eyesSide.mask";
import { eyesFrontRightOpenMask } from "./masks/face/eyesFrontRightOpen.mask";
import { headFrontMask } from "./masks/headFront.mask";
import { headFrontChildMask } from "./masks/headFrontChild.mask";
import { headSideMask } from "./masks/headSide.mask";
import { backHands, legPoses, splitHalves, type LegPose } from "./legPoses";
import { armOver, legsFrames } from "./legs";
import { swingLayer } from "./hairSwing";
import { armsFrames, handsFrames } from "./arms";
import { torsoFrontMask } from "./masks/torsoFront.mask";
import { torsoSideMask } from "./masks/torsoSide.mask";
import { accessoryParts, hairAccessories, headscarfMasks, headscarfOffset, headscarfStyles, headscarfSwingRows, type HairAccessory, type HeadscarfStyle } from "./styles/hairAccessories";
import { hairTextures, textureMask, texturePad, type HairTexture } from "./styles/hairTextures";
import { droppedRows, eyesLowerBy, growthStages, headColumns, shiftedColumn, shiftedRow, squashCached, type GrowthStage } from "./growth";
import { headOrientations, headTurns, maskForView, type HeadOrientation, type HeadTurn } from "./orientation";
import { blushColour, blushes, closedEyes, winkLid, expressions, happyEyes, EYE_SIDE_LEFT_X, EYE_SIDE_X, EYES_FRONT_X, EYES_Y, eyePoses, faceLayers, headPoses, loweredBy, bowedBy, mouthPoses, nostrils, snotBubbles, tonguePoses, type Blush, type EyePose, type Expression, type HeadPose, type MouthPose, type Nostril, type SnotBubble, type TonguePose } from "./face";
import {
    bottomStyles,
    shoeStyles,
    bottomLengths,
    collarHasSleeves,
    collars,
    pantsStyles,
    skirtShapes,
    skirtStyles,
    sleeveLengths,
    tucks,
    topLengths,
    topMeetsBottom,
    onePieceOf,
    topOf,
    topStyles,
    type ArmPose,
    type BottomStyle,
    type GarmentDefinition,
    type GarmentLayer,
    type GarmentPlacement,
    type ShoeStyle,
    type BottomLength,
    type Collar,
    type SkirtShape,
    type SleeveLength,
    type TopLength,
    type TopStyle,
    type Tuck
} from "./styles/clothesStyles";
import {
    backHairStyles,
    backHairStylesFor,
    hairLengths,
    hairDrapes,
    hairDrapeApplies,
    hairAccessoryApplies,
    isLooseHair,
    isMiddlePonytail,
    frontHairStyles,
    resolveHairLayers,
    type BackHairStyle,
    type HairLength,
    type HairDrape,
    type FrontHairStyle,
    type HairLayer
} from "./styles/hairStyles";
import type { ClothesColor, EyeColor, HairColor, SkinTone } from "../core/palette";

export type { HeadOrientation, HeadTurn };
export const drains = { none: 1, high: 1, mid: 1, low: 1 } as const;
export type Drain = keyof typeof drains;

export const cycleRooms = { off: 1, on: 1, turn: 1 } as const;
export type CycleRoom = keyof typeof cycleRooms;

/** An avatar is fully described by fixed style ids and palette keys. */
export interface AvatarConfig {
    /** How grown the avatar is, from `child` to `adult`. It sets the proportions (a `child` has a smaller head and a shorter body), and a `child` is dressed modestly: see `resolveAvatarConfig`. */
    growthStage?: GrowthStage;
    headOrientation?: HeadOrientation;
    /** Turns the head alone, to the `left` or `right`, with the body as `headOrientation` has it, as when shaking the head. From the front or the back the head goes to a profile; in profile it shows its front or its back. */
    headTurn?: HeadTurn;
    skinTone?: SkinTone;
    /** The colour the skin has taken on: `natural`, or `green` (queasy, faint) or `blue` (chilled, drained), blended into the skin tone. */
    complexion?: Complexion;
    /** A colour (`drainTint`) laid over the skin from the top of the head and thinning out as it goes down the face (a smooth fade, row by row from that complexion towards the natural skin): `high` reaches the brow, `mid` the cheeks, `low` the chin. */
    drain?: Drain;
    /** The colour of the `drain` overlay: the `blue` (the default) or `green` complexion. `natural` draws none. */
    drainTint?: Complexion;
    frontHairStyle?: FrontHairStyle;
    hairLength?: HairLength;
    /** Whether back hair falls over the shoulders or hangs behind them. Only hair that reaches the shoulders has the choice. */
    hairDrape?: HairDrape;
    hairTexture?: HairTexture;
    /** Ties up a ponytail or pigtails. Only tied hair has one. */
    hairAccessory?: HairAccessory;
    /** How a `headscarf` is worn. Only a headscarf has one. */
    headscarfStyle?: HeadscarfStyle;
    backHairStyle?: BackHairStyle;
    hairColor?: HairColor;
    eyeColor?: EyeColor;
    /** The colour of the clothes. Each piece uses it unless it has a colour of its own below. */
    clothesColor?: ClothesColor;
    /** Colours of single pieces. Left out, a piece follows `clothesColor`. */
    topColor?: ClothesColor;
    bottomColor?: ClothesColor;
    /** The colour of the hair accessory. Left out, it follows `clothesColor`. */
    hairAccessoryColor?: ClothesColor;
    shoeColor?: ClothesColor;
    /** `top` is a top with a length, sleeves and a collar, set by the three fields below. */
    topStyle?: TopStyle;
    /** How far down a `top` goes, from `crop` to `long`. Only a `top` has one. */
    topLength?: TopLength;
    /** How far down the arm a `top`'s sleeves go, or `none`. Only a `top` with a collar that has sleeves has them. */
    sleeveLength?: SleeveLength;
    /** How a `top` is cut at the neck and shoulders, from `round` to `strapless`. Only a `top` has one. */
    collar?: Collar;
    /**
     * How a `top` goes with the bottom: a `hip` or `tunic` top hangs over it (`untucked`, the default) or is under it (`tucked`),
     * and as a `onePiece` the two are one garment with no seam, such as a dress or overalls, in the top colour. Only a top over
     * a bottom has one, and only a top that reaches the bottom can be `tucked` or `untucked`.
     */
    tuck?: Tuck;
    bottomStyle?: BottomStyle;
    /** What kind of skirt a `skirt` bottom is. Only a skirt has one. */
    skirtShape?: SkirtShape;
    /** How far down a `skirt` or `pants` bottom goes, from `short` (one row at the hips) to `floor`, which covers the feet. Only a skirt or pants have one. */
    bottomLength?: BottomLength;
    shoeStyle?: ShoeStyle;
    armPose?: ArmPose;
    /** Which arm a one-arm gesture (`wave`, `drink`, `point`) uses. Ignored by every other pose. */
    armSide?: ArmSide;
    /** A small mark on the head that shows a feeling: a sweatdrop, tears, an anger mark, flames in the eyes, dizzy stars and more. */
    emote?: Emote;
    /** `on` keeps room for everything a cycle of frames may add (an emote, a bent head turned forward), so every frame is the same size and the avatar does not shift as the cycle plays. */
        cycleRoom?: CycleRoom;
    /** How the body is held: `stand` (the default), `sit` on a seat, `sitFloor` on the ground or `lie` down on the back. */
    bodyPose?: BodyPose;
    /** Lying `prone`, how high the head is held: `raised`, the chin level with the top of the hands, or `ground`, the chin on the ground. Only `prone` has one. */
    headHeight?: HeadHeight;
    /** How the legs are when sitting on the floor: `crossed` or `splayed`. Only `sitFloor` has one. */
    legs?: FloorLegs;
    /** Which end the head is at when lying down. Only `lie` has one. */
    lieSide?: LieSide;
    legPose?: LegPose;
    /** A standing body `none` (upright) or leaning to the `left` or `right` of the picture, the head, the body and the legs each moved over whole: swaying, or about to fall. Only `stand` has one. */
    lean?: Lean;
    /** The eyes `open`, `closed` in a line (a blink or a sleep), `happy` (small arcs) or in a `wink`. */
    eyePose?: EyePose;
    /** What a closed mouth shows: `neutral` (none), `smile`, `grin`, `frown` or `surprised`. An open mouth takes over from it. */
    expression?: Expression;
    /** Flushed cheeks: `none` or `flushed`. */
    blush?: Blush;
    /** The mouth `closed` (none is drawn) or `open`, to eat or to drink. */
    mouthPose?: MouthPose;
    /** The tongue `in`, or `out` of an open mouth. */
    tonguePose?: TonguePose;
    /** A snot bubble at the nose: `none`, `small` or `large`. */
    snot?: SnotBubble;
    /** Which nostril a bubble is at from the front, `left` or `right`. */
    snotNostril?: Nostril;
    /** The head `level`, or `lowered` a little and forward, as in a doze or bending down to drink. */
    headPose?: HeadPose;
}

/** The pieces that can take a colour of their own. */
export const pieceColorFields = ["topColor", "bottomColor", "shoeColor", "hairAccessoryColor"] as const;
export type PieceColorField = (typeof pieceColorFields)[number];

/** An avatar config with every choice filled in. A piece colour is only there when it differs from `clothesColor`. */
export type ResolvedAvatarConfig = Required<Omit<AvatarConfig, PieceColorField>> & Pick<AvatarConfig, PieceColorField>;

export const defaultAvatarConfig: Readonly<Required<Omit<AvatarConfig, PieceColorField>>> = {
    growthStage: "adult",
    headOrientation: "front",
    headTurn: "none",
    skinTone: "light",
    complexion: "natural",
    drain: "none",
    drainTint: "blue",
    frontHairStyle: "centerPart",
    hairLength: "shoulder",
    hairDrape: "overShoulder",
    hairTexture: "straight",
    hairAccessory: "none",
    headscarfStyle: "throwback",
    backHairStyle: "lowPonytailRight",
    hairColor: "brown",
    eyeColor: "dark",
    clothesColor: "blue",
    topStyle: "top",
    topLength: "regular",
    sleeveLength: "short",
    collar: "round",
    tuck: "untucked",
    bottomStyle: "pants",
    skirtShape: "flowing",
    bottomLength: "short",
    shoeStyle: "boots",
    armPose: "down",
    armSide: "both",
    emote: "none",
    cycleRoom: "off",
    bodyPose: "stand",
    headHeight: "raised",
    legs: "crossed",
    lieSide: "right",
    legPose: "neutral",
    lean: "none",
    eyePose: "open",
    expression: "neutral",
    blush: "none",
    mouthPose: "closed",
    tonguePose: "in",
    snot: "none",
    snotNostril: "left",
    headPose: "level"
};

/** The necklines a child is not dressed in: the ones that leave the shoulders or chest bare. */
const childCollars: ReadonlySet<Collar> = new Set<Collar>(["plunge", "sweetheart", "halter", "offShoulder", "oneShoulder", "straps", "strapless"]);

const ARM_POSES = { down: 1, forward: 1, back: 1, ...gesturePoses };

const allowed: { [K in Exclude<keyof AvatarConfig, PieceColorField>]-?: object } = {
    growthStage: growthStages,
    headOrientation: headOrientations,
    headTurn: headTurns,
    skinTone: skinPalettes,
    complexion: complexions,
    drain: drains,
    drainTint: complexions,
    frontHairStyle: frontHairStyles,
    hairLength: hairLengths,
    hairDrape: hairDrapes,
    hairTexture: hairTextures,
    hairAccessory: hairAccessories,
    headscarfStyle: headscarfStyles,
    backHairStyle: backHairStyles,
    hairColor: hairPalettes,
    eyeColor: eyePalettes,
    clothesColor: clothesPalettes,
    topStyle: topStyles,
    topLength: topLengths,
    sleeveLength: sleeveLengths,
    collar: collars,
    tuck: tucks,
    bottomStyle: bottomStyles,
    skirtShape: skirtShapes,
    bottomLength: bottomLengths,
    shoeStyle: shoeStyles,
    armPose: ARM_POSES,
    armSide: armSides,
    emote: emotes,
    cycleRoom: cycleRooms,
    bodyPose: bodyPoses,
    headHeight: headHeights,
    legs: floorLegs,
    lieSide: lieSides,
    legPose: legPoses,
    lean: leans,
    eyePose: eyePoses,
    expression: expressions,
    blush: blushes,
    mouthPose: mouthPoses,
    tonguePose: tonguePoses,
    snot: snotBubbles,
    snotNostril: nostrils,
    headPose: headPoses
};

/**
 * Fills in defaults and replaces any unknown value with its default, so
 * configs loaded from storage or the network can never select anything
 * outside the fixed tables.
 */
export function resolveAvatarConfig(config: AvatarConfig = {}): ResolvedAvatarConfig {
    const out = { ...defaultAvatarConfig } as Record<string, string>;
    for (const key of Object.keys(allowed) as Array<keyof typeof allowed>) {
        const value = config[key];
        if (typeof value === "string" && Object.prototype.hasOwnProperty.call(allowed[key], value)) {
            out[key] = value;
        }
    }
    // A piece colour only counts when it differs from the clothes colour, so equivalent configs match.
    for (const key of pieceColorFields) {
        const value = config[key];
        if (typeof value === "string" && value !== out.clothesColor && Object.prototype.hasOwnProperty.call(clothesPalettes, value)) {
            out[key] = value;
        }
    }
    // Only a gesture of one arm has a side.
    if (!isGesturePose(out.armPose) || !oneArmGestures.has(out.armPose)) out.armSide = defaultAvatarConfig.armSide;
    else if (out.armSide === "both") out.armSide = "right";
    // Only sitting on the floor has a way to sit the legs, and only lying down has a side, so equivalent configs match. A body that is not standing is not mid-step.
    if (out.bodyPose !== "sitFloor") out.legs = defaultAvatarConfig.legs;
    if (out.bodyPose !== "lie") out.lieSide = defaultAvatarConfig.lieSide;
    if (out.bodyPose !== "stand") out.legPose = defaultAvatarConfig.legPose;
    if (out.bodyPose !== "stand") out.lean = defaultAvatarConfig.lean;
    if (out.bodyPose !== "prone") out.headHeight = defaultAvatarConfig.headHeight;
    // A fallen body always has its arms out along the ground, as in the faint gesture, so a plain `prone` is the same picture as the gesture's fifth frame.
    if (out.bodyPose === "prone" && !isGesturePose(out.armPose)) out.armPose = "out";
    // Hair too short to tie up can only be loose.
    if (!backHairStylesFor(out.hairLength as HairLength).includes(out.backHairStyle as BackHairStyle)) out.backHairStyle = "looseBlunt";
    // Hair above the shoulders has no choice to make, so equivalent configs match.
    if (!hairDrapeApplies(out.hairLength as HairLength)) out.hairDrape = defaultAvatarConfig.hairDrape;
    // A tail down the middle hangs behind the head, so it has no shoulder to fall over.
    if (isMiddlePonytail(out.backHairStyle as BackHairStyle)) out.hairDrape = defaultAvatarConfig.hairDrape;
    // Only loose hair has some left to hang behind; a tail just falls over the shoulder.
    if (out.hairDrape === "overAndBehindShoulder" && !isLooseHair(out.backHairStyle as BackHairStyle)) out.hairDrape = defaultAvatarConfig.hairDrape;
    // Only tied hair has a hairtie, scrunchie or bow. A headscarf goes with any hair. The colour of no accessory does not count.
    if (out.hairAccessory !== "headscarf" && !hairAccessoryApplies(out.hairLength as HairLength, out.backHairStyle as BackHairStyle)) out.hairAccessory = "none";
    if (out.hairAccessory === "none") delete out.hairAccessoryColor;
    // Only a headscarf has a style.
    if (out.hairAccessory !== "headscarf") out.headscarfStyle = defaultAvatarConfig.headscarfStyle;
    // Only a top has a length, sleeves and a collar, and a collar with no sleeves leaves the arms bare.
    if (out.topStyle !== "top") {
        out.topLength = defaultAvatarConfig.topLength;
        out.sleeveLength = defaultAvatarConfig.sleeveLength;
        out.collar = defaultAvatarConfig.collar;
    } else if (!collarHasSleeves(out.collar as Collar)) out.sleeveLength = "none";
    // Only a top over a bottom has a tuck. A top that does not reach the bottom can only be a one-piece or not, and a one-piece is
    // as long as it takes to reach the bottom, in the top's colour alone, whatever the length of the top and the bottom's colour.
    const reaches = topMeetsBottom(out.topLength as TopLength);
    if (out.topStyle !== "top" || out.bottomStyle === "none" || (out.tuck !== "onePiece" && !reaches)) out.tuck = defaultAvatarConfig.tuck;
    if (out.tuck === "onePiece") {
        if (!reaches) out.topLength = defaultAvatarConfig.topLength;
        delete out.bottomColor;
    }
    // Only a skirt or pants have a length, only a skirt has a shape, and the one-row skirt has no shape.
    if (out.bottomStyle !== "skirt" && out.bottomStyle !== "pants") out.bottomLength = defaultAvatarConfig.bottomLength;
    if (out.bottomStyle !== "skirt" || out.bottomLength === "short") out.skirtShape = defaultAvatarConfig.skirtShape;
    // A child is dressed modestly: no cropped top, no neckline that leaves the shoulders or chest bare, and no bottom as short as one row.
    if (out.growthStage === "child") {
        if (out.topLength === "crop") out.topLength = "short";
        if (childCollars.has(out.collar as Collar)) out.collar = defaultAvatarConfig.collar;
        if (out.bottomLength === "short" && (out.bottomStyle === "skirt" || out.bottomStyle === "pants")) out.bottomLength = "knee";
    }
    // With no bubble it makes no difference which nostril it is at, so equivalent configs match.
    if (out.snot === "none") out.snotNostril = defaultAvatarConfig.snotNostril;
    return out as ResolvedAvatarConfig;
}

/** Cache key for an avatar; equivalent configs (after defaults) share a key. */
export function avatarKey(config: AvatarConfig = {}): string {
    return configKey(resolveAvatarConfig(config));
}

const shaded = shadeWeakMap<PixelMask, Sprite>();
function shadedSprite(mask: PixelMask): Sprite {
    let sprite = shaded.get(mask);
    if (!sprite) {
        // Besides "0" and "1", a mask can hold marks that are part of the shape but drawn differently (the sprite is padded one
        // pixel): "S" is a fold in the shadow colour, "D" a detail in the darkest tone, and "N" an opening, which is not part of
        // the shape and has no outline of its own, so what is under it, bare skin, shows clean.
        const marked = mask.some((row) => /[SDN]/.test(row));
        const made = shadeMask(marked ? mask.map((row) => row.replace(/[SD]/g, "1").replace(/N/g, "0")) : mask);
        const slots = { S: SLOT.shadow, D: SLOT.outline, N: 0 } as const;
        mask.forEach((row, y) => {
            for (let x = 0; x < row.length; x += 1) if (row[x] in slots) made.px[(y + 1) * made.width + x + 1] = slots[row[x] as keyof typeof slots];
        });
        sprite = made;
        shaded.set(mask, sprite);
    }
    return sprite;
}

// A hair accessory is thin, so shading would turn every pixel into a highlight or a shadow and none would be the
// colour that was picked. It is drawn in its base colour instead, with an outline unless it is too thin for one.
const flat = { outlined: new WeakMap<PixelMask, Sprite>(), bare: new WeakMap<PixelMask, Sprite>() };
function flatSprite(mask: PixelMask, outlined: boolean): Sprite {
    const cache = outlined ? flat.outlined : flat.bare;
    let sprite = cache.get(mask);
    if (!sprite) {
        const shadedOne = shadedSprite(mask);
        const px = shadedOne.px.map((slot) => (slot === SLOT.highlight || slot === SLOT.shadow ? SLOT.base : slot === SLOT.outline && !outlined ? 0 : slot));
        // A fold ("S") the mask marks itself stays in the shadow colour.
        mask.forEach((row, y) => {
            for (let x = 0; x < row.length; x += 1) if (row[x] === "S") px[(y + 1) * shadedOne.width + x + 1] = SLOT.shadow;
        });
        sprite = { ...shadedOne, px };
        cache.set(mask, sprite);
    }
    return sprite;
}

const headMasks = { front: headFrontMask, side: headSideMask };
const torsoMasks = { front: torsoFrontMask, side: torsoSideMask };
/**
 * Where the body parts are set down, as x and y in the avatar's own pixels (0, 0 is the top-left of the torso's frame: the head is above it, at a
 * negative y). Every view and pose is built from these, so an avatar stands at one height as it turns and walks, and the two places that need
 * them (the layers and the canvas that holds them all) cannot disagree. The hands go where the arms do.
 */
const ANCHOR = {
    legs: { x: 2, y: 13 },
    torso: { x: 2, y: 6 },
    arms: { x: 0, y: 6 },
    head: { x: 1, y: -5 }
} as const;
const eyesLegend = { "1": SLOT.base, H: SLOT.highlight };
const eyesSprites = { front: defineSprite(eyesFrontMask, eyesLegend), side: defineSprite(eyesSideMask, eyesLegend), frontRight: defineSprite(eyesFrontRightOpenMask, eyesLegend) };

function garmentLayersFor(def: GarmentDefinition, orientation: HeadOrientation): readonly GarmentLayer[] {
    return def.byOrientation[orientation] ?? def.fallback;
}

/** Composes an avatar into a colour-resolved raster. Pure; cache by `avatarKey`. */
export function buildAvatar(config: AvatarConfig = {}): Raster {
    return composeAvatar(config).raster;
}

/** Where an avatar's hands are in its picture, in pixels from its top-left corner: the middle of each hand, by the character's own side. */
export type AvatarHands = { left?: { x: number; y: number }; right?: { x: number; y: number } };

/**
 * Where each hand is, so a game can draw a cup, a newspaper or a brick in it. It is the middle of the hand in the avatar's own picture (the one
 * `buildAvatar` makes for the same config), so it moves with the pose, the view and the growth stage. Only the gestures have it; a walking pose is
 * `{}`, and a gesture of one arm has just that side's hand. Profile has one arm, the near one, listed as `right`.
 */
export function avatarHands(config: AvatarConfig = {}): AvatarHands {
    return composeAvatar(config).hands;
}

/**
 * Where an avatar rests on what it sits or lies on, in pixels from its picture's top-left corner: the seat of a sitting avatar (the hips, on a stool
 * or the edge of a bed, or the ground a floor-sitter is on), the middle of a lying one, the feet of a standing one. A game sets the picture so this point
 * is on the surface.
 */
export function avatarSeat(config: AvatarConfig = {}): Point {
    return composeAvatar(config).seat;
}

/** A layer cut across at a row (in the avatar's own pixels): the rows above it and the rows from it down, either of which may be empty. */
function cutLayer(l: Layer, row: number): { above?: Layer; below?: Layer } {
    const { sprite } = l;
    const at = Math.max(0, Math.min(sprite.height, row - (l.y + sprite.originY)));
    const part = (from: number, to: number): Layer | undefined =>
        to > from ? { ...l, sprite: { ...sprite, height: to - from, originY: sprite.originY + from, px: sprite.px.slice(from * sprite.width, to * sprite.width) } } : undefined;
    return { above: part(0, at), below: part(at, sprite.height) };
}

/** How far a bowed head turns forward in profile: about as far as a person bent over looking at the ground, in radians. */
const BOW = (55 * Math.PI) / 180;

/** How far the turned head sits lower than where the turn puts it, in pixels. */
const BOW_DROP = 2;

/** How many rows the hair hanging behind a bowed head is drawn up, to meet the turned head. */
const HAIR_REACH = 3;

/** A point turned about a pivot, forward (the way the figure faces: 1 for right, -1 for left) and down. */
const turned = (x: number, y: number, pivot: Point, forward: 1 | -1, angle = BOW): Point => {
    const dx = (x - pivot.x) * forward;
    const dy = y - pivot.y;
    return { x: pivot.x + forward * (dx * Math.cos(angle) - dy * Math.sin(angle)), y: pivot.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
};

/**
 * Bows a head (a picture of the head and hair alone) in profile: it is turned about the neck, forward and down, so the face points at the ground instead of
 * ahead. Each pixel of the turned head is taken from the pixel it came from, so the pixels stay square.
 */
function bowHead(head: Raster, pivot: Point, forward: 1 | -1): Raster {
    // Each pixel is looked at as a grid of smaller ones, and takes the colour most of them were: that keeps a line a line, where taking one pixel in the
    // middle turns it into dots. Something that covers half the pixel or more stays.
    const grid = 8;
    const px = new Uint8Array(head.px.length);
    const count = new Uint16Array(head.colors.length);
    for (let y = 0; y < head.height; y += 1)
        for (let x = 0; x < head.width; x += 1) {
            count.fill(0);
            let filled = 0;
            for (let j = 0; j < grid; j += 1)
                for (let i = 0; i < grid; i += 1) {
                    const from = turned(x + (i + 0.5) / grid, y + (j + 0.5) / grid - BOW_DROP, pivot, forward, -BOW);
                    const sx = Math.floor(from.x);
                    const sy = Math.floor(from.y);
                    if (sx < 0 || sx >= head.width || sy < 0 || sy >= head.height) continue;
                    const v = head.px[sy * head.width + sx];
                    if (v) {
                        count[v] += 1;
                        filled += 1;
                    }
                }
            if (filled < grid * grid * 0.5) continue;
            let best = 0;
            count.forEach((n, v) => {
                if (n > count[best]) best = v;
            });
            px[y * head.width + x] = best;
        }
    return { ...head, px };
}

/**
 * Draws again the outline of a scarf on a turned head. Turning the outline pixel by pixel leaves it uneven, so it is taken off and the edge of the cloth is
 * smoothed (a bump goes, a dent fills, twice over) and given one new pixel of outline all round it, over the empty cells and the outline of the face but not over the face.
 * The colours of the cloth and the face inside are left as they were turned.
 */
function tidyScarf(head: Raster, ink: { outline: string; fill: readonly string[] }, faceOutline: string): Raster {
    const { width, height } = head;
    const colors = [...head.colors];
    const indexOf = (c: string) => {
        const found = colors.indexOf(c);
        return found >= 0 ? found : colors.push(c) - 1;
    };
    const outline = indexOf(ink.outline);
    const base = indexOf(ink.fill[0]);
    const isFill = (v: number) => v !== 0 && ink.fill.includes(colors[v]);
    const px = new Uint8Array(head.px);
    const at = (a: ArrayLike<number>, x: number, y: number) => (x >= 0 && x < width && y >= 0 && y < height ? a[y * width + x] : 0);
    for (let i = 0; i < px.length; i += 1) if (px[i] === outline) px[i] = 0;
    const cloth = Uint8Array.from(px, (v) => (isFill(v) ? 1 : 0));
    const majority = (from: Uint8Array): Uint8Array => {
        const out = new Uint8Array(width * height);
        for (let y = 0; y < height; y += 1)
            for (let x = 0; x < width; x += 1) {
                let sum = 0;
                for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) sum += at(from, x + dx, y + dy);
                out[y * width + x] = sum >= 5 ? 1 : 0;
            }
        return out;
    };
    const smooth = majority(majority(cloth));
    for (let i = 0; i < px.length; i += 1) {
        if (cloth[i] && !smooth[i]) px[i] = 0;
        else if (!cloth[i] && smooth[i] && px[i] === 0) px[i] = base;
    }
    const faceEdge = colors.indexOf(faceOutline);
    for (let y = 0; y < height; y += 1)
        for (let x = 0; x < width; x += 1) {
            if (smooth[y * width + x]) continue;
            const v = px[y * width + x];
            if ((v === 0 || v === faceEdge) && at(smooth, x - 1, y) + at(smooth, x + 1, y) + at(smooth, x, y - 1) + at(smooth, x, y + 1) > 0) px[y * width + x] = outline;
        }
    return { ...head, colors, px };
}

/** Lays one picture over another of the same size, joining their colours. */
function overlay(base: Raster, top: Raster): Raster {
    const colors = [...base.colors];
    const px = new Uint8Array(base.px);
    for (let i = 0; i < px.length; i += 1) {
        const v = top.px[i];
        if (!v) continue;
        const at = colors.indexOf(top.colors[v]);
        px[i] = at >= 0 ? at : colors.push(top.colors[v]) - 1;
    }
    return { ...base, colors, px };
}

/** How many rows down from the top of the skin the blue of each `drain` reaches. */
const DRAIN_ROWS = { none: 0, high: 4, mid: 7, low: 11 } as const;
/** The colour a fraction of the way from one hex colour to another. */
function lerpHex(from: string, to: string, t: number): string {
    const channel = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
    return `#${[0, 1, 2].map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

function composeAvatar(config: AvatarConfig): { raster: Raster; hands: AvatarHands; seat: Point; bounds: Bounds } {
    const out = composeBase(config);
    const c = resolveAvatarConfig(config);
    const rows = c.drainTint === "natural" ? 0 : DRAIN_ROWS[c.drain];
    if (rows === 0) return out;
    // Each skin colour of the avatar's complexion has one in the tint. The top visible skin row (below the hair) is wholly the tint and each row down is a smaller
    // part of the way to it, so the blue lies over the skin and fades across the face.
    const from = tintedSkin(skinPalettes[c.skinTone], c.complexion);
    const to = tintedSkin(skinPalettes[c.skinTone], c.drainTint);
    const { width, px, colors } = out.raster;
    const pairs = (["base", "shadow", "highlight"] as const).map((k) => ({ index: colors.indexOf(from[k]), from: from[k], to: to[k] })).filter((p) => p.index >= 0);
    if (pairs.length === 0) return out;
    const isSkin = new Set(pairs.map((p) => p.index));
    let top = -1;
    for (let i = 0; i < px.length && top < 0; i += 1) if (isSkin.has(px[i])) top = Math.floor(i / width);
    if (top < 0) return out;
    const palette = [...colors];
    const shade = (pair: (typeof pairs)[number], row: number): number => {
        const colour = lerpHex(pair.from, pair.to, 1 - row / rows);
        const found = palette.indexOf(colour);
        if (found >= 0) return found;
        palette.push(colour);
        return palette.length - 1;
    };
    const next = new Uint8Array(px);
    for (let i = 0; i < px.length; i += 1) {
        const pair = pairs.find((p) => p.index === px[i]);
        const row = Math.floor(i / width) - top;
        if (pair && row < rows) next[i] = shade(pair, row);
    }
    return { ...out, raster: { ...out.raster, colors: palette, px: next } };
}

function composeBase(config: AvatarConfig): { raster: Raster; hands: AvatarHands; seat: Point; bounds: Bounds } {
    const resolved = resolveAvatarConfig(config);
    // A fallen avatar is drawn with its legs to the right and its face to the left, away from them; one facing right is that, mirrored.
    if (resolved.bodyPose === "prone" && resolved.headOrientation === "right") {
        const flip = { left: "right", right: "left", none: "none" } as const;
        const right = composeAvatar({ ...resolved, headOrientation: "left", drain: "none", headTurn: flip[resolved.headTurn], armSide: flip[resolved.armSide as "left" | "right"] ?? resolved.armSide });
        const { width, height, px } = right.raster;
        const mirrored = new Uint8Array(px.length);
        for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) mirrored[y * width + x] = px[y * width + width - 1 - x];
        const at = (h?: { x: number; y: number }) => (h ? { x: width - 1 - h.x, y: h.y } : undefined);
        const hands: AvatarHands = {};
        const l = at(right.hands.right), r = at(right.hands.left);
        if (l) hands.left = l;
        if (r) hands.right = r;
        return { ...right, raster: { ...right.raster, px: mirrored }, hands, seat: { x: width - 1 - right.seat.x, y: right.seat.y } };
    }
    // Cross-legged on the floor (splayed is the same, with the soles shown), pants are a lap like a skirt's: one flat fall of cloth over the crossed legs, not two legs with a seam between them.
    const c = resolved.bodyPose === "sitFloor" && (resolved.legs === "crossed" || resolved.legs === "splayed") && resolved.bottomStyle === "pants" ? { ...resolved, bottomStyle: "skirt" as const, skirtShape: "flowing" as const } : resolved;
    const o = c.headOrientation;
    // A bowed head is bent right forward. From the front or the back what shows is the back of the head (the face is to the ground), and the hair on top of the head is not seen; in profile it is the profile head, turned forward and down (see `bowHead`).
    const bowed = c.headPose === "bowed";
    // From the front or the back, a head turns to a profile. Seen in profile, it turns toward the viewer, to show its front, or away from them, to show its back.
    const turnedView: HeadOrientation | undefined =
        c.headTurn === "none" ? undefined : o === "left" || o === "right" ? (c.headTurn === o ? "back" : "front") : c.headTurn;
    const hv: HeadOrientation = turnedView ?? (bowed && (o === "front" || o === "back") ? "back" : o);
    const skin = rampSlots(tintedSkin(skinPalettes[c.skinTone], c.complexion));
    const hair = rampSlots(hairPalettes[c.hairColor]);
    const eyes = rampSlots(eyePalettes[c.eyeColor]);
    const clothesSlots = (color: ClothesColor | undefined) => rampSlots(clothesPalettes[color ?? c.clothesColor]);

    // Below the chin a younger body leaves rows out, so every layer is set down with the stage's cut rows taken out of it.
    const stage = c.growthStage;
    // Parts that are put at fixed rows rather than cut (the eyes, mouth and bubbles) move down the picture with the rows taken out above them.
    // The parts of the head (and the hair) are narrowed too, for a child.
    const columns = headColumns(stage, o);
    const settled = (ls: readonly Layer[]): Layer[] =>
        droppedRows[stage].length === 0 ? [...ls] : ls.map((l) => ({ ...l, x: shiftedColumn(l.x, columns), y: shiftedRow(l.y, droppedRows[stage]) }));
    const layer = (mask: PixelMask, slots: readonly string[], x: number, y: number, onHead = false, view: HeadOrientation = onHead ? hv : o): Layer => {
        const squashed = squashCached(mask, x, y, stage, view, onHead);
        return { sprite: shadedSprite(squashed.mask), slots, x: squashed.x, y: squashed.y };
    };

    // A headscarf covers the hair, whatever its style, so no hair is drawn under it.
    const scarf = c.hairAccessory === "headscarf";
    // Hair drawn from behind for a head bowed from the front is turned about, so it hangs the way it does from the front: a tail on the left stays on the left.
    const hairFor = (view: HeadOrientation, mirrored = false): readonly HairLayer[] => {
        if (scarf) return [];
        const layers = resolveHairLayers(c.frontHairStyle, c.backHairStyle, c.hairLength, c.hairDrape, view);
        if (!mirrored) return layers;
        return layers.map((h) => ({
            ...h,
            mask: mirrorMask(h.mask),
            offsetX: 13 - h.offsetX - h.mask[0].length,
            ...(h.tie ? { tie: { ...h.tie, x: 12 - h.tie.x, ...(h.tie.tilt ? { tilt: h.tie.tilt === "slash" ? ("backslash" as const) : ("slash" as const) } : {}) } } : {})
        }));
    };
    const hairLayers = hairFor(hv, bowed && o === "front");
    // In a walking pose the lower hair swishes. The size covers both swings, so the avatar keeps it in every pose.
    const hairIn = (pose: LegPose) => hairLayers.map((h) => swingLayer(h, pose, hv));
    const hairNow = hairIn(c.legPose);
    const topDefinition = (c.topStyle === "top" ? topOf(c.topLength, c.sleeveLength, c.collar) : topStyles[c.topStyle]) as GarmentDefinition;
    const piece = (layers: readonly GarmentLayer[], color: ClothesColor | undefined) => {
        const slots = clothesSlots(color);
        return layers.map((l) => ({ ...l, slots }));
    };
    // A long skirt hangs over the tops of the shoes, so then the shoes are drawn before it, with the clothes on the body.
    // A flowing or pleated skirt sways in a walking pose.
    const bottomDefinition = (c.bottomStyle === "skirt" ? skirtStyles[c.skirtShape][c.bottomLength] : c.bottomStyle === "pants" ? pantsStyles[c.bottomLength] : bottomStyles[c.bottomStyle]) as GarmentDefinition;
    // An ankle-length skirt stops just above the feet, so only the last row of the legs and shoes shows under it, and a
    // floor-length one covers them, so there are no shoes or legs to draw.
    const coversFeet = bottomDefinition.coversFeet === true;
    const feetOnly = bottomDefinition.showsOnlyFeet === true;
    const underSkirt = bottomDefinition.hangsOverShoes === true || feetOnly;
    const lastRow = (mask: PixelMask): PixelMask => mask.map((row, y) => (y === mask.length - 1 ? row : "0".repeat(row.length)));
    // Sitting on the floor the shoes are taken off and put back at the ends of the legs, which needs them told from the clothes: drawn in colours of their own (and
    // put back as they were), so a shoe the colour of a dress is not taken for the dress.
    const markShoes = c.bodyPose === "sitFloor" && c.shoeStyle !== "none";
    const SHOE_MARKS = ["", "#fe0001", "#fe0002", "#fe0003", "#fe0004"] as const;
    const shoes = (coversFeet ? [] : piece(garmentLayersFor(shoeStyles[c.shoeStyle], o), c.shoeColor)).map((g) => ({
        ...g,
        legs: true as const,
        ...(markShoes ? { slots: SHOE_MARKS } : {}),
        ...(underSkirt ? { placement: "overBody" as const } : {}),
        ...(feetOnly ? { mask: lastRow(g.poses?.[c.legPose] ?? g.mask), poses: undefined } : {})
    }));
    // The later a layer, the nearer the front. A top that reaches the bottom is over it unless it is tucked in. A shorter top is
    // drawn before the bottom, as it always was: the two only meet in the row of outline between them, which the bottom's wins.
    const topOverBottom = c.topStyle === "top" && topMeetsBottom(c.topLength) && c.tuck === "untucked";
    // A tunic hangs past a short bottom. Worn over one, it ends under the shoes, which the floor pose takes off along with what is under them; as a one-piece it is
    // over the shoes, so on the floor it would leave a row more than the same avatar tucked or untucked. Sitting on the floor, seen from the front or the back, it ends where the bottom does (in profile the legs are drawn another way and already match).
    const trimmedToBottom = (layers: readonly GarmentLayer[]): readonly GarmentLayer[] => {
        if (c.bodyPose !== "sitFloor" || (o !== "front" && o !== "back")) return layers;
        const end = Math.max(...garmentLayersFor(bottomDefinition, o).map((l) => l.offsetY + l.mask.length));
        const cut = (mask: PixelMask, offsetY: number): PixelMask => mask.slice(0, Math.max(0, end - offsetY));
        return layers.map((l) =>
            l.placement !== "overBody"
                ? l
                : { ...l, mask: cut(l.mask, l.offsetY), ...(l.poses && { poses: Object.fromEntries(Object.entries(l.poses).map(([pose, m]) => [pose, cut(m, l.offsetY)])) as Record<LegPose, PixelMask> }) }
        );
    };
    const garmentsFor = (pose: LegPose) => {
        // A one-piece is a single garment, shaded as one, so it has no outline where the top meets the bottom, in the top colour.
        if (c.tuck === "onePiece") {
            const whole = piece(trimmedToBottom(garmentLayersFor(onePieceOf(topDefinition, bottomDefinition), o)).map((l) => swingLayer(l, pose, o)), c.topColor);
            return [...(underSkirt ? shoes : []), ...whole, ...(underSkirt ? [] : shoes)];
        }
        const top = piece(garmentLayersFor(topDefinition, o), c.topColor);
        const bottom = piece(garmentLayersFor(bottomDefinition, o).map((l) => swingLayer(l, pose, o)), c.bottomColor).map((l) => ({ ...l, legs: true as const }));
        return topOverBottom ? [...(underSkirt ? shoes : []), ...bottom, ...top, ...(underSkirt ? [] : shoes)] : [...top, ...(underSkirt ? shoes : []), ...bottom, ...(underSkirt ? [] : shoes)];
    };
    const garments = garmentsFor(c.legPose);

    // A gesture of one arm leaves the other arm resting, as it is in the `down` pose, with its sleeve; from the front and the back the side of the
    // gesture is cut from the resting arm, the sleeve and the hand. In profile there is one arm and the gesture takes it.
    const oneArm = isGesturePose(c.armPose) && oneArmGestures.has(c.armPose) && (o === "front" || o === "back");
    const gestureOnViewersLeft = (c.armSide === "right") === (o === "front");
    const withoutGestureSide = (mask: PixelMask): PixelMask =>
        !oneArm ? mask : mask.map((row) => [...row].map((ch, i) => (gestureOnViewersLeft ? (i < 6 ? "0" : ch) : i > 6 ? "0" : ch)).join(""));
    const garmentPose = oneArm ? "down" : c.armPose;
    // What is worn on the legs (pants, a skirt, shoes) goes with them when the body leans.
    const wornOnLegs = new Set<Layer>();
    const garmentsAt = (placement: GarmentPlacement) =>
        garments
            .filter((g) => g.placement === placement && (!g.armPoses || g.armPoses.includes(garmentPose)))
            .map((g) => {
                const placed = layer(g.armPoses ? withoutGestureSide(g.poses?.[c.legPose] ?? g.mask) : (g.poses?.[c.legPose] ?? g.mask), g.slots, g.offsetX, g.offsetY);
                if ("legs" in g) wornOnLegs.add(placed);
                return placed;
            });
    const hairBody = [hair[SLOT.base], hair[SLOT.shadow], hair[SLOT.highlight]];
    // A texture widens the mask on both sides, so the layer moves left by the same amount to stay in place.
    const hairLayer = (h: HairLayer): Layer => ({
        ...layer(textureMask(h.mask, c.hairTexture), hair, h.offsetX - texturePad(c.hairTexture), h.offsetY, true),
        ...(h.blends ? { noOutlineOver: hairBody, noHighlightOver: hairBody } : {})
    });
    // An accessory sits where a tail is tied, in the same group as the tail and just after it.
    const accessorySlots = rampSlots(clothesPalettes[c.hairAccessoryColor ?? c.clothesColor]);
    // An accessory is small, so it moves with the head but is never cut. A headscarf covers the whole head, so it is cut as the hair is.
    const flatLayer = (mask: PixelMask, outlined: boolean, x: number, y: number, cut = false): Layer => {
        const placed = cut ? squashCached(mask, x, y, stage, hv, true) : { mask, x: shiftedColumn(x, columns), y: shiftedRow(y, droppedRows[stage]) };
        return { sprite: flatSprite(placed.mask, outlined), slots: accessorySlots, x: placed.x, y: placed.y };
    };
    const accessoryLayers = (h: HairLayer): Layer[] => {
        if (c.hairAccessory === "none" || c.hairAccessory === "headscarf" || !h.tie) return [];
        const { mask, above, tilted, outlined } = accessoryParts[c.hairAccessory];
        const { x, y, tilt } = h.tie;
        // A band slants across a sloping tail, through the tie point; anything else lies flat, centred on it.
        if (tilt) {
            const width = tilted.mask[0].length;
            return tilt === "slash"
                ? [flatLayer(tilted.mask, outlined, x - tilted.centre, y - tilted.up)]
                : [flatLayer(mirrorMask(tilted.mask), outlined, x - (width - 1 - tilted.centre), y - tilted.up)];
        }
        return [flatLayer(mask, outlined, x - Math.floor(mask[0].length / 2), y - above)];
    };
    // An accessory goes just after its tail, or just before it where the tail falls over the tie.
    // The scarf is worn over the head and shoulders, over the clothes and everything else.
    // A loose end of it sways in a walking pose, as a tail of hair does.
    const scarfAt = (pose: LegPose, view: HeadOrientation = hv): Layer => {
        const scarfRow = headscarfSwingRows[c.headscarfStyle]?.[view];
        const top = ANCHOR.head.y + headscarfOffset.y;
        const base = { mask: maskForView(headscarfMasks[c.headscarfStyle], view), offsetX: ANCHOR.head.x + headscarfOffset.x, offsetY: top, ...(scarfRow === undefined ? {} : { swing: { pivot: top + scarfRow } }) };
        const placed = swingLayer(base, pose, o);
        return flatLayer(placed.mask, true, placed.offsetX, placed.offsetY, true);
    };
    const withAccessory = (h: HairLayer): Layer[] => (h.tie?.under ? [...accessoryLayers(h), hairLayer(h)] : [hairLayer(h), ...accessoryLayers(h)]);
    const hairAt = (placement: HairLayer["placement"]) => hairNow.filter((h) => h.placement === placement).flatMap(withAccessory);

    const legs = layer(feetOnly ? lastRow(maskForView(legsFrames[c.legPose], o)) : maskForView(legsFrames[c.legPose], o), skin, ANCHOR.legs.x, ANCHOR.legs.y);
    const torso = layer(maskForView(torsoMasks, o), skin, ANCHOR.torso.x, ANCHOR.torso.y);
    const inProfile = o === "left" || o === "right";
    // In a walking pose, from the front the arm that has come in close to the body is drawn over the clothes, and from
    // behind both are, so that no sleeve is left over a hidden arm.
    const armsMask = withoutGestureSide(maskForView(armsFrames[c.legPose], o));
    const over = armOver(c.legPose, o);
    const walking = over !== undefined;
    const armSplit = splitHalves(armsMask, o === "front" ? over : undefined);
    const arms = layer(o === "back" && walking ? armSplit.side : armSplit.rest, skin, ANCHOR.arms.x, ANCHOR.arms.y);
    // Where that arm lies over the top or the bottom it has no outline of its own, so it is not boxed in against the body.
    const clothesUnder = [...clothesSlots(c.topColor), ...clothesSlots(c.bottomColor)].filter(Boolean);
    const armOverClothes = !walking ? [] : [{ ...layer(o === "back" ? armSplit.rest : armSplit.side, skin, ANCHOR.arms.x, ANCHOR.arms.y), noOutlineOver: clothesUnder }];
    // The hands are drawn over the clothes, so an arm swung in front has its hand overlapping the body. From behind the
    // arm is over the hand, so the hand goes under it, except the hand of an arm swung back toward the viewer.
    const handMask = withoutGestureSide(maskForView(handsFrames[c.legPose], o));
    const behind = o === "back" ? backHands(handMask, over) : undefined;
    const hands = layer(behind ? behind.over : handMask, skin, ANCHOR.arms.x, ANCHOR.arms.y);
    const handsUnder = behind ? [layer(behind.under, skin, ANCHOR.arms.x, ANCHOR.arms.y)] : [];
    // A child's head from the front or the back is a shape of its own, with cheeks that round out, set where the adult's would be after its rows
    // and columns are cut. Any other head is the adult's, cut for its stage.
    const headAt = (view: HeadOrientation): Layer =>
        stage === "child" && (view === "front" || view === "back")
            ? { sprite: shadedSprite(headFrontChildMask), slots: skin, x: shiftedColumn(ANCHOR.head.x, headColumns(stage, view)), y: shiftedRow(ANCHOR.head.y, droppedRows[stage]) }
            : layer(maskForView(headMasks, view), skin, ANCHOR.head.x, ANCHOR.head.y, true, view);
    // Loose hair frames the face, so the head has no outline where it sits against that hair.
    const head: Layer = {
        ...headAt(hv),
        ...(isLooseHair(c.backHairStyle) && c.hairLength !== "bald" ? { noOutlineOver: hairBody } : {})
    };
    // The back of the head has no face. In profile one eye sits near the face side of the head.
    const eyeLayers: Layer[] = settled(
        c.eyePose === "closed" || (c.eyePose === "wink" && hv !== "front")
            ? closedEyes(hv, skin[SLOT.outline], c.eyePose === "closed" && c.expression === "frown")
            : c.eyePose === "happy"
              ? happyEyes(hv, skin[SLOT.outline])
              : c.eyePose === "wink"
                ? [{ sprite: eyesSprites.frontRight, slots: eyes, x: EYES_FRONT_X, y: EYES_Y }, ...winkLid(skin[SLOT.outline])]
                : hv === "front"
              ? [{ sprite: eyesSprites.front, slots: eyes, x: EYES_FRONT_X, y: EYES_Y }]
              : hv === "back"
                ? []
                : [{ sprite: eyesSprites.side, slots: eyes, x: hv === "right" ? EYE_SIDE_X : EYE_SIDE_LEFT_X, y: EYES_Y }]
    ).map((l) => ({ ...l, y: l.y + eyesLowerBy[stage] }));
    // An open mouth, a tongue and a snot bubble go over the face, and a lowered head (all the parts of it, hair included) is moved down and, in profile,
    // forward, while the body stays where it is.
    const blushInk = blushColour(skin[SLOT.base]);
    const faced = settled(faceLayers(c, hv, blushInk));
    const down = c.headPose === "lowered" ? loweredBy(o) : c.headPose === "bowed" && !inProfile ? bowedBy(o) : { x: 0, y: 0 };
    const moved = (ls: readonly Layer[], by = down): Layer[] => (by.x === 0 && by.y === 0 ? [...ls] : ls.map((l) => ({ ...l, x: l.x + by.x, y: l.y + by.y })));

    // A gesture replaces the walking arms and hands with its own: the bare arm, the sleeve (the top's own, cut to its length) and the hand.
    const gesture = isGesturePose(c.armPose) ? gestureFigure(c.armPose, c.armSide, (o === "left" || o === "right") && c.headTurn !== "none" ? hv : o) : undefined;
    const GESTURE_Y = ANCHOR.arms.y;
    const gestureAt = (m: PlacedMask | undefined, slots: readonly string[]): Layer[] => (m ? [layer(m.mask, slots, ANCHOR.arms.x + m.x, GESTURE_Y + m.y)] : []);
    const sleeveOf = c.topStyle === "top" && c.sleeveLength !== "none" ? gesture?.sleeves[c.sleeveLength as "cap" | "short" | "long"] : undefined;
    const sleeveSlots = clothesSlots(c.topColor);
    // A turned head carries the arms that hold it: the arms and hands shift a pixel the way the head turns. The arm on the side the face turns
    // toward (the viewer's left when it turns left) is behind the head; the other is in front of it.
    const turnDir = c.headTurn === "left" ? -1 : c.headTurn === "right" ? 1 : 0;
    const armTurn = o === "front" || o === "back" ? turnDir : 0;
    // Seen from behind, the head turned to a profile has its face on one side: the arm there is the front one, over the head, and the other is behind it.
    const splitArms = o === "front" || o === "back" ? turnDir : 0;
    const armCentre = gesture && gesture.hands.left && gesture.hands.right ? (gesture.hands.left[0] + gesture.hands.right[0]) / 2 : undefined;
    const armPart = (m: PlacedMask | undefined, far: boolean): PlacedMask | undefined => {
        if (!m || armCentre === undefined || splitArms === 0) return far ? undefined : m;
        const behindRight = o === "back" ? splitArms < 0 : splitArms > 0;
        const keep = (col: number) => ((m.x + col >= armCentre) === behindRight) === far;
        return { ...m, mask: m.mask.map((row) => [...row].map((ch, col) => (keep(col) ? ch : "0")).join("")) };
    };
    // The arm behind the head goes the other way, inward, as it is turned towards the back.
    const gestureArmOf = (far: boolean): Layer[] =>
        gesture
            ? [...gestureAt(armPart(gesture.arm, far), skin), ...gestureAt(armPart(sleeveOf, far), sleeveSlots), ...gestureAt(armPart(gesture.hand, far), skin)].map((l) => ({ ...l, x: l.x + (far ? -armTurn : armTurn) }))
            : [];
    const gestureArm = gestureArmOf(false);
    const gestureArmFar = splitArms === 0 ? [] : gestureArmOf(true);

    // Lying down, an emote is not turned with the body: it is set upright above the head afterwards.
    const lyingDown = c.bodyPose === "lie";
    // A bowed head takes the hair about it down (or round, in profile), but the hair that hangs from it, below the head, stays behind the shoulders where it was.
    const hairCut = head.y + head.sprite.originY + head.sprite.height - 1;
    // Hair that starts below the middle of the head is the length hanging off it (it stays on the shoulders); the rest is cut at the chin.
    const hangsFrom = head.y + head.sprite.originY + Math.floor(head.sprite.height / 2);
    const hairPieces = (placement: HairLayer["placement"]) =>
        hairAt(placement).map((l) => (l.y + l.sprite.originY >= hangsFrom ? { below: l } : cutLayer(l, hairCut)));
    const hairHead = (placement: HairLayer["placement"]): Layer[] => (bowed ? hairPieces(placement).flatMap((p) => (p.above ? [p.above] : [])) : hairAt(placement));
    // In profile the head turns forward and leaves a gap above the hanging hair, so the hair is drawn up from its first row to meet the head: it falls from the head's back.
    const reach = (l: Layer): Layer => {
        if (!(bowed && inProfile)) return l;
        const { sprite } = l;
        const px = new Uint8Array([...Array.from({ length: HAIR_REACH }, () => [...sprite.px.slice(0, sprite.width)]).flat(), ...sprite.px]);
        return { ...l, sprite: { ...sprite, height: sprite.height + HAIR_REACH, originY: sprite.originY - HAIR_REACH, px } };
    };
    const hairHung: Layer[] = bowed ? (["behindBody", "behindHead", "front", "top"] as const).flatMap((placement) => hairPieces(placement).flatMap((p) => (p.below ? [reach(p.below)] : []))) : [];
    const headParts: Layer[] = moved([...(bowed ? hairHead("behindBody") : []), ...hairHead("behindHead"), head, ...eyeLayers, ...faced, ...hairHead("front")]);
    // The hair on top, drawn over everything from behind: with the head when it is bowed.
    const hairTop: Layer[] = moved(hairHead("top"));
    const emoteOver: Layer[] = lyingDown ? [] : moved(settled(emoteLayers(c.emote, o)));
    // Seen from behind, a head bent forward is on the far side of the body, so the body is in front of it.
    const headBehind = bowed && o === "back";
    // The scarf goes with the head: it is lowered with it and, bowed in profile, turned with it.
    // The hanging part of the scarf (its loose end, which begins two rows under the head, below the wrap under the chin) stays where it is when the head
    // moves; the part about the head goes with it. A head bowed from the front is drawn from behind, but the end of the scarf hangs where it did, on the
    // side it hangs from the front.
    const scarfOver: Layer[] = (() => {
        if (!scarf) return [];
        const whole = scarfAt(c.legPose);
        if (down.x === 0 && down.y === 0) return [whole];
        const cutAt = head.y + head.sprite.originY + head.sprite.height + 1;
        const { above } = cutLayer(whole, cutAt);
        const { below } = cutLayer(hv === o ? whole : scarfAt(c.legPose, o), cutAt);
        return [...(below ? [below] : []), ...(above ? moved([above]) : [])];
    })();
    // A head bowed from the front is all scarf, so the last row of the face shows below it: the chin, a pixel high.
    const chin: Layer[] = (() => {
        if (!(scarf && bowed && o === "front")) return [];
        const squashed = squashCached(lastRow(maskForView(headMasks, "front")), ANCHOR.head.x, ANCHOR.head.y, stage, "front", true);
        return moved([{ sprite: flatSprite(squashed.mask, false), slots: skin, x: squashed.x, y: squashed.y }]);
    })();
    const hairBehind: Layer[] = bowed ? [] : moved(hairAt("behindBody"));
    const layers: Layer[] = [
        ...(headBehind ? [...headParts, ...scarfOver, ...hairTop] : []),
        ...hairHung,
        ...hairBehind,
        ...garmentsAt("behindBody"),
        ...(coversFeet ? [] : [legs]),
        torso,
        // In profile the arm hangs in front of the torso, so it goes over the clothes on the body.
        ...(gesture && !oneArm ? [] : handsUnder),
        ...(inProfile || (gesture && !oneArm) ? [] : [arms]),
        ...garmentsAt("overBody"),
        ...(gesture && !oneArm ? [] : inProfile ? [arms] : armOverClothes),
        ...garmentsAt("overArms"),
        ...(oneArm ? [hands] : []),
        ...(gesture ? (gesture.overHead ? gestureArmFar : gestureArm) : [hands]),
        // Seen from behind, a hand raised to the face is on the far side of the head, so the head (and its scarf) is over it.
        ...(gesture?.overHead && o === "back" && splitArms === 0 ? gestureArm : []),
        ...(headBehind ? [] : [...headParts, ...scarfOver, ...chin]),
        // A hand raised to the head (wiping the brow, drinking) is over the scarf too.
        ...(gesture?.overHead && (o !== "back" || splitArms !== 0) ? gestureArm : []),
        ...garmentsAt("overlay"),
        ...(headBehind ? [] : hairTop),
        // An emote is over everything, set about the head as it is (a lowered head takes it down too).
        ...emoteOver
    ];

    // A standing body leans in parts, each moved over whole so none is bent: the head with its hair, scarf and mark, the body, and the legs with what is worn on them.
    const prone = c.bodyPose === "prone";
    const leaning = c.bodyPose === "stand" && (c.lean === "left" || c.lean === "right") && !(bowed && inProfile);
    const toward = c.lean === "left" ? -1 : 1;
    const leanShift = leaning ? { head: (toward < 0 ? LEAN_SHIFT.head : LEAN_SHIFT.headRight) * toward, body: toward * LEAN_SHIFT.body, legs: toward * LEAN_SHIFT.legs } : { head: 0, body: 0, legs: 0 };
    const onHead = new Set<Layer>([...headParts, ...scarfOver, ...chin, ...hairTop, ...hairHung, ...hairBehind, ...emoteOver]);
    const leant = !leaning ? layers : layers.map((l) => ({ ...l, x: l.x + (l === legs || wornOnLegs.has(l) ? leanShift.legs : onHead.has(l) ? leanShift.head : leanShift.body) }));

    // Bounds include every candidate layer (even pose-hidden ones) and the front-view body, so the
    // avatar keeps the same size and alignment across poses and when it turns.
    // A pose that moves or adds to the face makes room for the most of what it adds in every frame, so the picture does not shift as a cycle plays; an
    // avatar with none of them is the size it always was. A lowered head makes room for the head both ways, a bubble for a large one at either nostril,
    // and a tongue out for the tongue.
    const headAndHair = [head, ...(scarf ? [scarfAt(c.legPose)] : []), ...[...hairLayers, ...hairIn("contactLeft"), ...hairIn("contactRight")].flatMap(withAccessory)];
    const still = { x: 0, y: 0 };
    // A cycle that bows the head turns it from the front to the back and leans it in profile, so every frame makes room for all of it.
    const headRoom = c.cycleRoom !== "off" ? [...headAndHair, ...((c.cycleRoom === "turn" ? ["front", "back", "left", "right"] : ["front", "back"]) as HeadOrientation[]).flatMap((view) => [headAt(view), ...(scarf ? [scarfAt(c.legPose, view)] : []), ...hairFor(view).flatMap(withAccessory), ...(view === "back" ? hairFor(view, true).flatMap(withAccessory) : [])])] : headAndHair;
    // The head bowed in profile turns about the neck, which takes it forward and down: the picture makes room for where all of it goes.
    const forward = o === "right" ? 1 : -1;
    const neck: Point = { x: head.x + head.sprite.originX + head.sprite.width / 2, y: head.y + head.sprite.originY + head.sprite.height - 1 };
    const bowRoom: Layer = (() => {
        // Only what is above the neck turns (the drape of a scarf below it stays on the shoulders), so the room is for that.
        const whole = layerBounds(headRoom);
        const b = { ...whole, height: Math.max(1, Math.min(whole.y + whole.height, neck.y + 1) - whole.y) };
        const corners = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => turned(x, y, neck, forward));
        const x0 = Math.floor(Math.min(...corners.map((p) => p.x)));
        const y0 = Math.floor(Math.min(...corners.map((p) => p.y)));
        const x1 = Math.ceil(Math.max(...corners.map((p) => p.x)));
        const y1 = Math.ceil(Math.max(...corners.map((p) => p.y))) + BOW_DROP;
        return { sprite: flatSprite(Array.from({ length: y1 - y0 }, () => "1".repeat(x1 - x0)), false), slots: accessorySlots, x: x0, y: y0 };
    })();
    const roomFor = (poses: Parameters<typeof faceLayers>[0], by: { x: number; y: number }) => [...moved(settled(faceLayers(poses, o, blushInk)), by), ...moved(settled(faceLayers({ ...poses, snotNostril: "right" }, o, blushInk)), by)];
    const faceRoom = [
        ...(bowed || c.cycleRoom !== "off" ? (inProfile ? [...moved(headRoom, still), bowRoom] : [...moved(headRoom, bowedBy(o)), ...moved(headRoom, still)]) : []),
        ...(c.headPose === "lowered" || c.cycleRoom !== "off" ? [...moved(headRoom, loweredBy(o)), ...moved(headRoom, still), ...roomFor({ mouthPose: "open", tonguePose: "out", snot: "large", snotNostril: "left" }, loweredBy(o))] : []),
        ...(c.snot !== "none" ? roomFor({ mouthPose: "closed", tonguePose: "in", snot: "large", snotNostril: "left" }, still) : []),
        ...(c.tonguePose === "out" ? roomFor({ mouthPose: "open", tonguePose: "out", snot: "none", snotNostril: "left" }, still) : [])
    ];
    // The room every gesture needs, so the picture is one size whichever the arms do.
    const room = gestureRoom(o);
    const gestureRoomLayers = isGesturePose(c.armPose) ? gestureAt({ mask: Array.from({ length: room.y1 - room.y0 }, () => "1".repeat(room.x1 - room.x0)), x: room.x0, y: room.y0 }, skin) : [];
    const grown = layerBounds([
        ...faceRoom,
        ...gestureRoomLayers,
        ...((c.emote !== "none" || c.cycleRoom !== "off") && !lyingDown ? moved(settled(allEmoteLayers(o)), still) : []),
        layer(maskForView(legsFrames.neutral, "front"), skin, ANCHOR.legs.x, ANCHOR.legs.y, false, "front"),
        layer(maskForView(torsoMasks, "front"), skin, ANCHOR.torso.x, ANCHOR.torso.y, false, "front"),
        layer(maskForView(armsFrames.neutral, "front"), skin, ANCHOR.arms.x, ANCHOR.arms.y, false, "front"),
        headAt("front"),
        legs,
        torso,
        arms,
        head,
        ...(scarf ? [scarfAt("contactLeft"), scarfAt("contactRight")] : []),
        ...[...hairLayers, ...hairIn("contactLeft"), ...hairIn("contactRight")].flatMap(withAccessory),
        ...[...garments, ...garmentsFor("contactLeft"), ...garmentsFor("contactRight")].map((g) => layer(g.mask, g.slots, g.offsetX, g.offsetY))
    ]);
    // A cycle's picture is wider than the plain avatar's, and a game that sets pictures down by their middle would move the avatar when the cycle begins. So the room
    // is made the same on both sides of the plain avatar: its middle is the picture's middle, and the avatar stays where it stands.
    const roomed: Bounds = (() => {
        if (c.cycleRoom === "off") return grown;
        // A head that may turn makes room for the picture it makes turned both ways.
        const turned = c.cycleRoom === "turn" ? (["left", "right"] as const).map((headTurn) => composeAvatar({ ...c, headTurn, cycleRoom: "on" }).bounds) : [];
        const wide = turned.reduce<Bounds>((b, t) => ({ x: Math.min(b.x, t.x), y: Math.min(b.y, t.y), width: Math.max(b.x + b.width, t.x + t.width) - Math.min(b.x, t.x), height: Math.max(b.y + b.height, t.y + t.height) - Math.min(b.y, t.y) }), grown);
        const plain = composeAvatar({ ...c, headPose: "level", armPose: "down", emote: "none", bodyPose: "stand", lean: "none", headTurn: "none", cycleRoom: "off" }).bounds;
        const pad = Math.max(0, plain.x - Math.min(plain.x, wide.x), Math.max(plain.x + plain.width, wide.x + wide.width) - (plain.x + plain.width));
        // Standing, nothing goes under the feet: the room a turned head takes is only a box about it, and its corner can reach lower than the ground, which would lift the avatar.
        const bottom = c.bodyPose === "stand" ? plain.y + plain.height : Math.max(grown.y + grown.height, plain.y + plain.height);
        return { x: plain.x - pad, width: plain.width + 2 * pad, y: Math.min(wide.y, plain.y), height: bottom - Math.min(wide.y, plain.y) };
    })();
    // A leaning body has room each side for how far the head goes, so the feet stay near the picture's middle.
    const bounds: Bounds = leaning ? { ...roomed, x: roomed.x - LEAN_SHIFT.head, width: roomed.width + 2 * LEAN_SHIFT.head } : roomed;

    const handsAt: AvatarHands = {};
    if (gesture) {
        for (const side of ["left", "right"] as const) {
            const at = gesture.hands[side];
            if (at) handsAt[side] = { x: ANCHOR.arms.x + at[0] - bounds.x + leanShift.body, y: shiftedRow(GESTURE_Y + at[1], droppedRows[stage]) - bounds.y };
        }
    }
    // The turned head, with the part of the scarf above the neck; the drape of the scarf below it stays on the shoulders, over the body.
    function bowedFigure(): Raster {
        const pivot = { x: neck.x - bounds.x, y: neck.y - bounds.y };
        const rows = (r: Raster, from: number, to: number): Raster => {
            const px = new Uint8Array(r.px);
            for (let y = 0; y < r.height; y += 1) if (y < from || y >= to) px.fill(0, y * r.width, (y + 1) * r.width);
            return { ...r, px };
        };
        const body = composeSprites(layers.filter((l) => !emoteOver.includes(l) && !headParts.includes(l) && !hairTop.includes(l) && !scarfOver.includes(l)), bounds);
        const cloth = composeSprites(scarfOver, bounds);
        const neckRow = Math.round(pivot.y);
        const turnedBare = bowHead(overlay(composeSprites([...headParts, ...hairTop], bounds), rows(cloth, 0, neckRow)), pivot, forward);
        const turnedHead = scarf ? tidyScarf(turnedBare, { outline: accessorySlots[SLOT.outline], fill: [accessorySlots[SLOT.base], accessorySlots[SLOT.shadow], accessorySlots[SLOT.highlight]] }, skin[SLOT.outline]) : turnedBare;
        return overlay(overlay(overlay(body, rows(cloth, neckRow, cloth.height)), turnedHead), composeSprites(emoteOver, bounds));
    }
    // A head bowed in profile is turned in the picture, and the mark (a sweatdrop) is set over it afterwards, upright.
    const bowing = bowed && inProfile;
    if (prone) {
        // Fallen: the head, in front, over half of the body upright below it, and the arms along the ground.
        const bare = (r: Raster): Raster => r;
        const notBody = new Set<Layer>([...onHead, ...(gesture ? gestureArm : []), arms, hands, ...handsUnder, ...armOverClothes]);
        const bodyAll = composeSprites(layers.filter((l) => !notBody.has(l)), bounds);
        const behindHair = (l: Layer) => hairBehind.includes(l) || hairHung.includes(l);
        const headAll = composeSprites(layers.filter((l) => onHead.has(l) && !behindHair(l)), bounds);
        const hairAll = composeSprites(layers.filter(behindHair), bounds);
        const crop = (r: Raster): { r: Raster; x: number; y: number } => {
            let x0 = r.width, y0 = r.height, x1 = -1, y1 = -1;
            for (let i = 0; i < r.px.length; i += 1) if (r.px[i]) { const x = i % r.width, y = Math.floor(i / r.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            const w = x1 - x0 + 1, h = y1 - y0 + 1;
            const px = new Uint8Array(w * h);
            for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) px[y * w + x] = r.px[(y0 + y) * r.width + x0 + x];
            return { r: { width: w, height: h, colors: r.colors, px }, x: x0, y: y0 };
        };
        // Prone: the head in front, over half of the torso upright, with the legs stretched out along the ground from it (the near leg only) and the arms in front.
        const cropped = crop(bare(bodyAll));
        const legsRow = Math.max(1, shiftedRow(ANCHOR.legs.y, droppedRows[stage]) - bounds.y - cropped.y);
        const full = cropped.r;
        const torso: Raster = { ...full, height: Math.ceil(legsRow / 2), px: full.px.slice(0, Math.ceil(legsRow / 2) * full.width) };
        // The legs, turned so the hips are on the left and the feet to the right, one of them hidden behind the other.
        const legRows = full.height - legsRow;
        const legPx = new Uint8Array(full.width * legRows);
        for (let y = 0; y < legRows; y += 1) for (let x = 0; x < Math.ceil(full.width / 2); x += 1) legPx[y * full.width + x] = full.px[(legsRow + y) * full.width + x];
        const turnedLegs = new Uint8Array(full.width * legRows);
        for (let y = 0; y < full.width; y += 1) for (let x = 0; x < legRows; x += 1) turnedLegs[y * legRows + x] = legPx[x * full.width + (full.width - 1 - y)];
        const flatLegs = legRows > 0 ? crop({ width: legRows, height: full.width, colors: full.colors, px: turnedLegs }).r : undefined;
        // Only the foot (the shoe, the last three columns of the leg) is tilted, about 20 degrees, and set a pixel below the ground, the hands' bottom row: the toe is the lowest.
        const FOOT_RAISE = [0, 0, -1];
        const legs: Raster | undefined = flatLegs && (() => {
            const h = flatLegs.height + 1;
            const out = new Uint8Array(flatLegs.width * h);
            for (let y = 0; y < flatLegs.height; y += 1) {
                for (let x = 0; x < flatLegs.width; x += 1) {
                    const raise = FOOT_RAISE[x - (flatLegs.width - FOOT_RAISE.length)] ?? 0;
                    out[(y - raise) * flatLegs.width + x] = flatLegs.px[y * flatLegs.width + x];
                }
            }
            return { ...flatLegs, height: h, px: out };
        })();
        const headCrop = crop(headAll);
        const headImg = headCrop.r;
        // The head is set by its face, not by everything about it: long hair or a headscarf hangs below the chin, and would otherwise lift the head off the body.
        const face = moved([head])[0];
        const chinRow = face.y + face.sprite.originY + face.sprite.height - 1 - bounds.y - headCrop.y;
        const faceMiddle = Math.round(face.x + face.sprite.originX + face.sprite.width / 2 - bounds.x - headCrop.x);
        // The hair at the back, which is behind everything else, the arms and hands included.
        const hairCrop = hairAll.px.some(Boolean) ? crop(hairAll) : undefined;
        // The arms, as the gesture draws them, held out along the ground in front of the head.
        const armsIn = gesture ? crop(composeSprites(gestureArm, bounds)).r : undefined;
        // Each arm is moved out 2 pixels, away from the middle.
        const ARM_OUT = 2;
        const reach: Raster | undefined = armsIn && (() => {
            const middle = Math.floor(armsIn.width / 2);
            const w = armsIn.width + 2 * ARM_OUT;
            const out = new Uint8Array(w * armsIn.height);
            for (let y = 0; y < armsIn.height; y += 1) for (let x = 0; x < armsIn.width; x += 1) out[y * w + x + (x < middle ? 0 : 2 * ARM_OUT)] = armsIn.px[y * armsIn.width + x];
            return { ...armsIn, width: w, px: out };
        })();
        const armRows = reach?.height ?? 1;
        // The middle of the face is over the middle of the arms, which are held out each side of it, and of the torso.
        const centre = Math.max(faceMiddle, Math.ceil((reach?.width ?? 0) / 2));
        const headX = centre - faceMiddle;
        const torsoAt = centre - Math.floor(torso.width / 2);
        const reachAt = centre - Math.floor((reach?.width ?? 0) / 2);
        const LEGS_OVER = 5;
        const width = Math.max(headX + headImg.width, torsoAt + torso.width + LEGS_OVER + (legs?.width ?? 0) - 1, reachAt + (reach?.width ?? 0));
        // The ground is the bottom row of the hands. The chin is level with the top of the hands, and, with `headHeight: "ground"`, with the ground.
        const handRows = gesture?.hand?.mask.length ?? 2;
        const chinUp = c.headHeight === "ground" ? 0 : handRows - 1;
        const FEET_BELOW = 1;
        const height = chinRow + 1 + handRows - 1 + FEET_BELOW;
        const colors: string[] = [full.colors[0]];
        const px = new Uint8Array(width * height);
        // Hair, a headscarf and a hair accessory are cut off where they go below the ground, the bottom row of the hands.
        const hairInks = new Set<string>([...hair, ...accessorySlots]);
        const put = (r: Raster, x0: number, y0: number, cutHair = false) => {
            for (let i = 0; i < r.px.length; i += 1) {
                const v = r.px[i];
                if (!v) continue;
                const x = x0 + (i % r.width);
                const y = y0 + Math.floor(i / r.width);
                if (x < 0 || x >= width || y < 0 || y >= height) continue;
                if (cutHair && y > ground && hairInks.has(r.colors[v])) continue;
                const at = colors.indexOf(r.colors[v]);
                px[y * width + x] = at >= 0 ? at : colors.push(r.colors[v]) - 1;
            }
        };
        const ground = height - 1 - FEET_BELOW;
        const headY = ground - chinUp - chinRow;
        if (hairCrop) put(hairCrop.r, headX + hairCrop.x - headCrop.x, headY + hairCrop.y - headCrop.y, true);
        put(torso, torsoAt, ground - torso.height + 1);
        if (legs) {
            const legsAt = torsoAt + torso.width - 1 + LEGS_OVER;
            // The bottom reaches out from the side of the torso to the leg: the leg's first column carried back to the torso.
            for (let x = torsoAt + torso.width - 1; x < legsAt; x += 1) put({ ...legs, width: 1, px: legs.px.filter((_, i) => i % legs.width === 0) }, x, ground - legs.height + 2);
            put(legs, legsAt, ground - legs.height + 2);
        }
        // The arm on the picture's left, furthest from the legs, is behind the face; the one on the right is in front of it.
        const halves = reach && ((): [Raster, Raster] => {
            const middle = Math.floor(reach.width / 2);
            const cut = (keep: (x: number) => boolean): Raster => ({ ...reach, px: reach.px.map((v, i) => (keep(i % reach.width) ? v : 0)) });
            return [cut((x) => x < middle), cut((x) => x >= middle)];
        })();
        if (halves) put(halves[0], reachAt, ground - reach.height + 1);
        put(headImg, headX, headY, true);
        if (halves) put(halves[1], reachAt, ground - reach.height + 1);
        const figure: Raster = { width, height, colors, px };
        return { raster: figure, hands: {}, seat: { x: Math.floor(width / 2), y: height - 1 }, bounds };
    }
    const cutLegs = droppedRows[stage].filter((row) => row >= ANCHOR.legs.y && row <= ANCHOR.legs.y + 3).length;
    // The legs lean with their shoes: all of them is over with the body but the soles, which stay where the feet stand, so each foot is tilted.
    const upright = composeSprites(leant, bounds);
    const standing = bowing ? bowedFigure() : !leaning ? upright : (() => {
        const from = upright.height - 1;
        const px = upright.px.slice();
        for (let y = from; y < upright.height; y++) {
            const row = px.slice(y * upright.width, (y + 1) * upright.width);
            px.fill(0, y * upright.width, (y + 1) * upright.width);
            row.forEach((v, x) => { if (v && x - leanShift.legs >= 0 && x - leanShift.legs < upright.width) px[y * upright.width + x - leanShift.legs] = v; });
        }
        return { ...upright, px };
    })();
    // The columns the legs fill: the legs themselves and the pieces worn from the hips down (shoes, pants, skirt).
    const lowerLayers = [legs, ...[...piece(garmentLayersFor(bottomDefinition, o), c.bottomColor), ...shoes].map((g) => layer(g.poses?.[c.legPose] ?? g.mask, g.slots, g.offsetX, g.offsetY))];
    // Bare feet are the colour of the skin.
    const shoeInk = c.shoeStyle === "none" ? skin : clothesSlots(c.shoeColor);
    const lowerOnly = composeSprites(lowerLayers, bounds);
    const filledAt = (x: number, y: number) => lowerOnly.px[y * lowerOnly.width + x] !== 0;
    const columnsFilled = [...Array(lowerOnly.width).keys()].filter((x) => [...Array(lowerOnly.height).keys()].some((y) => filledAt(x, y)));
    const firstRowFilled = [...Array(lowerOnly.height).keys()].find((y) => [...Array(lowerOnly.width).keys()].some((x) => filledAt(x, y))) ?? 0;
    // The last row of what is worn from the hips down, with no legs or shoes: where the lap ends sitting on the floor.
    const clothesOnly = composeSprites(piece(garmentLayersFor(bottomDefinition, o), c.bottomColor).map((g) => layer(g.poses?.[c.legPose] ?? g.mask, g.slots, g.offsetX, g.offsetY)), bounds);
    const lastClothesRow = [...Array(clothesOnly.height).keys()].reverse().find((y) => [...Array(clothesOnly.width).keys()].some((x) => clothesOnly.px[y * clothesOnly.width + x] !== 0)) ?? firstRowFilled;
    const posed = poseAvatar(standing, {
        shoes: coversFeet ? undefined : { outline: shoeInk[SLOT.outline], base: shoeInk[SLOT.base], shadow: shoeInk[SLOT.shadow], highlight: shoeInk[SLOT.highlight] },
        shoeMarks: coversFeet || !markShoes ? undefined : { outline: SHOE_MARKS[SLOT.outline], base: SHOE_MARKS[SLOT.base], shadow: SHOE_MARKS[SLOT.shadow], highlight: SHOE_MARKS[SLOT.highlight] },
        hands: gesture ? undefined : (() => { const h = composeSprites([...handsUnder, hands], bounds); return { width: h.width, px: h.px }; })(),
        legOutline: clothesSlots(c.tuck === "onePiece" ? c.topColor : c.bottomColor)[SLOT.outline],
        hipTop: firstRowFilled,
        lapEnd: lastClothesRow,
        legColumns: [columnsFilled[0] ?? 0, columnsFilled[columnsFilled.length - 1] ?? 0],
        pose: c.bodyPose,
        legs: c.legs,
        lieSide: c.lieSide,
        upright: lyingDown && o === "front" ? (() => {
            const chinFace = moved([head])[0];
            return {
                body: composeSprites(layers.filter((l) => !onHead.has(l)), bounds),
                head: composeSprites(layers.filter((l) => onHead.has(l)), bounds),
                chin: { x: Math.round(chinFace.x + chinFace.sprite.originX + chinFace.sprite.width / 2 - bounds.x), y: chinFace.y + chinFace.sprite.originY + chinFace.sprite.height - 1 - bounds.y }
            };
        })() : undefined,
        profile: o,
        legsTop: shiftedRow(ANCHOR.legs.y, droppedRows[stage]) - bounds.y,
        legRows: 4 - cutLegs
    });
    for (const side of ["left", "right"] as const) {
        const at = handsAt[side];
        if (at) handsAt[side] = posed.at(at);
    }
    if (lyingDown && c.emote !== "none") {
        const mark = settled(emoteLayers(c.emote, o));
        const markBounds = layerBounds(mark);
        const markRaster = composeSprites(mark, markBounds);
        // The head's middle in the picture of the body lying down; the mark's bottom is set a head's height above it.
        const headMiddle = posed.at({ x: Math.round(head.x + head.sprite.originX + head.sprite.width / 2 - bounds.x), y: Math.round(head.y + head.sprite.originY + head.sprite.height / 2 - bounds.y) });
        const marked = withMark(posed.raster, markRaster, headMiddle.x, headMiddle.y - Math.ceil(head.sprite.width / 2));
        for (const side of ["left", "right"] as const) {
            const at = handsAt[side];
            if (at) handsAt[side] = marked.at(at);
        }
        return { raster: marked.raster, hands: handsAt, seat: marked.at(posed.seat), bounds };
    }
    // A leaning body keeps its feet where they stand.
    if (leaning) return { raster: posed.raster, hands: handsAt, seat: posed.seat, bounds };
    return { raster: posed.raster, hands: handsAt, seat: posed.seat, bounds };
}
