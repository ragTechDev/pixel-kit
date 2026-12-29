// Core entry: pure TypeScript, no React, no DOM.
export * from "./avatar/styles";
export { legPoses, walkCycle } from "./avatar/legPoses";
export { fireCycle, fireFrames, type FireFrame } from "./world/objects/fire";
export { burningIds, burningObjects, flameAt, FLICKER_STEP, type Flame } from "./world/objects/flicker";
export { eyePoses, mouthPoses, tonguePoses, snotBubbles, nostrils, headPoses, type EyePose, type MouthPose, type TonguePose, type SnotBubble, type Nostril, type HeadPose } from "./avatar/face";
export { expressions, blushes, type Expression, type Blush } from "./avatar/face";
export { emotes, type Emote } from "./avatar/emotes";
export { gestures, type GestureName, type GestureFrame } from "./avatar/gestures";
export { gesturePoses, armSides, type GesturePose, type ArmSide } from "./avatar/armGestures";
export { bodyPoses, floorLegs, leans, headHeights, lieSides, type BodyPose, type FloorLegs, type HeadHeight, type Lean, type LieSide } from "./avatar/bodyPoses";
export { avatarBlinkCycle, avatarEatCycle, avatarSleepCycle, type AvatarFrame } from "./avatar/cycles";
export {
    buildAnimal, buildAnimalParts, animalKey, animalSize, animalCoatsFor, animalChoices, resolveAnimalConfig, defaultAnimalConfig,
    type AnimalConfig, type ResolvedAnimalConfig
} from "./animal/animal";
export { blinkCycle, sleepCycle, chickenSleepCycle, drinkCycle, type AnimalFrame } from "./animal/cycles";
export { randomAnimal } from "./animal/randomAnimal";
export { animalSpecies, animalHeadPoses, animalTailPoses, animalEarPoses, earPerkCycle, animalWingPoses, animalScratchPoses, scratchCycle, animalSwimPoses, animalSitPoses, animalBlushes, capybaraStages, capybaraHeadItems, swimCycle, dabbleCycle, peckCycle, flapCycle, spreadCycle, foldCycle, animalEatPoses, animalStages, sheepStages, animalFleeces, animalEyePoses, animalTonguePoses, animalSnots, animalNostrils, tailCycle, earCycle, eatCycle, chickenCombs, chickenWattles, chickenTails, chickenTailPlumages, chickenChestPlumages, chickenWingPlumages, chickenHeadPlumages, chickenHacklePlumages, chickenSaddlePlumages, chickenLegShades, chickenCrests, chickenMuffs, chickenLegFeathers, chickenFluffs, chickenBeakShades, chickenFaceShades, chickenEarlobes, chickenStages, duckStages, chickenCombShades, duckPatterns, duckCollars, dogEars, dogStages, dogMarkings, dogTails, dogFurs, dogLegLengths, dogMuzzles, cowHorns, cowSpots, type AnimalHeadPose, type AnimalTailPose, type AnimalEarPose, type AnimalEatPose, type AnimalWingPose, type AnimalScratchPose, type AnimalSwimPose, type AnimalSitPose, type AnimalBlush, type CapybaraStage, type CapybaraHeadItem, type AnimalStage, type SheepStage, type AnimalFleece, type AnimalEyePose, type AnimalTonguePose, type AnimalSnot, type AnimalNostril, type CowSpots, type AnimalSpecies, type ChickenWattle, type ChickenCombShade, type DuckPattern, type DuckCollar, type ChickenTail, type ChickenTailPlumage, type ChickenChestPlumage, type ChickenWingPlumage, type ChickenHeadPlumage, type ChickenHacklePlumage, type ChickenSaddlePlumage, type ChickenLegShade, type ChickenCrest, type ChickenMuffs, type ChickenLegFeathers, type ChickenFluff, type ChickenBeakShade, type ChickenFaceShade, type ChickenEarlobe, type ChickenStage, type DuckStage, type ChickenComb, type DogEars, type DogStage, type DogMarking, type DogTail, type DogFur, type DogLegLength, type DogMuzzle, type CowHorns } from "./animal/species";
export { SPOT_SEEDS } from "./animal/species/ruminant/spots";
export { animalCoats, animalGrass, animalInk, chickenPlumage, chickenCombColours, chickenDown, chickenChickCoats, chickenLegColours, chickenBeakColours, chickenFaceColours, chickenEarlobeColours, sheepFaces, sheepSkins, type AnimalCoat, type AnimalGrass } from "./animal/palette";
export * from "./core/palette";
export {
    buildAvatar,
    avatarHands,
    avatarSeat,
    type AvatarHands,
    avatarKey,
    resolveAvatarConfig,
    defaultAvatarConfig,
    pieceColorFields,
    cycleRooms,
    drains,
    type Drain,
    type CycleRoom,
    type PieceColorField,
    type ResolvedAvatarConfig,
    type AvatarConfig,
    type HeadOrientation,
    type HeadTurn
} from "./avatar/buildAvatar";
export { headTurns } from "./avatar/orientation";
export { randomAvatar } from "./avatar/randomAvatar";
export { growthStages, type GrowthStage } from "./avatar/growth";
export { buildTile, tileIds } from "./world/tiles";
export { TILE_SIZE } from "./world/size";
export { trimRaster } from "./core/trim";
export { outlineRaster } from "./core/outline";
export { scaleRaster } from "./core/scale";
export { stampRasters, type Stamp } from "./core/stamp";
export { buildHeldObject } from "./world/objects/held";
export { buildHandshake } from "./avatar/handshake";
export { avatarFrame, avatarHandPoint, avatarPortrait, avatarShadow, placeAvatar, type Facing, type Placement } from "./avatar/placement";
export { tilePalettes, tileThemes, tileSeasons, defaultTileTheme, tileColorGroups, type TileColor, type TileColors, type TileColorGroup, type TileTheme } from "./world/tiles/palettes";
export type { TileId, RoadTileId, TownTileId, ObjectId, FruitId, TreeCrop, Vegetable, CropId, VegId, Dish, FenceCornerId, WorkshopId, RubbleId, FamilyId } from "./world/types";
export { families, familyIds } from "./world/objects/families";
export { defaultParams, resolveParams, type ObjectParams, type Family } from "./world/objects/params";
export { defineTileSet, type Block, type TileSet, type TileSetDefinition } from "./world/tileset";
export { defineMap, editMap, buildMap, mapDrawables, tileAt, queryCell, mapTileSize, type TileMap, type CellInfo, type PlacedObject, type PlacedBuilding, type PlacedTent, type MapEdit, type MapDrawable, type MapDrawables, type MapDrawOptions } from "./world/map";
export { tileEdges, resolveTileEdges, type TileEdges } from "./world/softEdges";
export { paintBank, type BankOptions } from "./world/bank";
export { softenGround, type SoftenOptions } from "./world/softenGround";
export { waterway, meander, ramp, inPool, type Pool, type Wave, type WaterwayOptions } from "./world/waterways";
export { paintShore, shoreColors, type ShoreColors, type ShoreOptions } from "./world/shoreline";
export { tideCoast, glisten, type TideOptions, type GlistenOptions } from "./world/tide";
export { solidBoxes, doorBoxes, type Box } from "./world/solids";
export { treeStages, treeBearings, treeCrops, fruitIds, type TreeStage, type TreeBearing, type FruitTreeOptions } from "./world/objects/farm/fruitTree";
export { dishes } from "./world/objects/kitchen/food";
export { fenceCorners, fenceCornerIds } from "./world/objects/structures/fences";
export { vegetables, rootVegetables, bushVegetables, cropIds, vegIds } from "./world/objects/farm/vegetables";
export { buildObject, OBJECT_FOOT, produceLimits, objectIds, objectInfo, objectInfoOf, objectParams, objectColors, colorableObjectIds, seasonalObjectIds, objectDamage, type ObjectInfo, type ObjectDamage } from "./world/objects/objects";
export { objectRamps, type ObjectRampId } from "./world/objects/ramps";
export {
    buildBuilding, buildingBox, buildingFootprint, buildingMap, randomBuilding, resolveBuildingConfig, defaultBuildingConfig,
    buildingWidths, buildingStoreys, roofShapes, roofMaterials, buildingWings, buildingRooftops, roofPitches, buildingDepths, buildingWalls, doorPositions, doorStyles, windowStyles, MAX_WINDOWS, maxWindows,
    porches, chimneys, buildingProps, buildingColors, buildingDamage,
    type BuildingConfig, type ResolvedBuildingConfig, type BuildingWidth, type BuildingStoreys, type RoofShape, type BuildingWing, type BuildingRooftop, type RoofPitch, type BuildingDepth,
    type BuildingWall, type DoorPosition, type DoorStyle, type WindowStyle, type Porch, type Chimney,
    type BuildingProps, type BuildingColor, type MaterialColor, type RoofMaterial, type BuildingDamage
} from "./world/buildings";
export {
    buildTent, tentBox, tentFootprint, resolveTentConfig, defaultTentConfig, tentStyles, tentSizes, tentDamage,
    type TentConfig, type ResolvedTentConfig, type TentStyle, type TentSize, type TentColor, type TentDamage
} from "./world/buildings/tent";
export { buildTentWalls, TENT_NEAR_WALL, type TentRoom, type TentWalls } from "./world/buildings/tentRoom";
export { townTileset } from "./world/tilesets/town";
export { houseTileset } from "./world/tilesets/house";
export type { Raster } from "./core/compose";
export { DEFAULT_LIGHT, MIN_ELEVATION, getLight, lightKey, normalizeLight, quantizeLight, setLight, shadeDirectionOf, shadowVector, sunLight, type Light, type ShadeDirection, type SunOptions } from "./core/light";
export { SHADOW_ALPHA, castShadow, type Shadow, type ShadowOptions } from "./core/shadow";
export { buildSceneShadows, type SceneCaster, type SceneShadowOptions, type SceneShadows } from "./core/sceneShadow";
export { buildDarkness, buildGlow, castPointShadow, lightReach, type DarknessOptions, type GlowOptions, type PointLight, type PointShadowOptions } from "./core/pointLight";
export type { Ramp } from "./core/sprite";
export { configKey, createCache, type Cache } from "./core/cache";
export { toSvg, toSvgPaths, toSvgDataUrl } from "./core/svg";
export { ICON_SIZE, iconIds, idleIconIds, colorableIconIds, iconColors, iconCategories, buildIcon, type IconColor, type IconId, type IconOptions } from "./icons/icons";
export { colorRamps, type ColorName } from "./core/colors";
export { parseHex, type HexColor } from "./core/customColor";
export type { IconCategory } from "./icons/categories";
export { iconRamps, iconInk } from "./icons/ramps";
export { buildLeaf, type LeafOptions } from "./icons/leaf";
export { toVariant, toMapVariant, variantSizes, colorDepths, palettePresets, paletteNames, type PalettePreset, type VariantOptions, type VariantSize, type ColorDepth } from "./core/variant";
export { chickenBreeds, duckBreeds, dogBreeds, type ChickenBreed, type DuckBreed, type DogBreed } from "./animal/breeds";
