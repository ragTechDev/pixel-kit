import { shadeWeakMap } from "../core/light";
import { bodyPoses, floorLegs, lieSides, poseAvatar, withMark, type BodyPose, type FloorLegs, type LieSide, type Point } from "./bodyPoses";
import { allEmoteLayers, emoteLayers, emotes, type Emote } from "./emotes";
import { armSides, gestureFigure, gestureRoom, gesturePoses, isGesturePose, oneArmGestures, type ArmSide, type PlacedMask } from "./armGestures";
import { composeSprites, layerBounds, type Layer, type Raster } from "../core/compose";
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
import { headOrientations, maskForView, type HeadOrientation } from "./orientation";
import { blushColour, blushes, closedEyes, winkLid, expressions, happyEyes, EYE_SIDE_LEFT_X, EYE_SIDE_X, EYES_FRONT_X, EYES_Y, eyePoses, faceLayers, headPoses, loweredBy, mouthPoses, nostrils, snotBubbles, tonguePoses, type Blush, type EyePose, type Expression, type HeadPose, type MouthPose, type Nostril, type SnotBubble, type TonguePose } from "./face";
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

export type { HeadOrientation };

/** An avatar is fully described by fixed style ids and palette keys. */
export interface AvatarConfig {
    /** How grown the avatar is, from `child` to `adult`. It sets the proportions (a `child` has a smaller head and a shorter body), and a `child` is dressed modestly: see `resolveAvatarConfig`. */
    growthStage?: GrowthStage;
    headOrientation?: HeadOrientation;
    skinTone?: SkinTone;
    /** The colour the skin has taken on: `natural`, or `green` (queasy, faint) or `blue` (chilled, drained), blended into the skin tone. */
    complexion?: Complexion;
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
    /** How the body is held: `stand` (the default), `sit` on a seat, `sitFloor` on the ground or `lie` down on the back. */
    bodyPose?: BodyPose;
    /** How the legs are when sitting on the floor: `crossed` or `tucked`. Only `sitFloor` has one. */
    legs?: FloorLegs;
    /** Which end the head is at when lying down. Only `lie` has one. */
    lieSide?: LieSide;
    legPose?: LegPose;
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
    skinTone: "light",
    complexion: "natural",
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
    bodyPose: "stand",
    legs: "crossed",
    lieSide: "right",
    legPose: "neutral",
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
    skinTone: skinPalettes,
    complexion: complexions,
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
    bodyPose: bodyPoses,
    legs: floorLegs,
    lieSide: lieSides,
    legPose: legPoses,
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

function composeAvatar(config: AvatarConfig): { raster: Raster; hands: AvatarHands; seat: Point } {
    const c = resolveAvatarConfig(config);
    const o = c.headOrientation;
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
    const layer = (mask: PixelMask, slots: readonly string[], x: number, y: number, onHead = false, view: HeadOrientation = o): Layer => {
        const squashed = squashCached(mask, x, y, stage, view, onHead);
        return { sprite: shadedSprite(squashed.mask), slots, x: squashed.x, y: squashed.y };
    };

    // A headscarf covers the hair, whatever its style, so no hair is drawn under it.
    const scarf = c.hairAccessory === "headscarf";
    const hairLayers: readonly HairLayer[] = scarf ? [] : resolveHairLayers(c.frontHairStyle, c.backHairStyle, c.hairLength, c.hairDrape, o);
    // In a walking pose the lower hair swishes. The size covers both swings, so the avatar keeps it in every pose.
    const hairIn = (pose: LegPose) => hairLayers.map((h) => swingLayer(h, pose, o));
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
    const shoes = (coversFeet ? [] : piece(garmentLayersFor(shoeStyles[c.shoeStyle], o), c.shoeColor)).map((g) => ({
        ...g,
        ...(underSkirt ? { placement: "overBody" as const } : {}),
        ...(feetOnly ? { mask: lastRow(g.poses?.[c.legPose] ?? g.mask), poses: undefined } : {})
    }));
    // The later a layer, the nearer the front. A top that reaches the bottom is over it unless it is tucked in. A shorter top is
    // drawn before the bottom, as it always was: the two only meet in the row of outline between them, which the bottom's wins.
    const topOverBottom = c.topStyle === "top" && topMeetsBottom(c.topLength) && c.tuck === "untucked";
    const garmentsFor = (pose: LegPose) => {
        // A one-piece is a single garment, shaded as one, so it has no outline where the top meets the bottom, in the top colour.
        if (c.tuck === "onePiece") {
            const whole = piece(garmentLayersFor(onePieceOf(topDefinition, bottomDefinition), o).map((l) => swingLayer(l, pose, o)), c.topColor);
            return [...(underSkirt ? shoes : []), ...whole, ...(underSkirt ? [] : shoes)];
        }
        const top = piece(garmentLayersFor(topDefinition, o), c.topColor);
        const bottom = piece(garmentLayersFor(bottomDefinition, o).map((l) => swingLayer(l, pose, o)), c.bottomColor);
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
    const garmentsAt = (placement: GarmentPlacement) =>
        garments
            .filter((g) => g.placement === placement && (!g.armPoses || g.armPoses.includes(garmentPose)))
            .map((g) => layer(g.armPoses ? withoutGestureSide(g.poses?.[c.legPose] ?? g.mask) : (g.poses?.[c.legPose] ?? g.mask), g.slots, g.offsetX, g.offsetY));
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
        const placed = cut ? squashCached(mask, x, y, stage, o, true) : { mask, x: shiftedColumn(x, columns), y: shiftedRow(y, droppedRows[stage]) };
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
    const scarfRow = headscarfSwingRows[c.headscarfStyle]?.[o];
    const scarfAt = (pose: LegPose): Layer => {
        const top = ANCHOR.head.y + headscarfOffset.y;
        const base = { mask: maskForView(headscarfMasks[c.headscarfStyle], o), offsetX: ANCHOR.head.x + headscarfOffset.x, offsetY: top, ...(scarfRow === undefined ? {} : { swing: { pivot: top + scarfRow } }) };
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
        ...headAt(o),
        ...(isLooseHair(c.backHairStyle) && c.hairLength !== "bald" ? { noOutlineOver: hairBody } : {})
    };
    // The back of the head has no face. In profile one eye sits near the face side of the head.
    const eyeLayers: Layer[] = settled(
        c.eyePose === "closed" || (c.eyePose === "wink" && o !== "front")
            ? closedEyes(o, skin[SLOT.outline])
            : c.eyePose === "happy"
              ? happyEyes(o, skin[SLOT.outline])
              : c.eyePose === "wink"
                ? [{ sprite: eyesSprites.frontRight, slots: eyes, x: EYES_FRONT_X, y: EYES_Y }, ...winkLid(skin[SLOT.outline])]
                : o === "front"
              ? [{ sprite: eyesSprites.front, slots: eyes, x: EYES_FRONT_X, y: EYES_Y }]
              : o === "back"
                ? []
                : [{ sprite: eyesSprites.side, slots: eyes, x: o === "right" ? EYE_SIDE_X : EYE_SIDE_LEFT_X, y: EYES_Y }]
    ).map((l) => ({ ...l, y: l.y + eyesLowerBy[stage] }));
    // An open mouth, a tongue and a snot bubble go over the face, and a lowered head (all the parts of it, hair included) is moved down and, in profile,
    // forward, while the body stays where it is.
    const blushInk = blushColour(skin[SLOT.base]);
    const faced = settled(faceLayers(c, o, blushInk));
    const down = c.headPose === "lowered" ? loweredBy(o) : { x: 0, y: 0 };
    const moved = (ls: readonly Layer[], by = down): Layer[] => (by.x === 0 && by.y === 0 ? [...ls] : ls.map((l) => ({ ...l, x: l.x + by.x, y: l.y + by.y })));

    // A gesture replaces the walking arms and hands with its own: the bare arm, the sleeve (the top's own, cut to its length) and the hand.
    const gesture = isGesturePose(c.armPose) ? gestureFigure(c.armPose, c.armSide, o) : undefined;
    const GESTURE_Y = ANCHOR.arms.y;
    const gestureAt = (m: PlacedMask | undefined, slots: readonly string[]): Layer[] => (m ? [layer(m.mask, slots, ANCHOR.arms.x + m.x, GESTURE_Y + m.y)] : []);
    const sleeveOf = c.topStyle === "top" && c.sleeveLength !== "none" ? gesture?.sleeves[c.sleeveLength as "cap" | "short" | "long"] : undefined;
    const sleeveSlots = clothesSlots(c.topColor);
    const gestureArm = gesture ? [...gestureAt(gesture.arm, skin), ...gestureAt(sleeveOf, sleeveSlots), ...gestureAt(gesture.hand, skin)] : [];

    // Lying down, an emote is not turned with the body: it is set upright above the head afterwards.
    const lyingDown = c.bodyPose === "lie";
    const layers: Layer[] = [
        ...hairAt("behindBody"),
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
        ...(gesture ? (gesture.overHead ? [] : gestureArm) : [hands]),
        ...moved([...hairAt("behindHead"), head, ...eyeLayers, ...faced, ...hairAt("front")]),
        ...(gesture?.overHead ? gestureArm : []),
        ...garmentsAt("overlay"),
        ...moved(hairAt("top")),
        ...(scarf ? [scarfAt(c.legPose)] : []),
        // An emote is over everything, set about the head as it is (a lowered head takes it down too).
        ...(lyingDown ? [] : moved(settled(emoteLayers(c.emote, o))))
    ];

    // Bounds include every candidate layer (even pose-hidden ones) and the front-view body, so the
    // avatar keeps the same size and alignment across poses and when it turns.
    // A pose that moves or adds to the face makes room for the most of what it adds in every frame, so the picture does not shift as a cycle plays; an
    // avatar with none of them is the size it always was. A lowered head makes room for the head both ways, a bubble for a large one at either nostril,
    // and a tongue out for the tongue.
    const headAndHair = [head, ...[...hairLayers, ...hairIn("contactLeft"), ...hairIn("contactRight")].flatMap(withAccessory)];
    const still = { x: 0, y: 0 };
    const roomFor = (poses: Parameters<typeof faceLayers>[0], by: { x: number; y: number }) => [...moved(settled(faceLayers(poses, o, blushInk)), by), ...moved(settled(faceLayers({ ...poses, snotNostril: "right" }, o, blushInk)), by)];
    const faceRoom = [
        ...(c.headPose === "lowered" ? [...moved(headAndHair, loweredBy(o)), ...moved(headAndHair, still), ...roomFor({ mouthPose: "open", tonguePose: "out", snot: "large", snotNostril: "left" }, loweredBy(o))] : []),
        ...(c.snot !== "none" ? roomFor({ mouthPose: "closed", tonguePose: "in", snot: "large", snotNostril: "left" }, still) : []),
        ...(c.tonguePose === "out" ? roomFor({ mouthPose: "open", tonguePose: "out", snot: "none", snotNostril: "left" }, still) : [])
    ];
    // The room every gesture needs, so the picture is one size whichever the arms do.
    const room = gestureRoom(o);
    const gestureRoomLayers = isGesturePose(c.armPose) ? gestureAt({ mask: Array.from({ length: room.y1 - room.y0 }, () => "1".repeat(room.x1 - room.x0)), x: room.x0, y: room.y0 }, skin) : [];
    const bounds = layerBounds([
        ...faceRoom,
        ...gestureRoomLayers,
        ...(c.emote !== "none" && !lyingDown ? moved(settled(allEmoteLayers(o)), still) : []),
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

    const handsAt: AvatarHands = {};
    if (gesture) {
        for (const side of ["left", "right"] as const) {
            const at = gesture.hands[side];
            if (at) handsAt[side] = { x: ANCHOR.arms.x + at[0] - bounds.x, y: shiftedRow(GESTURE_Y + at[1], droppedRows[stage]) - bounds.y };
        }
    }
    const standing = composeSprites(layers, bounds);
    const cutLegs = droppedRows[stage].filter((row) => row >= ANCHOR.legs.y && row <= ANCHOR.legs.y + 3).length;
    // The columns the legs fill: the legs themselves and the pieces worn from the hips down (shoes, pants, skirt).
    const lowerLayers = [legs, ...[...piece(garmentLayersFor(bottomDefinition, o), c.bottomColor), ...shoes].map((g) => layer(g.poses?.[c.legPose] ?? g.mask, g.slots, g.offsetX, g.offsetY))];
    const shoeInk = clothesSlots(c.shoeColor);
    const lowerOnly = composeSprites(lowerLayers, bounds);
    const filledAt = (x: number, y: number) => lowerOnly.px[y * lowerOnly.width + x] !== 0;
    const columnsFilled = [...Array(lowerOnly.width).keys()].filter((x) => [...Array(lowerOnly.height).keys()].some((y) => filledAt(x, y)));
    const firstRowFilled = [...Array(lowerOnly.height).keys()].find((y) => [...Array(lowerOnly.width).keys()].some((x) => filledAt(x, y))) ?? 0;
    const posed = poseAvatar(standing, {
        shoes: coversFeet ? undefined : { outline: shoeInk[SLOT.outline], base: shoeInk[SLOT.base], shadow: shoeInk[SLOT.shadow], highlight: shoeInk[SLOT.highlight] },
        hands: gesture ? undefined : (() => { const h = composeSprites([...handsUnder, hands], bounds); return { width: h.width, px: h.px }; })(),
        legOutline: clothesSlots(c.tuck === "onePiece" ? c.topColor : c.bottomColor)[SLOT.outline],
        hipTop: firstRowFilled,
        legColumns: [columnsFilled[0] ?? 0, columnsFilled[columnsFilled.length - 1] ?? 0],
        pose: c.bodyPose,
        legs: c.legs,
        lieSide: c.lieSide,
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
        return { raster: marked.raster, hands: handsAt, seat: marked.at(posed.seat) };
    }
    return { raster: posed.raster, hands: handsAt, seat: posed.seat };
}
