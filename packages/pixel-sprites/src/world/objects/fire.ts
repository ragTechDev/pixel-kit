/**
 * The frames of a fire. A stove's `fire` and a lantern's `fire` take these values: `lit` is the flame at rest, `flare` is taller and `dim` is low and
 * small. A game plays `fireCycle` in a loop, a few frames a second, and draws the object with the frame it is on, so the fire seems to flicker.
 * Each frame is a cached picture, so the loop costs nothing to draw.
 */
export const fireFrames = ["lit", "flare", "dim"] as const;
export type FireFrame = (typeof fireFrames)[number];

/** One flicker, as the frames to show in turn (about an eighth to a quarter of a second each). */
export const fireCycle: readonly FireFrame[] = ["lit", "flare", "lit", "dim", "flare", "dim"];
