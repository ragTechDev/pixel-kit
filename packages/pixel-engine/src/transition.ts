export interface TransitionOptions {
    /** Seconds the screen takes to fade out before the move. Default 0.22. */
    readonly out?: number;
    /** Seconds it takes to fade back in after. Default 0.22. */
    readonly in?: number;
}

export interface Transition {
    /** True from `start` until the screen has faded back in. */
    readonly active: boolean;
    /** True while the screen is fading out, before the move: the player waits. */
    readonly leaving: boolean;
    /** How covered the screen is, from 0 (clear) up to 1 (covered). Paint a colour over the picture at this opacity. */
    readonly alpha: number;
    /** Starts fading out and, once covered, runs `action` (go to the other room), then fades back in. Ignored (returns false) while one is already running. */
    start(action: () => void): boolean;
    update(dt: number): void;
}

/** A soft cut between two places: fade out, make the move while the screen is covered, fade in. It paints nothing; the game paints `alpha`. */
export function createTransition({ out = 0.22, in: back = 0.22 }: TransitionOptions = {}): Transition {
    if (!(out > 0) || !(back > 0)) throw new Error("out and in must be positive numbers of seconds");
    let leaving: { left: number; action: () => void } | undefined;
    let arriving = 0;
    return {
        get active() {
            return leaving !== undefined || arriving > 0;
        },
        get leaving() {
            return leaving !== undefined;
        },
        get alpha() {
            return Math.min(1, Math.max(0, leaving ? 1 - leaving.left / out : arriving > 0 ? arriving / back : 0));
        },
        start(action) {
            if (leaving) return false;
            leaving = { left: out, action };
            return true;
        },
        update(dt) {
            if (arriving > 0) arriving -= dt;
            if (leaving && (leaving.left -= dt) <= 0) {
                const { action } = leaving;
                leaving = undefined;
                arriving = back;
                action();
            }
        }
    };
}
