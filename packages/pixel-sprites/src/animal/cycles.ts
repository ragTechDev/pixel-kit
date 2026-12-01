import type { AnimalConfig } from "./animal";
import type { AnimalNostril, AnimalSnot } from "./species";

/** A frame of a cycle: the choices it sets on a cow. Spread one into a config (`{ ...cow, ...frame }`) to draw it, and play a cycle's frames in a loop. */
export type AnimalFrame = Pick<AnimalConfig, "headPose" | "swimPose" | "eyePose" | "tonguePose" | "snot" | "snotNostril">;

/**
 * A blink: the eyes open, then closed. A blink is quick and far apart, so hold the first frame for a few seconds and the second for a tenth of a
 * second or so, rather than playing them at one rate.
 */
export const blinkCycle: readonly AnimalFrame[] = [{ eyePose: "open" }, { eyePose: "closed" }];

const bubble = (snotNostril: AnimalNostril, snot: AnimalSnot): AnimalFrame => ({ headPose: "lowered", eyePose: "closed", snot, snotNostril });

/**
 * Sleeping, standing with the head down and the eyes closed: a bubble grows at one nostril (small, then large, held for a moment) and pops, then
 * the same at the other nostril. Play it slowly, about half a second a frame.
 */
export const sleepCycle: readonly AnimalFrame[] = (["left", "right"] as const).flatMap((nostril) => (["none", "small", "large", "large"] as const).map((snot) => bubble(nostril, snot)));

/**
 * A chicken asleep: she stands with her head level and her eyes closed, and a bubble grows at her beak (small, then large, held for a moment) and pops, first at the left of her beak and then at the right, as a cow's does at her nostrils
 * (seen from the side there is one beak, so the two halves look the same). Play it slowly, about half a second a frame.
 */
export const chickenSleepCycle: readonly AnimalFrame[] = (["left", "right"] as const).flatMap((nostril) => (["none", "small", "large", "large"] as const).map((snot): AnimalFrame => ({ headPose: "level", eyePose: "closed", snot, snotNostril: nostril })));

/**
 * Drinking, with the head bent down to the water and the eyes closed: the tongue slowly comes out (a third, then two thirds) and goes back in the same way,
 * again and again. It does not reach all the way out (`out` is not in the cycle). A fifth of a second a frame is a lap.
 */
export const drinkCycle: readonly AnimalFrame[] = [
    { headPose: "lowered", eyePose: "closed", tonguePose: "in" },
    { headPose: "lowered", eyePose: "closed", tonguePose: "peek" },
    { headPose: "lowered", eyePose: "closed", tonguePose: "half" },
    { headPose: "lowered", eyePose: "closed", tonguePose: "peek" }
];
