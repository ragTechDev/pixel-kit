import type { ObjectPart } from "./objectParts";
import { solarPanelLegMask } from "../masks/objects/solarPanel/leg.mask";
import { solarPanelFootMask } from "../masks/objects/solarPanel/foot.mask";
import { solarPanelFrameMask } from "../masks/objects/solarPanel/frame.mask";
import { solarPanelCellGridMask } from "../masks/objects/solarPanel/cellGrid.mask";
import { solarPanelGlintMask } from "../masks/objects/solarPanel/glint.mask";
import { solarPanelHubLegMask } from "../masks/objects/solarPanelHub/leg.mask";
import { solarPanelHubFootMask } from "../masks/objects/solarPanelHub/foot.mask";
import { solarPanelHubFrameMask } from "../masks/objects/solarPanelHub/frame.mask";
import { solarPanelHubCellGridMask } from "../masks/objects/solarPanelHub/cellGrid.mask";
import { solarPanelHubGlintMask } from "../masks/objects/solarPanelHub/glint.mask";
import { batteryTerminalMask } from "../masks/objects/battery/terminal.mask";
import { batteryBodyMask } from "../masks/objects/battery/body.mask";
import { batteryBandMask } from "../masks/objects/battery/band.mask";
import { batteryBoltMask } from "../masks/objects/battery/bolt.mask";
import { rainBarrelBodyMask } from "../masks/objects/rainBarrel/body.mask";
import { rainBarrelHoopMask } from "../masks/objects/rainBarrel/hoop.mask";
import { rainBarrelWaterMask } from "../masks/objects/rainBarrel/water.mask";
import { rainBarrelTapMask } from "../masks/objects/rainBarrel/tap.mask";
import { solarStillBasinMask } from "../masks/objects/solarStill/basin.mask";
import { solarStillWaterMask } from "../masks/objects/solarStill/water.mask";
import { solarStillCoverMask } from "../masks/objects/solarStill/cover.mask";
import { solarStillRidgeMask } from "../masks/objects/solarStill/ridge.mask";
import { solarStillDripMask } from "../masks/objects/solarStill/drip.mask";
import { brickStackStackMask } from "../masks/objects/brickStack/stack.mask";
import { brickStackMortarMask } from "../masks/objects/brickStack/mortar.mask";
import { brickStackLooseMask } from "../masks/objects/brickStack/loose.mask";
import { marketTableLegMask } from "../masks/objects/marketTable/leg.mask";
import { marketTableTopMask } from "../masks/objects/marketTable/top.mask";
import { marketTableStripesMask } from "../masks/objects/marketTable/stripes.mask";
import { marketTableOrangesMask } from "../masks/objects/marketTable/oranges.mask";
import { marketTableGreensMask } from "../masks/objects/marketTable/greens.mask";
import { kettleHandleMask } from "../masks/objects/kettle/handle.mask";
import { kettleSpoutMask } from "../masks/objects/kettle/spout.mask";
import { kettleBodyMask } from "../masks/objects/kettle/body.mask";
import { kettleKnobMask } from "../masks/objects/kettle/knob.mask";
import { wallShelfBracketMask } from "../masks/objects/wallShelf/bracket.mask";
import { wallShelfPlankMask } from "../masks/objects/wallShelf/plank.mask";
import { wallShelfJarMask } from "../masks/objects/wallShelf/jar.mask";
import { wallShelfCanMask } from "../masks/objects/wallShelf/can.mask";
import { workbenchLegMask } from "../masks/objects/workbench/leg.mask";
import { workbenchShelfMask } from "../masks/objects/workbench/shelf.mask";
import { workbenchTopMask } from "../masks/objects/workbench/top.mask";
import { workbenchToolsMask } from "../masks/objects/workbench/tools.mask";
import { workbenchBoardMask } from "../masks/objects/workbench/board.mask";
import { boxBodyMask } from "../masks/objects/box/body.mask";
import { boxFlapMask } from "../masks/objects/box/flap.mask";
import { boxTapeMask } from "../masks/objects/box/tape.mask";
import { oliveStumpTrunkMask } from "../masks/objects/oliveStump/trunk.mask";
import { oliveStumpTopMask } from "../masks/objects/oliveStump/top.mask";
import { oliveStumpStemMask } from "../masks/objects/oliveStump/stem.mask";
import { oliveStumpLeafMask } from "../masks/objects/oliveStump/leaf.mask";
import { bookPagesMask } from "../masks/objects/book/pages.mask";
import { bookCoverMask } from "../masks/objects/book/cover.mask";
import { bookSpineMask } from "../masks/objects/book/spine.mask";
import { bookLabelMask } from "../masks/objects/book/label.mask";
import { keyboardBodyMask } from "../masks/objects/keyboard/body.mask";
import { keyboardKeysMask } from "../masks/objects/keyboard/keys.mask";
import { keyboardSpaceMask } from "../masks/objects/keyboard/space.mask";
import { laptopBaseMask } from "../masks/objects/laptop/base.mask";
import { laptopScreenMask } from "../masks/objects/laptop/screen.mask";
import { laptopGlassMask } from "../masks/objects/laptop/glass.mask";
import { laptopKeysMask } from "../masks/objects/laptop/keys.mask";
import { laptopOffBaseMask } from "../masks/objects/laptopOff/base.mask";
import { laptopOffScreenMask } from "../masks/objects/laptopOff/screen.mask";
import { laptopOffGlassMask } from "../masks/objects/laptopOff/glass.mask";
import { laptopOffKeysMask } from "../masks/objects/laptopOff/keys.mask";
import { deskLaptopLegMask } from "../masks/objects/deskLaptop/leg.mask";
import { deskLaptopDrawerMask } from "../masks/objects/deskLaptop/drawer.mask";
import { deskLaptopTopMask } from "../masks/objects/deskLaptop/top.mask";
import { deskLaptopBaseMask } from "../masks/objects/deskLaptop/base.mask";
import { deskLaptopScreenMask } from "../masks/objects/deskLaptop/screen.mask";
import { deskLaptopGlassMask } from "../masks/objects/deskLaptop/glass.mask";
import type { WorkshopId } from "../types";
import type { ObjectInfo } from "./objects";

