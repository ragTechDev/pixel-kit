import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Action, Direction, Input } from "@ragtechdev/pixel-engine";
import { useFullscreen, useMediaQuery, useViewport } from "../hooks";
import type { Play } from "./game";
import { capture, PlayCanvas } from "./PlayCanvas";
import { SoundToggle } from "./SoundToggle";

/** Within this fraction of the pad's width from its middle, a touch is on no arm. */
const DEAD_ZONE = 0.12;

const glyph: Record<Direction, string> = { up: "▲", down: "▼", left: "◀", right: "▶" };

type FullscreenDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

const fullscreenElement = () => (document as FullscreenDocument).fullscreenElement ?? (document as FullscreenDocument).webkitFullscreenElement ?? null;

/** Takes the whole screen, or gives it back. Safari's older prefixed calls count too. Left out where the browser has neither (an iPhone's). */
export function FullscreenButton({ className = "gb-exit" }: { className?: string }) {
    const full = useFullscreen();
    const root = document.documentElement as FullscreenElement;
    if (!root.requestFullscreen && !root.webkitRequestFullscreen) return null;
    const toggle = () => {
        const doc = document as FullscreenDocument;
        const result = fullscreenElement() ? (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.()) : root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen?.();
        void Promise.resolve(result).catch(() => {});
    };
    return (
        <button type="button" className={className} aria-pressed={full} onClick={toggle}>
            {full ? "Exit full screen" : "Full screen"}
        </button>
    );
}

/** One four-way pad. A thumb can slide from arm to arm without lifting, as on a handheld. */
function Cross({ input }: { input: Input }) {
    const box = useRef<HTMLDivElement>(null);
    const held = useRef<Direction | undefined>(undefined);
    const touching = useRef(false);
    const [lit, setLit] = useState<Direction>();
    const set = (next: Direction | undefined) => {
        if (held.current === next) return;
        if (held.current) input.release(held.current);
        if (next) input.press(next);
        held.current = next;
        setLit(next);
    };
    const read = (event: PointerEvent<HTMLDivElement>): Direction | undefined => {
        const rect = box.current!.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        if (Math.hypot(x, y) < rect.width * DEAD_ZONE) return undefined;
        return Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down";
    };
    const end = () => {
        touching.current = false;
        set(undefined);
    };
    // Leaving the page with a finger on the pad must not leave a direction held.
    useEffect(() => () => {
        if (held.current) input.release(held.current);
    }, [input]);
    return (
        <div
            ref={box}
            className="gb-cross"
            role="group"
            aria-label="Directional pad"
            onPointerDown={(event) => {
                event.preventDefault();
                capture(event);
                touching.current = true;
                set(read(event));
            }}
            onPointerMove={(event) => {
                if (touching.current) set(read(event));
            }}
            onPointerUp={end}
            onPointerCancel={end}
            onContextMenu={(event) => event.preventDefault()}
        >
            {(Object.keys(glyph) as Direction[]).map((direction) => (
                <span key={direction} className={`gb-arm gb-arm-${direction}`} data-lit={lit === direction || undefined} aria-hidden>
                    {glyph[direction]}
                </span>
            ))}
        </div>
    );
}

/** A button that holds an action while it is pressed. Space and Enter work too, for a keyboard user who tabs to it. */
function Key({ input, action, className, label, caption }: { input: Input; action: Action; className: string; label: string; caption: string }) {
    const [down, setDown] = useState(false);
    const press = () => {
        input.press(action);
        setDown(true);
    };
    const release = () => {
        input.release(action);
        setDown(false);
    };
    const isActivate = (event: KeyboardEvent) => event.key === " " || event.key === "Enter";
    return (
        <div className="gb-key-wrap">
            <button
                className={`gb-key ${className}`}
                aria-label={label}
                data-down={down || undefined}
                onPointerDown={(event) => {
                    event.preventDefault();
                    capture(event);
                    press();
                }}
                onPointerUp={release}
                onPointerCancel={release}
                onKeyDown={(event) => {
                    if (isActivate(event) && !event.repeat) {
                        event.preventDefault();
                        press();
                    }
                }}
                onKeyUp={(event) => {
                    if (isActivate(event)) release();
                }}
                onContextMenu={(event) => event.preventDefault()}
            />
            <span className="gb-caption" aria-hidden>{caption}</span>
        </div>
    );
}

