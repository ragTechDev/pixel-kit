import { flapCycle, foldCycle, spreadCycle, type AnimalWingPose } from "@ragtechdev/pixel-sprites";

/**
 * What a chicken's wings are doing when the button is pressed: at rest; opening from rest (`spreadCycle`) and going straight into a flap (`flapCycle`); finishing the flap she is in,
 * to where the wings are out, when the button is pressed again; and closing (`foldCycle`) back to rest. Each step is the next pose of the cycle, so the wings are never more than one
 * angle from where they were.
 */
export type WingMotion = { readonly phase: "rest" } | { readonly phase: "opening" | "flapping" | "finishing" | "closing"; readonly step: number };

export const resting: WingMotion = { phase: "rest" };

/** The button pressed: from rest (or while the wings are closing) they open and then flap; while they flap they finish the flap and close, and while they open they close again. */
export function pressed(motion: WingMotion): WingMotion {
    if (motion.phase === "rest" || motion.phase === "closing") return { phase: "opening", step: 0 };
    if (motion.phase === "finishing") return motion;
    // Pressed while they are still opening, they close by the steps they opened by: the pose after the one they are in, going back.
    if (motion.phase === "opening") return { phase: "closing", step: foldCycle.length - 1 - motion.step };
    return { phase: "finishing", step: motion.step };
}

/** One step on: the next pose of the cycle, and on to the next cycle when it ends. */
export function advance(motion: WingMotion): WingMotion {
    switch (motion.phase) {
        case "rest":
            return motion;
        case "opening":
            return motion.step + 1 < spreadCycle.length ? { phase: "opening", step: motion.step + 1 } : { phase: "flapping", step: 0 };
        case "flapping":
            return { phase: "flapping", step: (motion.step + 1) % flapCycle.length };
        case "finishing":
            // She finishes the flap she is in, until her wings are out, and then closes them from there.
            return flapCycle[motion.step] === "out" ? { phase: "closing", step: 0 } : { phase: "finishing", step: (motion.step + 1) % flapCycle.length };
        case "closing":
            return motion.step + 1 < foldCycle.length ? { phase: "closing", step: motion.step + 1 } : resting;
    }
}

/** The wing pose to show, or undefined at rest, when the chicken is as the page has her. */
export function wingPoseOf(motion: WingMotion): AnimalWingPose | undefined {
    switch (motion.phase) {
        case "rest":
            return undefined;
        case "opening":
            return spreadCycle[motion.step];
        case "flapping":
        case "finishing":
            return flapCycle[motion.step];
        case "closing":
            return foldCycle[motion.step];
    }
}
