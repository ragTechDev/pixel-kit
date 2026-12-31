# @ragtechdev/pixel-engine

A small game runtime for pixel-art worlds built with [`@ragtechdev/pixel-sprites`](../pixel-sprites). It gives you the parts every tile-based game needs and nothing else: a fixed-step loop, input, a camera, tile-by-tile movement with collision, and scenes.

- **Guides** with the loop, input, camera, walking, doors and scenes explained are in the [docs](https://ragtechdev.github.io/pixel-kit/#/docs/engine).
- **No framework needed.** The core entry is plain TypeScript with no DOM and no React, so it runs in a browser, in a test or on a server. A React component is a separate, optional entry.
- **About 3.4 KB gzipped** for everything (see [Size](#size)). The sprites library is a peer dependency, not bundled.
- **Pixel-perfect.** The canvas holds one pixel per game pixel and the browser scales it up without smoothing. Zoom is a whole number, and the camera only ever lands on whole pixels.
- **Constrained on purpose.** Players act through a fixed set of actions (`up`, `down`, `left`, `right`, `a`, `b`, `start`). Keys and buttons map onto them. There is no API for arbitrary art.

## Install

```sh
npm install @ragtechdev/pixel-engine @ragtechdev/pixel-sprites
```

`react` is an optional peer, needed only for the `/react` entry.

Starting from scratch? `npm create @ragtechdev/pixel-game my-game` writes a project that already uses the engine and the sprites, with a town and a door to walk through. See [`@ragtechdev/create-pixel-game`](../create-pixel-game).

## Quick start

A hero walks around a small map. Water and tree trunks block the way, because collision reads the same tile and object data that drew the map.

```ts
import { buildAvatar, buildMap, defineMap, mapTileSize, townTileset, TILE_SIZE } from "@ragtechdev/pixel-sprites";
import { drawRaster } from "@ragtechdev/pixel-sprites/canvas";
import { createCamera, createGame, createWalker, isWalkable } from "@ragtechdev/pixel-engine";
import { attachKeyboard, start } from "@ragtechdev/pixel-engine/dom";

const map = defineMap(townTileset, ["gggg", "gwgg", "gggg"]);
const ground = buildMap(map);
const tiles = mapTileSize(map);
const camera = createCamera({ width: 128, height: 96 }, { width: tiles.width * TILE_SIZE, height: tiles.height * TILE_SIZE });

const sprites = {
    up: buildAvatar({ headOrientation: "back" }),
    down: buildAvatar({ headOrientation: "front" }),
    left: buildAvatar({ headOrientation: "left" }),
    right: buildAvatar({ headOrientation: "right" })
};

const game = createGame({
    scene: (game) => {
        const hero = createWalker({ x: 1, y: 0 });
        const canEnter = (x, y) => isWalkable(map, x, y);
        return {
            update(dt) {
                const direction = game.input.heldDirection();
                if (direction) hero.walk(direction, canEnter);
                hero.update(dt);
                camera.follow(hero.x + TILE_SIZE / 2, hero.y + TILE_SIZE / 2);
            },
            render(ctx) {
                drawRaster(ctx, ground, -camera.x, -camera.y);
                // The avatar is a tile and a half tall, so it stands 8 px above its tile.
                drawRaster(ctx, sprites[hero.facing], hero.x - camera.x, hero.y - camera.y - 8);
            }
        };
    }
});

const canvas = document.querySelector("canvas");
canvas.tabIndex = 0; // a canvas needs focus to receive keys
attachKeyboard(canvas, game.input);
const stop = start(game, canvas, { width: 128, height: 96, scale: 4 });
```

Arrow keys or WASD move, Space or Z is `a`, X or Escape is `b`, Enter is `start`. Pass your own map as the third argument of `attachKeyboard`.

## Audio

The `/audio` entry makes short sound effects and looping music from a fixed set of names and plain-data tracks. Nothing is loaded: sounds are synthesised with the Web Audio API, so there are no files, and no API accepts audio data. It is browser-only, so it is a separate entry and the core stays free of the DOM. Where there is no `AudioContext` (a test, a server, an old browser) `supported` is `false` and every method does nothing.

```ts
import { createAudio, createMusic, tracks } from "@ragtechdev/pixel-engine/audio";

const audio = createAudio({ volume: 0.6 });
const music = createMusic(audio);

// Browsers start audio only after a gesture, so unlock it from a key or a tap.
window.addEventListener("keydown", () => {
    audio.unlock();
    if (!music.playing) music.play(tracks.town);
}, { once: true });

audio.play("coin");
audio.play("footstep", { pitch: 1.2, volume: 0.5 });
```

- `createAudio({ volume?, muted? })` returns `{ supported, unlock(), volume, muted, play(name, { pitch?, volume? }), stop(), playing }`. `stop()` silences the effects still sounding (not the music) and `playing` is true while one is. `volume` is 0 to 1 and `pitch` is a multiplier, clamped to 0.5 to 2.
- The sound names are fixed: `whoosh`, `thud`, `pop`, `coin`, `jump`, `hit`, `footstep`, `clink`, `click`, `success`, `fail` and `explosion`.
- `createMusic(audio)` returns `{ play(track), stop(), volume, playing }`. A `Track` is data: a `tempo`, a `scale` (semitone offsets), a `root` note and `patterns`, each a fixed instrument (the chip voices `square`, `pulse`, `triangle`, `noise` and `hat`, or the synthesised `flute`, `strings`, `piano`, `bell` and `pluck`; `noise` and `hat` ignore the note) with steps that are scale degrees or `null` rests. Set `loop: false` for a jingle.
- `tracks` holds three ready-made tracks: `town`, `house` and `jingle`.

## React

```tsx
import { GameView, useGame } from "@ragtechdev/pixel-engine/react";

function Town() {
    const game = useGame(createTownGame); // builds the game once; createGame as above
    return <GameView game={game} width={128} height={96} scale={4} title="A small town" autoFocus />;
}
```

`GameView` mounts the canvas, runs the game and stops it on unmount. By default it reads keys only while the canvas has focus, so a page with forms keeps its keys; pass `keyboard="window"` to listen everywhere.

## What is in the box

| Entry | Export | What it does |
|---|---|---|
| core | `createLoop` | A fixed-timestep accumulator. Feed it elapsed seconds, it runs whole steps and tells you how far into the next one you are. It owns no timer. |
| core | `createInput` | Held and just-pressed actions, and the direction held last. |
| core | `createCamera`, `cameraOrigin` | Follows a point, stays inside the world, and centres a world smaller than the view. Whole pixels only. |
| core | `createWalker`, `isWalkable`, `neighbor` | One tile step at a time, drawn smoothly between tiles. `update` returns true on arrival, the moment to check for a door with `queryCell`. |
| core | `createMover`, `isOpen`, `overlaps` | Free movement: a pixel at a time, stopping flush against walls (a building's drawn outline, not the edge of its tiles), with the roof rows open so it can walk behind. `isOpen` checks a box against the map's `solidBoxes`. |
| core | `legPoseOf` | The legs of a walking character for this frame, as an avatar's `legPose`, worked out from how far it has travelled so the feet match the ground (and run backwards walking left or up). Works with a walker or a mover; `"neutral"` when standing still. |
| core | `createCarry` | An avatar picking an object up and holding on to it. It counts the time (bend, lift overhead, show, then carry) and says where the object and the avatar go on each frame, so it carries any picture. It draws nothing. |
| core | `stepToward` | One step toward a point, across first and then up or down, and whether it has arrived. It checks nothing in the world, so the game decides if the step is allowed. Use it to walk a list of points. |
| core | `createWanderer` | Someone who strolls or runs between cells of an area, resting between walks. It takes a random function (the engine has none) and a test for where they can stand, and it gives where they are, whether they are moving and which way they face. |
| core | `createTransition` | A soft cut between two places: fade out, run the move while the screen is covered, fade in. It says how covered the screen is; the game paints it. |
| core | `createToss` | An item handed from one point to another in a little arc, landing on a person who moves if `to` is a function. It draws nothing and takes any item. |
| core | `fitWindow` | A whole-number zoom and the view size that fills a window at it, so a wide window shows more of the world, not bars. |
| core | `fitTouchScreen` | The same on a touch screen, read from the screen rather than the window: the zoom stays put while toolbars come and go and when the screen is turned, a phone held sideways zooms further (and says so, for a layout to follow), and a window that is only part of the screen (split screen) is fitted to itself and still shows a least number of tiles. |
| core | `visibleArea`, `scrollToShow` | The part of the window an on-screen keyboard leaves (where it starts, how tall it is, and whether a keyboard is open), and how far a scroll container must scroll to show a text field there without jumping when it is already in view. |
| core | `createPopups` | A picture that appears on top of something else for a moment, such as a heart over a character. It keeps the time and says where each popup is on every frame (centred above a rectangle, or above a function that follows something that moves), floating up and fading out. It draws nothing and takes any item: an icon, an object or an avatar. |
| core | `createDialogue` | A conversation: lines that appear letter by letter, with choices. It holds the state (the line, the text shown so far, the highlighted choice, the values picked) and draws nothing; you draw the box and decide what the words and picks mean. |
| core | `createClock` | A day number and an hour that advance with the game's time. `update` returns how many days ended, so daily work (growth, weather, a new quest step) happens when it is not 0. |
| core | `createScenes` | A stack of scenes. Only the top one updates and renders. |
| core | `createGame` | The loop, the input and a scene stack together. |
| `/dom` | `attachKeyboard`, `defaultKeymap`, `attachCross`, `attachHoldButton`, `attachStick`, `crossDirection`, `stickDirection`, `watchVisibleArea`, `start` | Keys to actions (by position, so any keyboard layout works), touch controls (`attachCross` makes an element a four-way pad a thumb can slide across, `attachStick` a floating stick that appears where the thumb lands, `attachHoldButton` a button that holds an action; their look is yours, and all three stop Safari zooming on quick taps), `watchVisibleArea` (tells you the area an on-screen keyboard leaves whenever it changes, and scrolls a pinned page back when the keyboard closes), and a `requestAnimationFrame` runner. |
| `/audio` | `createAudio`, `createMusic`, `tracks` | Synthesised sound effects from a fixed list of names, and a small step sequencer for looping music from plain-data tracks. Browser-only, with no audio files. |
| `/react` | `GameView`, `useGame` | The component and a hook. |

A few details that are easy to miss:

- **Updates are fixed.** Game logic runs at 60 steps per second whatever the display's refresh rate. `render` receives `alpha`, how far the clock is into the next step, if you want to interpolate.
- **A tab that was hidden catches up on at most a quarter of a second** (`maxFrame`), not a burst of thousands of updates.
- **A fresh press is visible to exactly one update**, even when a frame runs two (`input.wasPressed`). A tap shorter than an update is not lost: it counts as held for that update, so a quick touch still takes a step.
- **Water counts as solid.** `isWalkable` is `false` off the map, on solid terrain, on water and on the blocking cells of an object. A tree's canopy is open and its trunk blocks.
- **Doors are solid unless you ask.** A door in a wall sits on a solid tile, so `isWalkable(map, x, y, { doors: true })` lets a walker step onto it. When `walker.update` reports the arrival, check `queryCell(map, walker.tx, walker.ty)?.door` and switch scenes.
- **A mover's position is the top-left of a tile-sized cell, and its feet are the box that collides** (10 by 4 pixels at the bottom edge by default). `step(dt, direction, open, scale)` moves a pixel at a time, so it stops exactly at an edge. Sort drawing by `feet` bottom (`y + 16`), and use the sprites package's `mapDrawables` so a building is drawn over a mover standing behind it. A door is a box in `doorBoxes(map)`: warp when `feet` overlaps one.
- **Browser shortcuts keep working.** Keys pressed with Ctrl, Cmd or Alt are never taken, and everything is released when focus is lost.

## Size

Gzipped, each entry including the shared code it imports (`pnpm size` fails if one goes over its budget):

| Entry | Gzipped |
|---|---|
| core | about 3.4 KB |
| `/dom` | about 3.9 KB |
| `/react` | about 4.2 KB |
| all three | about 3.8 KB |

The `@ragtechdev/pixel-sprites` functions you import (`queryCell`, `TILE_SIZE`, `solidBoxes` and `mapTileSize` for the walker and the mover) are tree-shaken from that package and counted there.

## Licence

MIT. The art lives in `@ragtechdev/pixel-sprites` and is CC BY 4.0.
