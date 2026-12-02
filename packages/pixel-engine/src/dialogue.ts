/** One thing a character says, optionally ending in a choice. `V` is whatever the game wants to hear back about a choice. */
export interface Line<V = string> {
    readonly speaker?: string;
    readonly text: string;
    /** If present, the player picks one when the text is complete, and the line is not over until they do. */
    readonly choices?: readonly Choice<V>[];
}

export interface Choice<V = string> {
    readonly label: string;
    readonly value: V;
}

export interface DialogueOptions {
    /** Letters shown per second. Default 40. Use `Infinity` to show a line at once. */
    readonly speed?: number;
}

/** `typed`: the line was still appearing, so it was completed. `next`: moved to the next line. `picked`: a choice was made. `done`: the conversation ended. `idle`: nothing is open. */
export type AdvanceResult = "typed" | "next" | "picked" | "done" | "idle";

export interface Dialogue<V = string> {
    /** True from `start` until the last line is dismissed. */
    readonly active: boolean;
    /** The line being said. */
    readonly line: Line<V> | undefined;
    /** The part of the line's text shown so far. */
    readonly shown: string;
    /** True when all of the line's text is shown. */
    readonly complete: boolean;
    /** The highlighted choice, or -1 when the line has none or is still being typed. */
    readonly choice: number;
    /** The values of the choices made in this conversation, in order. */
    readonly picks: readonly V[];
    /** Opens a conversation at its first line, replacing any open one. An empty list opens nothing. */
    start(lines: readonly Line<V>[]): void;
    /** Types the text out. Call it with each frame's `dt`. */
    update(dt: number): void;
    /** Moves the highlight between choices by `delta` (-1 up, 1 down), wrapping at the ends. */
    move(delta: number): void;
    /** The action button: completes a line being typed, picks the highlighted choice, or goes to the next line. */
    advance(): AdvanceResult;
    /** Closes the conversation at once, keeping `picks`. */
    close(): void;
}

/**
 * A conversation: lines that appear letter by letter, with choices. It holds the state only. You draw the box, the name and the
 * text from `line`, `shown` and `choice`, and decide what the words and the picks mean. It has no timer: feed it `dt`.
 */
export function createDialogue<V = string>({ speed = 40 }: DialogueOptions = {}): Dialogue<V> {
    if (!(speed > 0)) throw new Error("speed must be a positive number of letters per second");
    let lines: readonly Line<V>[] = [];
    let at = 0;
    let letters = 0;
    let highlight = 0;
    let open = false;
    let picks: V[] = [];
    const current = () => (open ? lines[at] : undefined);
    const shownCount = () => Math.min(current()?.text.length ?? 0, Math.floor(letters));
    const isComplete = () => open && shownCount() >= (current()?.text.length ?? 0);
    const leave = () => {
        open = false;
        return "done" as const;
    };
    const go = () => {
        at += 1;
        letters = 0;
        highlight = 0;
        return at < lines.length ? ("next" as const) : leave();
    };
    return {
        get active() {
            return open;
        },
        get line() {
            return current();
        },
        get shown() {
            return current()?.text.slice(0, shownCount()) ?? "";
        },
        get complete() {
            return isComplete();
        },
        get choice() {
            return isComplete() && current()?.choices?.length ? highlight : -1;
        },
        get picks() {
            return picks;
        },
        start(next) {
            lines = next;
            at = 0;
            letters = 0;
            highlight = 0;
            picks = [];
            open = next.length > 0;
        },
        update(dt) {
            if (open && !isComplete()) letters += Math.max(0, dt) * speed;
        },
        move(delta) {
            const count = current()?.choices?.length ?? 0;
            if (!isComplete() || count === 0) return;
            highlight = (((highlight + Math.sign(delta)) % count) + count) % count;
        },
        advance() {
            const line = current();
            if (!line) return "idle";
            if (!isComplete()) {
                letters = line.text.length;
                return "typed";
            }
            if (line.choices?.length) {
                picks = [...picks, line.choices[highlight].value];
                const result = go();
                return result === "done" ? "done" : "picked";
            }
            return go();
        },
        close() {
            open = false;
        }
    };
}
