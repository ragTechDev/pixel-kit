import { useEffect, useMemo, useRef } from "react";
import { defaultTileTheme, tileSeasons } from "@ragtechdev/pixel-sprites";
import gameSource from "../play/game.ts?raw";
import { createPlay, DESKTOP_VIEW, HANDHELD_VIEW, type Play } from "../play/game";
import { FullscreenButton, Handheld } from "../play/Handheld";
import { PlayCanvas } from "../play/PlayCanvas";
import { SoundToggle } from "../play/SoundToggle";
import { playEvent, useUnlockOnGesture, useWorldMusic } from "../sound";
import { useFullscreen, useHandheld, useMediaQuery, useViewport, useWidth } from "../hooks";
import { href, setQuery, themeOf, type Route } from "../router";
import { Chips, CodeBlock } from "../ui";

const ENGINE = "https://github.com/ragTechDev/pixel-kit/tree/main/packages/pixel-engine";

/** Gives the world's characters new looks, and goes to the avatar studio to make one by hand. */
function Actions({ play, route }: { play: Play; route: Route }) {
    return (
        <div className="row">
            <button className="btn primary" onClick={() => play.randomize()}>Randomize avatars</button>
            <a className="btn" href={href(["avatars"], route)}>Make your own in the avatar studio</a>
        </div>
    );
}

function About() {
    return (
        <section id="how" className="panel stack">
            <h2>How it is made</h2>
            <p>
                The sprites package draws the map and the avatars and knows which tiles block. The engine runs the fixed-step loop, reads the keys, moves the hero a tile at a time, follows
                them with the camera, and switches scenes at a door. This is the whole world: no framework, no image files.
            </p>
            <details>
                <summary>Show the code</summary>
                <CodeBlock code={gameSource} />
            </details>
            <div className="row">
                <a className="btn" href={ENGINE}>Engine on GitHub ↗</a>
            </div>
        </section>
    );
}

export function PlayPage({ route }: { route: Route }) {
    const theme = themeOf(route);
    const handheld = useHandheld();
    // The page's current route, for the callback below: it runs long after the render that made it.
    const current = useRef(route);
    current.current = route;
    // Held upright, the phone's screen spans the page like the home page's demo: a whole-number zoom, and a view just wide
    // enough to fill the element's own width at it. On its side it is the handheld's 160 by 144 screen between the controls.
    const upright = !useMediaQuery("(orientation: landscape)");
    const [wrap, measured] = useWidth<HTMLDivElement>();
    const width = measured || document.documentElement.clientWidth;
    // In full screen, on any device, the game fills the screen whichever way it is held, and the controls sit over it.
    const full = useFullscreen();
    const touch = useMediaQuery("(pointer: coarse)");
    const span = handheld && upright && !full;
    // On its side the screen fills the window (a whole number of 16 px steps tall, so the browser's bars sliding away do not restart the world) and the controls sit over it.
    const overlay = full || (handheld && !upright);
    const { height } = useViewport();
    // A phone's screen is small, so it is zoomed 2x; a big screen in full screen takes as big a whole-number zoom as leaves a view of at least a handheld's size.
    const scale = overlay ? (handheld ? 2 : Math.max(2, Math.min(4, Math.floor(Math.min(width / HANDHELD_VIEW.width, height / HANDHELD_VIEW.height))))) : width <= 480 ? 2 : 3;
    const view = overlay ? { width: Math.max(HANDHELD_VIEW.width, Math.floor(width / scale)), height: Math.max(HANDHELD_VIEW.height, Math.floor(height / scale / 16) * 16) } : span ? { width: Math.min(Math.floor(width / scale), DESKTOP_VIEW.width), height: HANDHELD_VIEW.height } : handheld ? HANDHELD_VIEW : DESKTOP_VIEW;
    // Changing the view starts the world again.
    const play = useMemo(
        () => createPlay(
            { theme, onTheme: (next) => setQuery(current.current, { theme: next === defaultTileTheme ? undefined : next }), onSound: playEvent },
            view
        ),
        // The theme only seeds the first world; the line below keeps it in step afterwards.
        [view.width, view.height]
    );
    // Sound starts with the first key, click or tap on the page: a browser allows nothing sooner.
    useUnlockOnGesture();
    useWorldMusic();
    // The game reads this on every frame, so changing the season needs no restart.
    play.options.theme = theme;
    // #/play/code is a link straight to the code, for a phone where the demo on the home page is already the whole game.
    const toCode = route.path[1] === "code";
    useEffect(() => {
        if (!toCode) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById("how")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    }, [toCode]);

    if (handheld || full) {
        return (
            <div className="stack" style={{ gap: 0 }} ref={wrap}>
                <Handheld play={play} exitHref={full ? undefined : href([], route)} span={span || overlay ? scale : undefined} overlay={overlay} controls={handheld || touch} />
                {!full && (
                <div className="gb-about">
                    <section className="panel stack"><Actions play={play} route={route} /></section>
                    <About />
                </div>
                )}
            </div>
        );
    }
    return (
        <div className="stack" style={{ gap: 24 }}>
            <section className="panel stack">
                <h1>Play</h1>
                <p>
                    A small world built from the sprites and the engine. Click it, then walk with the arrow keys or WASD
                    {" "}(or the pad on a touch screen). Step onto the door of the restaurant (the house) or the grocer (the brick shop) to go inside, and back out through the door at the bottom.
                </p>
                <PlayCanvas play={play} maxScale={3} autoFocus />
                <Actions play={play} route={route} />
                <div className="row">
                    <SoundToggle className="btn" />
                    <FullscreenButton className="btn" />
                </div>
                <Chips
                    label="Season"
                    value={theme}
                    options={tileSeasons}
                    nativeLabel={false}
                    onPick={(next) => next && setQuery(route, { theme: next === defaultTileTheme ? undefined : next })}
                />
                <p className="muted">
                    Keys: arrows or WASD walk, Z or Space is A (speak to the character in front, who turns to face you and gets a comment over their head, or a heart if you were holding something, which you give them, or pick a crop or a tree's fruit and hold it; A again puts it down), hold X for B (run), and Enter is START (change the season). Sound starts off: press Sound on to hear a footstep as each foot lands, a pop when you speak to someone or pet an animal, a coin when you pick something up, a soft thud when you put it down or go through a door, a chime when you give something, a clink when an animal takes food, a bump when you walk into something solid, and a whoosh when the season changes. Quiet music plays under it all, the town tune outdoors and the house tune inside the restaurant and the grocer, and it changes as you go through a door. Sound off turns it all off again, and the choice is kept.
                    Water, trees, walls and the other characters stop you, because collision reads the same tile and object data that drew the map.
                </p>
                <p className="muted">On a phone this page becomes a handheld console, with a pad and A, B and START buttons on screen.</p>
            </section>
            <About />
        </div>
    );
}