/**
 * The pad, START, A and B, a hint and the speaker grille: the lower half of the console. Put it in a grid that names the
 * areas cross, center, buttons, hint and speaker.
 */
function Controls({ input }: { input: Input }) {
    return (
        <>
            <Cross input={input} />
            <div className="gb-center">
                <Key input={input} action="start" className="gb-pill" label="Start: change the season" caption="Start" />
            </div>
            <div className="gb-buttons">
                <Key input={input} action="b" className="gb-round" label="B: hold to run" caption="B" />
                <Key input={input} action="a" className="gb-round" label="A: speak, or pick up what is in front" caption="A" />
            </div>
            <p className="gb-hint">A speak or pick up · B hold to run · Start season</p>
            <div className="gb-speaker" aria-hidden>
                <span /><span /><span />
            </div>
        </>
    );
}

/** The lower half of the console on its own, to sit under a screen that spans the page. */
export function ConsoleDeck({ input }: { input: Input }) {
    return (
        <div className="gb gb-deck">
            <div className="gb-strip" aria-hidden>ragTech Pixel Kit</div>
            <Controls input={input} />
        </div>
    );
}

/**
 * The world as a handheld console, for a phone: the screen in a bezel, a cross pad under the left thumb, A and B under
 * the right, and START in the middle. Held upright the screen is on top; on its side the pad and buttons move to the
 * sides. The picture stays at a whole-number zoom, so every game pixel is the same size. With `overlay` (held on its side,
 * with `span` as the zoom) the screen fills the whole window and the controls are drawn transparent on top of it. In full screen, on any device, that is the layout: with no `exitHref` the
 * only way out is the full screen button, and with `controls` off (a keyboard and no touch screen) the pad and buttons are left out and the game takes the keys at once.
 */
export function Handheld({ play, exitHref, span, overlay, controls = true }: { play: Play; exitHref?: string; span?: number; overlay?: boolean; controls?: boolean }) {
    const { width, height } = useViewport();
    const landscape = useMediaQuery("(orientation: landscape)");
    const { view } = play;
    // Upright: the width less the shell and bezel. On its side the pad and the buttons take 316 px of the width
    // (shell, bezel, a 132 px pad, 130 px of buttons and the gaps) and the screen, its bezel and the shell take 40 px of the height.
    const fit = landscape
        ? Math.min(Math.floor((width - 316) / view.width), Math.floor((height - 40) / view.height))
        : Math.floor((width - 36) / view.width);
    // With `span` (the zoom) the screen fills the width edge to edge and the view was sized to match, so use that zoom as it is.
    const scale = span ?? Math.max(1, Math.min(3, fit));
    const input = play.game.input;
    if (overlay) {
        return (
            <div className="gb gb-over">
                <div className="gb-over-screen">
                    <PlayCanvas play={play} scale={scale} pad={false} fill autoFocus={!controls} />
                </div>
                <div className="gb-top">
                    {exitHref && <a className="gb-exit" href={exitHref}>◂ Exit</a>}
                    <SoundToggle />
                    <FullscreenButton />
                </div>
                {controls && (
                    <div className="gb-over-controls">
                        <Controls input={input} />
                    </div>
                )}
            </div>
        );
    }
    return (
        <div className="gb">
            <div className="gb-top">
                {exitHref && <a className="gb-exit" href={exitHref}>◂ Exit</a>}
                <SoundToggle />
                <FullscreenButton />
            </div>
            <div className={`gb-bezel${span ? " gb-span" : ""}`}>
                <span className="gb-led" aria-hidden />
                <PlayCanvas play={play} scale={scale} pad={false} fill={!!span} />
                <span className="gb-label" aria-hidden>ragTech Pixel Kit</span>
            </div>
            <Controls input={input} />
        </div>
    );
}
