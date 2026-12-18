import type { AvatarConfig } from "./buildAvatar";
import type { AvatarFrame } from "./cycles";

/**
 * Gestures: named animations of the face and arms, as frames to play in a loop, like the kit's other cycles. Spread a frame into a config
 * (`{ ...avatar, ...frame }`) to draw it. Each is a short loop of poses: how long to hold each frame is up to the game, but about a third of a second a
 * frame suits all of them. Anything held in the hand (a cup, a loaf) is the game's own: `avatarHands` says where the hand is in each frame.
 */
export type GestureFrame = Pick<AvatarConfig, "armPose" | "armSide" | "expression" | "blush" | "eyePose" | "mouthPose" | "emote" | "cycleRoom" | "headPose" | "headOrientation" | "complexion" | "bodyPose" | "legs" | "lieSide" | "lean" | "headHeight" | "headTurn" | "drain" | "drainTint">;

const frames = (list: readonly (AvatarFrame | GestureFrame)[]): readonly GestureFrame[] => list as readonly GestureFrame[];

/** A cycle where a mark comes and goes: every frame keeps room for it, so the picture stays the same size and the avatar does not shift when it appears. */
const withRoom: {
    (list: readonly GestureFrame[]): readonly GestureFrame[];
    (room: "on" | "turn", list: readonly GestureFrame[]): readonly GestureFrame[];
} = (first: "on" | "turn" | readonly GestureFrame[], second?: readonly GestureFrame[]): readonly GestureFrame[] =>
    (typeof first === "string" ? (second ?? []) : first).map((frame) => ({ ...frame, cycleRoom: typeof first === "string" ? first : ("on" as const) }));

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

/** Crying: closed eyes, and tears that come and go. Play it slowly. */
export const cryGesture = frames([{ emote: "tears", eyePose: "closed" }, { emote: "tears" }, { emote: "tears", eyePose: "closed" }, { emote: "none" }]);

/** Anger: fists, an anger mark flashing at the temple. */
export const angryGesture = frames([{ armPose: "work", emote: "anger" }, { armPose: "work", emote: "none" }]);

/** Dizzy: stars circling the head, the eyes shut and open. */
export const dizzyGesture = frames([{ emote: "dizzy", eyePose: "closed", expression: "surprised" }, { emote: "dizzy", eyePose: "open", expression: "surprised" }]);

/** Panic: surprise, with a bead of sweat, then the same with a wince. */
export const panicGesture = frames([{ armPose: "raised", expression: "surprised", emote: "sweatdrop" }, { armPose: "out", expression: "surprised", emote: "sweatdrop", eyePose: "closed" }]);

/**
 * Tiredness, in the order Harvest Moon shows it. Each is a sequence to play once, slowly (about two thirds of a second a frame), when the state is
 * reached: the last frame is the pose to hold afterwards for the ones that stay (`stoop`, `slump`, `faint`, `drained`), and the first frame is the
 * pose she was in before. `wipeBrow` and `headache` are small and end where they began. The first four are for spent strength: wiping the brow (the hand
 * holds a cloth, which is the game's own: see `avatarHands`), stooping with the hands on the knees, sitting down on the ground, and fainting: swaying on the feet, then falling and lying with a
 * green face. The last two are for being worn out over days: holding the head and shaking it, and sitting on the ground holding it with a blue face.
 * A frame may set `headTurn` (a shaken head turns, the body does not).
 */