/** Things for a workshop, a rebuilding street or an off-grid yard: solar panels, a battery, a rain barrel, a solar still, bricks, a bench, a market stall and the small things that sit on them. */
export const workshopIds = ["solar_panel", "solar_panel_hub", "battery", "rain_barrel", "solar_still", "brick_stack", "market_table", "kettle", "wall_shelf", "workbench", "box", "olive_stump", "book", "keyboard", "laptop", "laptop_off", "desk_laptop"] as const satisfies readonly WorkshopId[];

/** A kettle or a laptop is low: only the front 4 pixels block, so a walker can stand just behind it and be covered by it. */
const SMALL_FOOT = 4;

export const workshopInfo: Record<WorkshopId, ObjectInfo> = {
    solar_panel: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    solar_panel_hub: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    battery: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    rain_barrel: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    solar_still: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    brick_stack: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    market_table: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    kettle: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: SMALL_FOOT },
    wall_shelf: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    workbench: { width: 2, height: 1, layer: "standing", footprint: ["##"] },
    box: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    olive_stump: { width: 1, height: 1, layer: "standing", footprint: ["#"] },
    book: { width: 1, height: 1, layer: "ground", footprint: ["."] },
    keyboard: { width: 1, height: 1, layer: "ground", footprint: ["."] },
    laptop: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: SMALL_FOOT },
    laptop_off: { width: 1, height: 1, layer: "standing", footprint: ["#"], foot: SMALL_FOOT },
    desk_laptop: { width: 2, height: 1, layer: "standing", footprint: ["##"] }
};

