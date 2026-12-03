import { laptopBaseMask } from "../../masks/objects/laptop/base.mask";
import { laptopGlassMask } from "../../masks/objects/laptop/glass.mask";
import { laptopKeysMask } from "../../masks/objects/laptop/keys.mask";
import { laptopScreenMask } from "../../masks/objects/laptop/screen.mask";
import { laptopOffBaseMask } from "../../masks/objects/laptopOff/base.mask";
import { laptopOffGlassMask } from "../../masks/objects/laptopOff/glass.mask";
import { laptopOffKeysMask } from "../../masks/objects/laptopOff/keys.mask";
import { laptopOffScreenMask } from "../../masks/objects/laptopOff/screen.mask";
import { workbenchBoardMask } from "../../masks/objects/workbench/board.mask";
import { workbenchToolsMask } from "../../masks/objects/workbench/tools.mask";
import type { ObjectPart } from "../objectParts";
import { ground, LOW, standing } from "../paint";
import type { Family } from "../params";

/** A laptop, on or off, and the small things that sit on a bench: hand tools and a circuit board. Each stands on its own. */

const on: readonly ObjectPart[] = [
    { mask: laptopBaseMask, ramp: "steel", x: 1, y: 12 },
    { mask: laptopScreenMask, ramp: "steel", x: 2, y: 3 },
    { mask: laptopGlassMask, ramp: "glass", tone: "shadow", x: 3, y: 4 },
    { mask: laptopKeysMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 13 }
];
const off: readonly ObjectPart[] = [
    { mask: laptopOffBaseMask, ramp: "steel", x: 1, y: 12 },
    { mask: laptopOffScreenMask, ramp: "steel", x: 2, y: 3 },
    { mask: laptopOffGlassMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 4 },
    { mask: laptopOffKeysMask, ramp: "cast_iron", tone: "shadow", x: 3, y: 13 }
];

const laptop: Family = { params: { state: ["on", "off"] }, info: () => standing(1, 1, ["#"], LOW), parts: (p) => (p.state === "off" ? off : on) };
const tools: Family = { params: {}, info: () => ground(1, 1), parts: () => [{ mask: workbenchToolsMask, ramp: "steel", x: 4, y: 10 }] };
const circuitBoard: Family = { params: {}, info: () => ground(1, 1), parts: () => [{ mask: workbenchBoardMask, ramp: "book_green", x: 5, y: 10 }] };

export const techFamilies = { laptop, tools, circuit_board: circuitBoard } as const satisfies Record<string, Family>;
