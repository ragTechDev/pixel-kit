import type { AvatarConfig } from "./buildAvatar";
import type { AvatarFrame } from "./cycles";

/**
 * Gestures: named animations of the face and arms, as frames to play in a loop, like the kit's other cycles. Spread a frame into a config
 * (`{ ...avatar, ...frame }`) to draw it. Each is a short loop of poses: how long to hold each frame is up to the game, but about a third of a second a
 * frame suits all of them. Anything held in the hand (a cup, a loaf) is the game's own: `avatarHands` says where the hand is in each frame.
 */
export type GestureFrame = Pick<AvatarConfig, "armPose" | "armSide" | "expression" | "blush" | "eyePose" | "mouthPose" | "emote" | "headPose" | "headOrientation" | "complexion" | "bodyPose" | "legs" | "lieSide">;

const frames = (list: readonly (AvatarFrame | GestureFrame)[]): readonly GestureFrame[] => list as readonly GestureFrame[];

/** Waving: one hand up, the other arm resting, and back. Use `armSide` in the frame's config for the other hand. */
export const waveGesture = frames([{ armPose: "wave", armSide: "right", expression: "smile" }, { armPose: "down", expression: "smile" }]);

/** Cheering: both arms raised in a V, then straight up, with a grin. */
export const cheerGesture = frames([{ armPose: "cheer", expression: "grin" }, { armPose: "raised", expression: "grin" }]);

/** Drinking: the hand at rest, then at the mouth with the eyes closed for the sip. Hold a cup at `avatarHands(...)` in the second frame. */
export const drinkGesture = frames([
    { armPose: "carry", armSide: "right", expression: "neutral" },
    { armPose: "drink", armSide: "right", eyePose: "closed" },
    { armPose: "drink", armSide: "right", eyePose: "closed" },
    { armPose: "carry", armSide: "right", expression: "smile" }
]);

/** Receiving: both hands held out in front, then drawn in to the chest, with a smile and a blush. Put the item at `avatarHands(...)` in the first frame. */
export const receiveGesture = frames([
    { armPose: "reach", expression: "smile" },
    { armPose: "reach", expression: "smile" },
    { armPose: "carry", expression: "smile", blush: "flushed" }
]);

/** Laughing: happy eyes with the mouth open, then shut, and a blush. Play it quickly. */
export const laughGesture = frames([
    { eyePose: "happy", mouthPose: "open", blush: "flushed" },
    { eyePose: "happy", mouthPose: "closed", expression: "grin", blush: "flushed" }
]);

/** Crying: the frown, and tears that come and go. Play it slowly. */
export const cryGesture = frames([{ expression: "frown", emote: "tears", eyePose: "closed" }, { expression: "frown", emote: "tears" }, { expression: "frown", emote: "tears", eyePose: "closed" }, { expression: "frown", emote: "none" }]);

/** Anger: a frown with fists, an anger mark flashing at the temple. */
export const angryGesture = frames([{ armPose: "work", expression: "frown", emote: "anger" }, { armPose: "work", expression: "frown", emote: "none" }]);

/** Dizzy: stars circling the head, the eyes shut and open. */
export const dizzyGesture = frames([{ emote: "dizzy", eyePose: "closed", expression: "surprised" }, { emote: "dizzy", eyePose: "open", expression: "surprised" }]);

/** Panic: surprise, with a bead of sweat, then the same with a wince. */
export const panicGesture = frames([{ armPose: "raised", expression: "surprised", emote: "sweatdrop" }, { armPose: "out", expression: "surprised", emote: "sweatdrop", eyePose: "closed" }]);

/**
 * Tiredness, in the order Harvest Moon shows it. Each is a sequence to play once, slowly (about two thirds of a second a frame), when the state is
 * reached: the last frame is the pose to hold afterwards for the ones that stay (`stoop`, `slump`, `faint`, `drained`), and the first frame is the
 * pose she was in before. `wipeBrow` and `headache` are small and end where they began. The first four are for spent strength: wiping the brow (the hand
 * holds a cloth, which is the game's own: see `avatarHands`), stooping with the hands on the knees, sitting down on the ground, and fainting, lying with a
 * green face. The last two are for being worn out over days: holding the head and shaking it, and sitting on the ground holding it with a blue face.
 * A frame may set `headOrientation` (a shaken head turns): the game decides what to do with it.
 */
const stooped = { armPose: "knees", headPose: "lowered", expression: "frown" } as const;
const sat = { bodyPose: "sitFloor", legs: "tucked", armPose: "knees", headPose: "lowered", expression: "frown" } as const;
export const wipeBrowGesture = frames([
    { armPose: "down", expression: "neutral" },
    { armPose: "down", expression: "frown" },
    { armPose: "brow", armSide: "right", expression: "frown" },
    { armPose: "brow", armSide: "right", expression: "frown", eyePose: "closed" },
    { armPose: "brow", armSide: "right", expression: "frown", eyePose: "closed", emote: "sweatdrop" },
    { armPose: "brow", armSide: "right", expression: "frown", eyePose: "closed" },
    { armPose: "brow", armSide: "right", expression: "neutral" },
    { armPose: "down", expression: "neutral" }
]);
export const stoopGesture = frames([
    { armPose: "down", expression: "neutral" },
    { armPose: "down", expression: "frown", headPose: "lowered" },
    { ...stooped },
    { ...stooped, eyePose: "closed" },
    { ...stooped, eyePose: "closed", emote: "sweatdrop" },
    { ...stooped }
]);
export const slumpGesture = frames([
    { ...stooped },
    { ...stooped, eyePose: "closed" },
    { ...stooped, eyePose: "closed", emote: "sweatdrop" },
    { ...sat },
    { ...sat, eyePose: "closed" },
    { ...sat, eyePose: "closed", emote: "sweatdrop" },
    { ...sat }
]);
export const faintGesture = frames([
    { ...stooped, eyePose: "closed" },
    { ...sat, eyePose: "closed", emote: "dizzy" },
    { ...sat, eyePose: "closed", complexion: "green", emote: "dizzy" },
    { bodyPose: "lie", lieSide: "right", complexion: "green", eyePose: "closed", expression: "frown", emote: "dizzy" },
    { bodyPose: "lie", lieSide: "right", complexion: "green", eyePose: "closed", expression: "frown" }
]);
export const headacheGesture = frames([
    { armPose: "down", expression: "neutral" },
    { armPose: "head", expression: "frown" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headOrientation: "left" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headOrientation: "right" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headOrientation: "left" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "down", expression: "frown" }
]);
export const drainedGesture = frames([
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headPose: "lowered", complexion: "blue" },
    { armPose: "head", expression: "frown", eyePose: "closed", headPose: "lowered", complexion: "blue", emote: "dizzy" },
    { bodyPose: "sitFloor", legs: "crossed", armPose: "head", complexion: "blue", headPose: "lowered", eyePose: "closed", expression: "frown", emote: "dizzy" },
    { bodyPose: "sitFloor", legs: "crossed", armPose: "head", complexion: "blue", headPose: "lowered", eyePose: "closed", expression: "frown" }
]);

export const gestures = { wipeBrow: wipeBrowGesture, stoop: stoopGesture, slump: slumpGesture, faint: faintGesture, headache: headacheGesture, drained: drainedGesture, wave: waveGesture, cheer: cheerGesture, drink: drinkGesture, receive: receiveGesture, laugh: laughGesture, cry: cryGesture, angry: angryGesture, dizzy: dizzyGesture, panic: panicGesture } as const;
export type GestureName = keyof typeof gestures;
