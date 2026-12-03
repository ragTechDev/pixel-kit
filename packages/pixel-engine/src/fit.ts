import type { Size } from "./camera";

/** About how tall the picture is in game pixels: ten tiles and a half. The zoom is chosen to come close to it, so the game looks the same size to the eye on a phone and on a big monitor. */
export const TARGET_HEIGHT = 168;

/**
 * How to fill a window like a PC game: a whole-number zoom (so every game pixel is the same size and square), and a picture of whatever size fills
 * the window at that zoom, so a wide window shows more of the world, not bars. The picture is rounded down so it never overflows: at most one zoomed
 * pixel less than the window is left over, on the right and the bottom. `target` is the height in game pixels to aim for.
 */
export function fitWindow(window: Size, target = TARGET_HEIGHT): { readonly scale: number; readonly view: Size } {
    const scale = Math.max(1, Math.round(window.height / target));
    return { scale, view: { width: Math.max(1, Math.floor(window.width / scale)), height: Math.max(1, Math.floor(window.height / scale)) } };
}