const stooped = { armPose: "knees", headPose: "bowed" } as const;
const sat = { bodyPose: "sitFloor", legs: "crossed", armPose: "knees", headPose: "lowered" } as const;
/** Slumped on the ground, sat as crossed but with the soles of the feet showing, and the head held level so the upper body is as high as in the neutral pose. */
const slumped = { ...sat, legs: "splayed", headPose: "level" } as const;
export const wipeBrowGesture = withRoom(frames([
    { armPose: "down" },
    { armPose: "brow", armSide: "right", emote: "sweatdrop" },
    { armPose: "brow", armSide: "right", eyePose: "closed", emote: "sweatdrop" },
    { armPose: "browAcross", armSide: "right", eyePose: "closed", emote: "sweatdrop" },
    { armPose: "brow", armSide: "right", eyePose: "closed", emote: "sweatdrop" },
    { armPose: "browAcross", armSide: "right", eyePose: "closed" },
    { armPose: "brow", armSide: "right", eyePose: "closed" },
    { armPose: "brow", armSide: "right" },
    { armPose: "down" }
]));
export const stoopGesture = withRoom(frames([
    { armPose: "down" },
    { armPose: "down", headPose: "lowered", eyePose: "closed" },
    { ...stooped, eyePose: "closed" },
    { ...stooped, eyePose: "closed" },
    { ...stooped, eyePose: "closed", emote: "sweatdrop" },
    { ...stooped }
]));
export const slumpGesture = withRoom(frames([
    { ...stooped },
    { ...stooped, eyePose: "closed", emote: "sweatdrop" },
    { ...slumped },
    { ...slumped, eyePose: "closed", headPose: "bowed" },
    { ...slumped, eyePose: "closed", emote: "sweatdrop" },
    { ...slumped }
]));
/** Swaying on the feet, the eyes closed and the arms out for balance. */
const swaying = { armPose: "out", eyePose: "closed", expression: "frown", drainTint: "green" } as const;
export const faintGesture = withRoom(frames([
    { ...swaying, lean: "left", drain: "high" },
    { ...swaying, lean: "right", drain: "high" },
    { ...swaying, lean: "left", drain: "mid" },
    // Going over to the left: the head lower and over, the hands down and the right arm out to the left.
    { ...swaying, armPose: "fall", lean: "left", headPose: "lowered", drain: "mid" },
    // Down on the ground, belly down, the head held up.
    { ...swaying, bodyPose: "prone", drain: "low" },
    // Down on the ground, the head resting nearer it.
    { ...swaying, bodyPose: "prone", headHeight: "ground", drain: "low" }
]));
export const headacheGesture = withRoom("turn", frames([
    { armPose: "down", expression: "neutral" },
    { armPose: "head", expression: "frown" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headTurn: "left" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headTurn: "right" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "head", expression: "frown", eyePose: "closed", headTurn: "left" },
    { armPose: "head", expression: "frown", eyePose: "closed" },
    { armPose: "down", expression: "neutral" }
]));
/** Held on the ground as in `slump`, the hands to the head and the head shaken from side to side, as in `headache`. */
const shaking = { ...slumped, armPose: "head", expression: "frown", eyePose: "closed" } as const;
export const drainedGesture = withRoom("turn", frames([
    // Swaying and tipping over, as in `faint` but with the blue starting at the first frame, then down on the ground as the slump's third frame.
    ...faintGesture.slice(0, 4).map((frame) => ({ ...frame, drainTint: "blue" as const })),
    { ...slumped, drain: "mid" },
    // The blue goes on flowing down the face as the head is shaken.
    { ...shaking, drain: "mid" },
    { ...shaking, drain: "mid", headTurn: "left" },
    { ...shaking, drain: "mid" },
    { ...shaking, drain: "low", headTurn: "right" },
    { ...shaking, drain: "low" },
    { ...shaking, drain: "low", headTurn: "left" },
    { ...shaking, drain: "low" }
]));

export const gestures = { wipeBrow: wipeBrowGesture, stoop: stoopGesture, slump: slumpGesture, faint: faintGesture, headache: headacheGesture, drained: drainedGesture, wave: waveGesture, cheer: cheerGesture, drink: drinkGesture, receive: receiveGesture, laugh: laughGesture, cry: cryGesture, angry: angryGesture, dizzy: dizzyGesture, panic: panicGesture } as const;
export type GestureName = keyof typeof gestures;
