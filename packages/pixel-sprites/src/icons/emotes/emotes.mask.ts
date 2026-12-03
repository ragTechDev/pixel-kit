import type { PixelMask } from "../../core/maskUtils";

/** A bead of sweat. */
export const sweatdropMask: PixelMask = ["010", "010", "111", "111", "010"];
export const sweatdropShine: PixelMask = ["0", "0", "0", "1", "0"];
/** A tear: one straight stream, a pixel wide. */
export const tearMask: PixelMask = ["1", "1", "1", "1"];
export const tearShine: PixelMask = ["1", "0", "0", "0"];
/** The cross-shaped vein of anger. */
export const angerMask: PixelMask = ["11011", "11011", "00000", "11011", "11011"];
/** A flame, to burn in an eye. */
export const flameMask: PixelMask = ["010", "110", "111", "111"];
export const flameCore: PixelMask = ["0", "0", "0", "1"];
/** Stars circling a dizzy head. */
export const dizzyMask: PixelMask = ["01000100010", "11101110111", "01000100010"];
/** A four-pointed sparkle. */
export const sparkleMask: PixelMask = ["010", "111", "010"];
/** A big Z and a small z, for sleep. */
export const zzzBig: PixelMask = ["11111", "00010", "00100", "01000", "11111"];
export const zzzSmall: PixelMask = ["111", "010", "111"];
/** A question mark and an exclamation mark. */
export const questionMask: PixelMask = ["0110", "1001", "0001", "0010", "0000", "0010"];
export const exclamationMask: PixelMask = ["11", "11", "11", "11", "00", "11"];
/** A light bulb, and the dark cloud of gloom, and a small heart. */
export const ideaBulb: PixelMask = ["01110", "11111", "11111", "01110", "01110"];
export const ideaBase: PixelMask = ["111"];
export const gloomMask: PixelMask = ["0011100", "0111110", "1111111", "1111111"];
export const loveMask: PixelMask = ["01010", "11111", "01110", "00100"];
