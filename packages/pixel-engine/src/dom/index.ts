import { isAction, type Action, type Direction, type Game, type Input } from "../index";

/** Maps `KeyboardEvent.code` values to actions. Arrows or WASD to move, Space or Z for A, X or Escape for B, Enter for start. */
export const defaultKeymap: Readonly<Record<string, Action>> = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    KeyW: "up",
    KeyS: "down",
    KeyA: "left",
    KeyD: "right",
    Space: "a",
    KeyZ: "a",
    KeyX: "b",
    Escape: "b",
    Enter: "start"
};

export type KeyTarget = Pick<EventTarget, "addEventListener" | "removeEventListener">;

interface KeyLike {
    readonly code: string;
    readonly ctrlKey?: boolean;
    readonly metaKey?: boolean;
    readonly altKey?: boolean;
    preventDefault(): void;
}

const own = Object.prototype.hasOwnProperty;

/**
 * Sends key presses on `target` to an input. Keys are matched by position (`event.code`), so
 * they work on any keyboard layout. Keys with Ctrl, Cmd or Alt held are left alone so browser
 * shortcuts keep working. Everything is released when the target loses focus. Returns a function that detaches it.
 */
export function attachKeyboard(target: KeyTarget, input: Input, keymap: Readonly<Record<string, Action>> = defaultKeymap): () => void {
    const actionFor = (event: KeyLike): Action | undefined => {
        if (event.ctrlKey || event.metaKey || event.altKey) return undefined;
        const action = own.call(keymap, event.code) ? keymap[event.code] : undefined;
        return isAction(action) ? action : undefined;
    };
    const down = (event: Event) => {
        const action = actionFor(event as unknown as KeyLike);
        if (!action) return;
        event.preventDefault();
        input.press(action);
    };
    const up = (event: Event) => {
        const action = actionFor(event as unknown as KeyLike);
        if (!action) return;
        event.preventDefault();
        input.release(action);
    };
    const blur = () => input.clear();
    target.addEventListener("keydown", down);
    target.addEventListener("keyup", up);
    target.addEventListener("blur", blur);
    return () => {
        target.removeEventListener("keydown", down);
        target.removeEventListener("keyup", up);
        target.removeEventListener("blur", blur);
    };
}

/** What the pad code needs of an element: pointer events and, to read where a touch is, its box. */
export interface PadElement extends KeyTarget {
    getBoundingClientRect(): { left: number; top: number; width: number; height: number };
    setPointerCapture?(pointerId: number): void;
}

/** Which arm of a four-way pad a touch at (`x`, `y`) from its middle is on, or undefined inside the dead zone (a fraction of `size`, default 0.12). */
export function crossDirection(x: number, y: number, size: number, deadZone = 0.12): Direction | undefined {
    if (Math.hypot(x, y) < size * deadZone) return undefined;
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down";
}

export interface CrossOptions {
    /** Fraction of the pad's width from its middle where a touch is on no arm. Default 0.12. */
    readonly deadZone?: number;
    /** Called when the arm held changes (undefined: none), so the page can light it. */
    readonly onChange?: (direction: Direction | undefined) => void;
}

type PointerLike = { clientX: number; clientY: number; pointerId: number; preventDefault(): void };

/**
 * Makes an element a four-way pad: a touch holds the arm it is on, and a thumb can slide from arm to arm without lifting. The element's look is
 * yours. Returns a function that detaches it and releases the arm.
 */
export function attachCross(element: PadElement, input: Input, { deadZone, onChange }: CrossOptions = {}): () => void {
    let held: Direction | undefined;
    let touching = false;
    const set = (next: Direction | undefined) => {
        if (held === next) return;
        if (held) input.release(held);
        if (next) input.press(next);
        held = next;
        onChange?.(next);
    };
    const read = (event: PointerLike) => {
        const rect = element.getBoundingClientRect();
        return crossDirection(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2), rect.width, deadZone);
    };
    const down = (event: Event) => {
        const pointer = event as unknown as PointerLike;
        pointer.preventDefault();
        element.setPointerCapture?.(pointer.pointerId);
        touching = true;
        set(read(pointer));
    };
    const move = (event: Event) => {
        if (touching) set(read(event as unknown as PointerLike));
    };
    const end = () => {
        touching = false;
        set(undefined);
    };
    const quiet = (event: Event) => event.preventDefault();
    const events: [string, (event: Event) => void][] = [["pointerdown", down], ["pointermove", move], ["pointerup", end], ["pointercancel", end], ["lostpointercapture", end], ["contextmenu", quiet]];
    for (const [type, handler] of events) element.addEventListener(type, handler);
    return () => {
        for (const [type, handler] of events) element.removeEventListener(type, handler);
        end();
    };
}

/**
 * Makes an element a button that holds `action` while it is pressed. `onChange` is called with true and false as it goes down and up, so the page
 * can show it. Returns a function that detaches it and lets go.
 */
export function attachHoldButton(element: PadElement, input: Input, action: Action, onChange?: (down: boolean) => void): () => void {
    let down = false;
    const set = (next: boolean) => {
        if (down === next) return;
        down = next;
        if (next) input.press(action);
        else input.release(action);
        onChange?.(next);
    };
    const press = (event: Event) => {
        const pointer = event as unknown as PointerLike;
        pointer.preventDefault();
        element.setPointerCapture?.(pointer.pointerId);
        set(true);
    };
    const release = () => set(false);
    const quiet = (event: Event) => event.preventDefault();
    const events: [string, (event: Event) => void][] = [["pointerdown", press], ["pointerup", release], ["pointercancel", release], ["lostpointercapture", release], ["contextmenu", quiet]];
    for (const [type, handler] of events) element.addEventListener(type, handler);
    return () => {
        for (const [type, handler] of events) element.removeEventListener(type, handler);
        release();
    };
}

export interface StartOptions {
    /** Size of the picture in game pixels. The canvas is exactly this big; scenes draw at 1:1. */
    readonly width: number;
    readonly height: number;
    /** Whole-number zoom for the canvas on screen. Default 1. */
    readonly scale?: number;
    /** Replacements for `requestAnimationFrame` and `cancelAnimationFrame`, for tests. */
    readonly requestFrame?: (callback: (time: number) => void) => number;
    readonly cancelFrame?: (handle: number) => void;
}

/**
 * Runs a game on a canvas with requestAnimationFrame. The canvas holds one pixel per game
 * pixel and the browser scales it up without smoothing. Returns a function that stops it.
 */
export function start(game: Game<CanvasRenderingContext2D>, canvas: HTMLCanvasElement, options: StartOptions): () => void {
    const { width, height, scale = 1 } = options;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
        throw new Error("width and height must be whole numbers of game pixels");
    }
    if (!Number.isInteger(scale) || scale < 1) throw new Error("scale must be a whole number, so pixels stay square");
    const request = options.requestFrame ?? ((callback) => requestAnimationFrame(callback));
    const cancel = options.cancelFrame ?? ((handle) => cancelAnimationFrame(handle));

    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = `${height * scale}px`;
    canvas.style.imageRendering = "pixelated";
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("A 2D canvas is not available");
    ctx.imageSmoothingEnabled = false;

    let running = true;
    let handle = 0;
    let last: number | undefined;
    const frame = (time: number) => {
        if (!running) return;
        game.advance(last === undefined ? 0 : (time - last) / 1000);
        last = time;
        ctx.clearRect(0, 0, width, height);
        game.render(ctx);
        handle = request(frame);
    };
    handle = request(frame);
    return () => {
        running = false;
        cancel(handle);
    };
}
