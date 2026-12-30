import { isAction, visibleArea, type Action, type Direction, type Game, type Input, type ViewportLike, type VisibleArea } from "../index";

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

/**
 * Tells the browser not to handle touches on `element` itself (no double-tap zoom, no pinch, no scroll, no long-press menu). Safari reads quick
 * taps on a pad as a double tap and zooms the page, and cancelling the pointer events does not stop it: the touch events have to be cancelled too.
 * Pointer events still arrive. Returns a function that detaches it.
 */
function quietTouches(element: PadElement): () => void {
    const quiet = (event: Event) => event.preventDefault();
    const types = ["touchstart", "touchmove", "touchend"];
    for (const type of types) element.addEventListener(type, quiet, { passive: false });
    return () => {
        for (const type of types) element.removeEventListener(type, quiet);
    };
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
    const unquiet = quietTouches(element);
    return () => {
        for (const [type, handler] of events) element.removeEventListener(type, handler);
        unquiet();
        end();
    };
}

/**
 * Which way a floating stick points, from where the thumb landed: undefined inside the dead zone (a fraction of `radius`, default 0.3). A stick
 * already pointing one way keeps it until the other way is clearly stronger (`stick`, default 1.3 times), so a thumb near the diagonal does not
 * flicker between two directions.
 */
export function stickDirection(x: number, y: number, radius: number, deadZone = 0.3, held?: Direction, stick = 1.3): Direction | undefined {
    if (Math.hypot(x, y) < radius * deadZone) return undefined;
    const horizontal: Direction = x < 0 ? "left" : "right";
    const vertical: Direction = y < 0 ? "up" : "down";
    if (held === horizontal) return Math.abs(y) > Math.abs(x) * stick ? vertical : horizontal;
    if (held === vertical) return Math.abs(x) > Math.abs(y) * stick ? horizontal : vertical;
    return Math.abs(x) > Math.abs(y) ? horizontal : vertical;
}

/** What the page needs to draw a floating stick: where it is, and where the thumb is on it (both in the zone's own pixels). */
export interface StickState {
    /** A thumb is down. */
    readonly active: boolean;
    /** Where the stick's base is: where the thumb landed, moved along if the thumb dragged further than `radius`. */
    readonly base: { readonly x: number; readonly y: number };
    /** Where the thumb is, held within `radius` of the base. */
    readonly thumb: { readonly x: number; readonly y: number };
    /** The way it points (undefined: none). */
    readonly direction: Direction | undefined;
}

export interface StickOptions {
    /** How far the thumb can move from the base, in pixels. Default 40. */
    readonly radius?: number;
    /** Fraction of `radius` where the stick points nowhere. Default 0.3. */
    readonly deadZone?: number;
    /** Called when the stick appears, moves or goes, so the page can draw it. */
    readonly onChange?: (state: StickState) => void;
}

/**
 * Makes an element a floating stick, as in most phone games: a thumb that lands anywhere on it puts the stick there, and dragging holds the
 * direction (up, down, left or right) until it lifts. The stick follows a thumb that drags past `radius`, so it never has to be found again. Only
 * the first touch counts. The look is yours: it tells you where the base and the thumb are. Returns a function that detaches it and lets go.
 */
export function attachStick(element: PadElement, input: Input, { radius = 40, deadZone = 0.3, onChange }: StickOptions = {}): () => void {
    let touch: number | undefined;
    let held: Direction | undefined;
    let base = { x: 0, y: 0 };
    const point = (event: PointerLike) => {
        const rect = element.getBoundingClientRect();
        return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const show = (thumb: { x: number; y: number }, active: boolean) => onChange?.({ active, base, thumb, direction: held });
    const set = (next: Direction | undefined) => {
        if (held === next) return;
        if (held) input.release(held);
        if (next) input.press(next);
        held = next;
    };
    const down = (event: Event) => {
        const pointer = event as unknown as PointerLike;
        pointer.preventDefault();
        if (touch !== undefined) return;
        touch = pointer.pointerId;
        element.setPointerCapture?.(pointer.pointerId);
        base = point(pointer);
        show(base, true);
    };
    const move = (event: Event) => {
        const pointer = event as unknown as PointerLike;
        if (touch !== pointer.pointerId) return;
        const at = point(pointer);
        let dx = at.x - base.x;
        let dy = at.y - base.y;
        const far = Math.hypot(dx, dy);
        if (far > radius) {
            // Dragged past the edge: the base is pulled along, so the thumb stays on the stick.
            base = { x: at.x - (dx / far) * radius, y: at.y - (dy / far) * radius };
            dx = at.x - base.x;
            dy = at.y - base.y;
        }
        set(stickDirection(dx, dy, radius, deadZone, held));
        show(at, true);
    };
    const end = (event?: Event) => {
        const pointer = event as unknown as PointerLike | undefined;
        if (pointer && touch !== undefined && pointer.pointerId !== touch) return;
        touch = undefined;
        set(undefined);
        show(base, false);
    };
    const quiet = (event: Event) => event.preventDefault();
    const events: [string, (event: Event) => void][] = [["pointerdown", down], ["pointermove", move], ["pointerup", end], ["pointercancel", end], ["lostpointercapture", end], ["contextmenu", quiet]];
    for (const [type, handler] of events) element.addEventListener(type, handler);
    const unquiet = quietTouches(element);
    return () => {
        for (const [type, handler] of events) element.removeEventListener(type, handler);
        unquiet();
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
    const unquiet = quietTouches(element);
    return () => {
        for (const [type, handler] of events) element.removeEventListener(type, handler);
        unquiet();
        release();
    };
}

/** The window as `watchVisibleArea` reads it; the browser's `window` is one. */
export interface WindowLike extends KeyTarget {
    readonly innerHeight: number;
    readonly visualViewport?: (ViewportLike & KeyTarget) | null;
    scrollTo(x: number, y: number): void;
}

/**
 * Tells `onChange` the part of the window a person can see (`visibleArea`), now and whenever it changes: an on-screen keyboard opening or
 * closing, the phone turning, the window resized. Use it to keep a sheet with text fields above the keyboard, on a page pinned in place where
 * the browser cannot scroll a field into view. When the keyboard closes it scrolls the window back to its top, as iOS Safari can leave a pinned
 * page panned (`resetScroll: false` to leave it). Returns a function that stops listening.
 */
export function watchVisibleArea(
    onChange: (area: VisibleArea) => void,
    { window: win = globalThis as unknown as WindowLike, resetScroll = true }: { window?: WindowLike; resetScroll?: boolean } = {}
): () => void {
    let last: VisibleArea | undefined;
    const check = () => {
        const area = visibleArea(win.innerHeight, win.visualViewport ?? undefined);
        if (last && last.top === area.top && last.height === area.height && last.keyboard === area.keyboard) return;
        if (resetScroll && last?.keyboard && !area.keyboard) win.scrollTo(0, 0);
        last = area;
        onChange(area);
    };
    const sources: [KeyTarget, string][] = [[win, "resize"], [win, "orientationchange"]];
    if (win.visualViewport) sources.push([win.visualViewport, "resize"], [win.visualViewport, "scroll"]);
    for (const [target, type] of sources) target.addEventListener(type, check);
    check();
    return () => {
        for (const [target, type] of sources) target.removeEventListener(type, check);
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
