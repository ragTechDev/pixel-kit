import type { AvatarConfig } from "./buildAvatar";
import type { Nostril, SnotBubble } from "./face";

/** A frame of a cycle: the choices it sets on an avatar. Spread one into a config (`{ ...avatar, ...frame }`) to draw it, and play a cycle's frames in a loop. */
export type AvatarFrame = Pick<AvatarConfig, "eyePose" | "expression" | "blush" | "armPose" | "armSide" | "emote" | "mouthPose" | "tonguePose" | "snot" | "snotNostril" | "headPose">;

/**
 * A blink: the eyes open, then closed. A blink is quick and far apart, so hold the first frame for a few seconds and the second for a tenth of a
 * second or so, rather than playing them at one rate.
 */
export const avatarBlinkCycle: readonly AvatarFrame[] = [{ eyePose: "open" }, { eyePose: "closed" }];

/** Eating: the mouth open, then closed, again and again, as in chewing. No food is drawn: hold a plate in your own game. A third of a second a frame is a chew. */
export const avatarEatCycle: readonly AvatarFrame[] = [{ mouthPose: "open" }, { mouthPose: "closed" }];

const doze = (snotNostril: Nostril, snot: SnotBubble): AvatarFrame => ({ eyePose: "closed", snot, snotNostril });

/**
 * Sleeping, standing with the eyes closed: a bubble swells at one nostril (small, then large, held for a moment) and shrinks again, then the same at the
 * other nostril. The head stays where it is. Play it slowly, about half a second a frame. In profile there is one nose, so both halves are the same.
 */
export const avatarSleepCycle: readonly AvatarFrame[] = (["left", "right"] as const).flatMap((nostril) => (["small", "large", "large", "small"] as const).map((snot) => doze(nostril, snot)));