export const workshopParts: Record<WorkshopId, readonly ObjectPart[]> = {
    solar_panel: [
        { mask: solarPanelLegMask, ramp: "steel", x: 7, y: 10 },
        { mask: solarPanelFootMask, ramp: "steel", x: 4, y: 14 },
        { mask: solarPanelFrameMask, ramp: "steel", x: 1, y: 2 },
        { mask: solarPanelCellGridMask, ramp: "book_blue", tone: "shadow", x: 2, y: 3 },
        { mask: solarPanelGlintMask, ramp: "glass", tone: "highlight", x: 3, y: 3 }
    ],
    solar_panel_hub: [
        { mask: solarPanelHubLegMask, ramp: "steel", x: 7, y: 11 },
        { mask: solarPanelHubLegMask, ramp: "steel", x: 23, y: 11 },
        { mask: solarPanelHubFootMask, ramp: "steel", x: 4, y: 14 },
        { mask: solarPanelHubFrameMask, ramp: "steel", x: 1, y: 1 },
        { mask: solarPanelHubCellGridMask, ramp: "book_blue", tone: "shadow", x: 2, y: 2 },
        { mask: solarPanelHubGlintMask, ramp: "glass", tone: "highlight", x: 3, y: 2 }
    ],
    battery: [
        { mask: batteryTerminalMask, ramp: "gold", x: 4, y: 2 },
        { mask: batteryTerminalMask, ramp: "gold", x: 10, y: 2 },
        { mask: batteryBodyMask, ramp: "steel", x: 2, y: 5 },
        { mask: batteryBandMask, ramp: "cast_iron", tone: "shadow", x: 2, y: 6 },
        { mask: batteryBoltMask, ramp: "gold", tone: "highlight", x: 6, y: 8 }
    ],
    rain_barrel: [
        { mask: rainBarrelBodyMask, ramp: "wood", x: 2, y: 4 },
        { mask: rainBarrelHoopMask, ramp: "cast_iron", tone: "shadow", x: 2, y: 6 },
        { mask: rainBarrelHoopMask, ramp: "cast_iron", tone: "shadow", x: 2, y: 12 },
        { mask: rainBarrelWaterMask, ramp: "glass", x: 3, y: 2 },
        { mask: rainBarrelTapMask, ramp: "steel", x: 13, y: 10 }
    ],
    solar_still: [
        { mask: solarStillBasinMask, ramp: "steel", x: 2, y: 9 },
        { mask: solarStillWaterMask, ramp: "glass", tone: "shadow", x: 4, y: 10 },
        { mask: solarStillCoverMask, ramp: "glass", x: 3, y: 2 },
        { mask: solarStillRidgeMask, ramp: "glass", tone: "highlight", x: 14, y: 3 },
        { mask: solarStillDripMask, ramp: "glass", tone: "highlight", x: 28, y: 12 }
    ],
    brick_stack: [
        { mask: brickStackStackMask, ramp: "brick", x: 1, y: 5 },
        { mask: brickStackMortarMask, ramp: "brick", tone: "shadow", x: 1, y: 5 },
        { mask: brickStackLooseMask, ramp: "brick", x: 4, y: 3 }
    ],
    market_table: [
        { mask: marketTableLegMask, ramp: "wood", x: 3, y: 10 },
        { mask: marketTableLegMask, ramp: "wood", x: 27, y: 10 },
        { mask: marketTableTopMask, ramp: "cloth_red", x: 1, y: 6 },
        { mask: marketTableStripesMask, ramp: "cloth_white", tone: "highlight", x: 2, y: 7 },
        { mask: marketTableOrangesMask, ramp: "fruit_orange", x: 4, y: 2 },
        { mask: marketTableGreensMask, ramp: "veg_cabbage", x: 19, y: 3 }
    ],
    kettle: [
        { mask: kettleHandleMask, ramp: "cast_iron", x: 2, y: 7 },
        { mask: kettleSpoutMask, ramp: "copper", x: 12, y: 7 },
        { mask: kettleBodyMask, ramp: "copper", x: 4, y: 8 },
        { mask: kettleKnobMask, ramp: "cast_iron", x: 7, y: 5 }
    ],
    wall_shelf: [
        { mask: wallShelfBracketMask, ramp: "wood", tone: "shadow", x: 3, y: 9 },
        { mask: wallShelfBracketMask, ramp: "wood", tone: "shadow", x: 11, y: 9 },
        { mask: wallShelfPlankMask, ramp: "wood_light", x: 1, y: 6 },
        { mask: wallShelfJarMask, ramp: "glass", x: 4, y: 1 },
        { mask: wallShelfCanMask, ramp: "steel", x: 9, y: 1 }
    ],
    workbench: [
        { mask: workbenchLegMask, ramp: "wood", x: 2, y: 8 },
        { mask: workbenchLegMask, ramp: "wood", x: 27, y: 8 },
        { mask: workbenchShelfMask, ramp: "wood", tone: "shadow", x: 3, y: 12 },
        { mask: workbenchTopMask, ramp: "wood_light", x: 1, y: 5 },
        { mask: workbenchToolsMask, ramp: "steel", x: 5, y: 2 },
        { mask: workbenchBoardMask, ramp: "book_green", x: 20, y: 2 }
    ],
    box: [
        { mask: boxBodyMask, ramp: "cardboard", x: 2, y: 5 },
        { mask: boxFlapMask, ramp: "cardboard", tone: "shadow", x: 2, y: 3 },
        { mask: boxFlapMask, ramp: "cardboard", tone: "shadow", x: 9, y: 3 },
        { mask: boxTapeMask, ramp: "cardboard", tone: "highlight", x: 7, y: 5 }
    ],
    olive_stump: [
        { mask: oliveStumpTrunkMask, ramp: "bark_olive", x: 3, y: 8 },
        { mask: oliveStumpTopMask, ramp: "wood_light", x: 3, y: 6 },
        { mask: oliveStumpStemMask, ramp: "leaf_olive", tone: "shadow", x: 8, y: 3 },
        { mask: oliveStumpLeafMask, ramp: "leaf_olive", x: 4, y: 2 },
        { mask: oliveStumpLeafMask, ramp: "leaf_olive", x: 9, y: 1 }
    ],
    book: [
        { mask: bookPagesMask, ramp: "cloth_white", x: 4, y: 12 },
        { mask: bookCoverMask, ramp: "book_blue", x: 3, y: 6 },
        { mask: bookSpineMask, ramp: "book_blue", tone: "shadow", x: 3, y: 6 },
        { mask: bookLabelMask, ramp: "gold", tone: "highlight", x: 7, y: 8 }
    ],
    keyboard: [
        { mask: keyboardBodyMask, ramp: "steel", x: 1, y: 6 },
        { mask: keyboardKeysMask, ramp: "cast_iron", tone: "shadow", x: 2, y: 7 },
        { mask: keyboardSpaceMask, ramp: "cast_iron", tone: "shadow", x: 2, y: 10 }
    ],
    laptop: [
        { mask: laptopBaseMask, ramp: "steel", x: 1, y: 12 },
        { mask: laptopScreenMask, ramp: "steel", x: 2, y: 3 },
        { mask: laptopGlassMask, ramp: "glass", tone: "shadow", x: 3, y: 4 },
        { mask: laptopKeysMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 13 }
    ],
    laptop_off: [
        { mask: laptopOffBaseMask, ramp: "steel", x: 1, y: 12 },
        { mask: laptopOffScreenMask, ramp: "steel", x: 2, y: 3 },
        { mask: laptopOffGlassMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 4 },
        { mask: laptopOffKeysMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 13 }
    ],
    desk_laptop: [
        { mask: deskLaptopLegMask, ramp: "wood", x: 2, y: 10 },
        { mask: deskLaptopLegMask, ramp: "wood", x: 27, y: 10 },
        { mask: deskLaptopDrawerMask, ramp: "wood", tone: "shadow", x: 4, y: 11 },
        { mask: deskLaptopTopMask, ramp: "wood_light", x: 1, y: 7 },
        { mask: deskLaptopBaseMask, ramp: "steel", x: 10, y: 6 },
        { mask: deskLaptopScreenMask, ramp: "steel", x: 11, y: 1 },
        { mask: deskLaptopGlassMask, ramp: "glass", tone: "shadow", x: 12, y: 2 }
    ]
};
