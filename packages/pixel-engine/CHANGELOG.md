# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/). Before 1.0, a breaking change bumps the
minor version.

To draft the next entry from the commit history, run `pnpm changelog pixel-engine`. See
"Releases" in AGENTS.md for the full flow.

<!-- next-release -->

## [Unreleased]

### Added

- **`fitTouchScreen`** (core), next to `fitWindow`: a whole-number zoom for a touch screen, read from the screen's size and which way it is held (`TouchScreen`), not from the window, so a browser's toolbars showing and hiding never change it and turning a near-square screen or a tablet keeps about the same area of the world. A short screen held sideways (a phone) zooms up to twice its short side's zoom, never less than upright, and `short` says so for a layout to follow; a window that is only part of its screen (split screen, Stage Manager, a window on a touch laptop) is fitted to itself and shows at least a least number of tiles. Every number is an option (`TouchFitOptions`). From Olive Sunrise, for the iPhone Duo's screens.

- **Seven more track instruments** (`/audio`). `Instrument` now also has `pulse` (a thin 25% pulse), `hat` (a short hi-hat tick), and `flute`, `strings`, `piano`, `bell` and `pluck`, which are synthesised stand-ins in the spirit of an SNES or Genesis soundtrack, built from oscillators and filters with no samples. Existing tracks play exactly as before; `validateTrack` accepts the new names.

## [0.7.0] - 2026-12-30

### Added
- **A new `/audio` entry** (`@ragtechdev/pixel-engine/audio`) with synthesised sound and music, and no audio files. `createAudio` gives `play` for a fixed set of twelve sounds (`whoosh`, `thud`, `pop`, `coin`, `jump`, `hit`, `footstep`, `clink`, `click`, `success`, `fail`, `explosion`) with optional `pitch` and `volume`, plus `unlock`, `volume` and `muted`; where there is no `AudioContext` it reports `supported: false` and does nothing. `createMusic` plays a plain-data `Track` (a tempo, a scale and patterns of `square`, `triangle` and `noise` steps), and `tracks` has `town`, `house` and `jingle`. No API accepts audio data.
- **`visibleArea` and `scrollToShow`** (core) and **`watchVisibleArea`** (in `/dom`) keep a sheet with text fields above a phone's on-screen keyboard on a page pinned in place, where the browser cannot scroll a field into view. `visibleArea` reads the visual viewport into where the visible part starts, how tall it is and whether a keyboard is open (not a toolbar, not a pinch zoom); `scrollToShow` says how far a scroll container must scroll to show a target, and does not move when it is already in view; `watchVisibleArea` calls back whenever the area changes, and scrolls the window back to its top when the keyboard closes, as iOS Safari can leave a pinned page panned.
- **`audio.stop()` and `audio.playing`** (in `/audio`). `stop()` silences every sound effect still sounding, so a page that plays one sound at a time can cut the last one off, and `playing` says whether one is. Music is not touched; use `music.stop()`.

### Changed
- **`footstep`, `thud` and `whoosh` are louder** (their peak at the output was about -20 dB, which a laptop speaker reproduces poorly). `footstep` also sits higher in pitch, so a small speaker can play it.

## [0.6.0] - 2026-12-07

### Added
- **`attachStick` and `stickDirection`** (in `/dom`) make an element a floating touch stick, as in most phone games: a thumb that lands anywhere on it puts the stick there, and dragging holds up, down, left or right until it lifts. It follows a thumb that drags past its radius, ignores a second finger, has a dead zone, and keeps a direction near the diagonal so it does not flicker. It tells the page where the base and the thumb are (`onChange`), so the look is yours.

### Fixed
- **`attachCross`, `attachHoldButton` and `attachStick` now cancel the browser's own touch handling** on their element (`touchstart`, `touchmove` and `touchend`, non-passive). On an iPhone, quick taps on a pad were read as a double tap and zoomed the page, and cancelling the pointer events did not stop it. Pointer events still arrive.

## [0.5.0] - 2026-12-03

### Added
- **`stepToward`** takes one step toward a point, across first and then up or down, and says whether it has arrived. It checks nothing in the world.
- **`createWanderer`** is someone who strolls or runs between cells of an area and rests between walks. It takes a random function and a test for where they can stand, and says where they are, whether they move and which way they face.
- **`createTransition`** is a soft cut between two places: it fades out, runs the move while the screen is covered, then fades in, and says how covered the screen is.
- **`createToss`** hands an item from one point to another in a small arc, landing on someone who moves if the target is a function.
- **`attachCross`, `attachHoldButton` and `crossDirection`** (in `/dom`) turn any element into a four-way touch pad or a hold button that drive an input, for phones with no keyboard. The look is the game's.
- **`fitWindow`** and `TARGET_HEIGHT` give a whole-number zoom and the view that fills a window at it.

## [0.4.0] - 2026-12-02

### Added
- **`legPoseOf`: the legs of a walking character for each frame.** `legPoseOf(body, stride?)` takes anything with `x`, `y`, `facing` and `moving` (a walker or a mover) and returns the `legPose` to build the avatar with: `"neutral"` when standing still, otherwise a frame of the sprites library's `walkCycle`. The frame comes from how far the character has travelled, not from the clock, so the feet match the ground: a frame every 8 px by default (`stride` is the length of a full step with each foot, two tiles by default), and the cycle runs backwards walking left or up. Also exports the types `LegPoseName` and `Strider`.
- **`createDialogue`: a conversation of lines typed out letter by letter, with choices.** `start(lines)` opens it, `update(dt)` types the text, `move(delta)` moves the highlight between choices (wrapping), and `advance()` completes a line being typed, picks the highlighted choice, or goes to the next line, and says which it did (`typed`, `next`, `picked`, `done` or `idle`). `line`, `shown`, `complete`, `choice` and `picks` hold what to draw and what was chosen. The value of a choice is whatever the game wants back. It holds state only and draws nothing. Also exports the types `Line`, `Choice`, `Dialogue`, `DialogueOptions` and `AdvanceResult`.
- **`createClock`: a day number and an hour that advance with the game's time.** `update(dt)` returns how many days ended (0 on most frames), so daily work happens when it is not 0. `between(from, to)` is true in an hour range, including one that crosses midnight, `nextDay(hour?)` ends the day now (for sleeping) and `set(day, hour)` restores a saved game. Also exports `Clock` and `ClockOptions`.

### Changed
- Core grows from about 2.8 KB to 3.5 KB gzipped (`/dom` and `/react` by the same amount), and the budgets are raised to match.


## [0.3.0] - 2026-12-01

### Added
- **`createPopups`: a picture that appears on top of another for a moment.** `show(item, anchor, size, key)` puts an item, `size` pixels big, centred above a rectangle (or above a function, so it follows something that moves), and `active` gives where to draw each one now: it floats up a few pixels and fades out (`alpha`). `update(dt)` removes the ones that are done, and showing again with the same `key` restarts a popup instead of stacking another. It draws nothing and takes any item, so an icon, an object or an avatar can appear over another. Core grows from about 2.6 KB to 2.8 KB gzipped, and the budgets are raised to match.
- **`createCarry`: an avatar picking an object up and holding on to it.** `pickUp(item, from)` starts it, `update(dt)` moves it on, and `pose(avatar, thing, facing)` says where the object goes and how far the avatar crouches on each frame, through four phases: `reach` (bend down), `lift` (the object rises from where it lay to above the head), `show` (held up for a moment) and `hold` (carried low in front, out toward where it faces, and behind the avatar when its back is turned). `busy` is true until the object is held, so a game can keep the avatar still, and `drop()` puts it down. It draws nothing and holds whatever the game hands it, so any picture can be carried. Core grows from about 2.1 KB to 2.6 KB gzipped, and the budgets are raised to match.

## [0.2.0] - 2026-11-27

### Changed
- **The `pixel-sprites` peer range is now `>=0.11.0 <1.0.0`.** `createMover` reads the pixel-accurate collision (`solidBoxes`) that arrived in `pixel-sprites` 0.11.0. Upgrade the sprites package before the engine.

### Added
- **`createMover`, `isOpen` and `overlaps`: movement that is not tied to tiles.** A mover stands at any pixel and moves a pixel at a time, with a small box at its feet that collides, so it stops flush against the drawn outline of a building instead of a tile away. The roof rows of a building are open, so it can walk up behind one (draw with the sprites package's `mapDrawables` and it is covered). `assist` optionally nudges it round a corner or into a doorway. `createWalker` is unchanged. Core grows from about 1.5 KB to 2.1 KB gzipped, and the budgets are raised to match.

## [0.1.0] - 2026-11-26

First release: a small game runtime for tile-based pixel-art worlds built with `@ragtechdev/pixel-sprites`, which is a peer dependency (`>=0.9.0 <1.0.0`). About 2.5 KB gzipped for all three entries. Guides are at <https://ragtechdev.github.io/pixel-kit/#/docs/engine>, and a playable world built with it is at <https://ragtechdev.github.io/pixel-kit/#/play>.

### Added
- **Core entry** (no DOM, no framework, so it runs in a browser, a test or on a server):
  - `createLoop`, a fixed-step loop that owns no timer. It runs whole steps from the time you feed it, and a hidden tab catches up on at most a quarter of a second.
  - `createInput` over a fixed set of actions (`up`, `down`, `left`, `right`, `a`, `b`, `start`). A press is seen for one update, a tap shorter than an update still counts, and the direction pressed last wins.
  - `createCamera` and `cameraOrigin`, a camera that follows a point on whole pixels, stays inside the world and centres a small one.
  - `createWalker`, `isWalkable` and `neighbor`, for movement a tile at a time with collision read from the sprites package's map data: solid terrain, water and blocking objects stop you, a tree's canopy does not, and `isWalkable(map, x, y, { doors: true })` lets a walker step onto a door so the game can warp.
  - `createScenes` and `createGame`, a scene stack and the loop, input and scenes tied together.
- **`/dom` entry:** `attachKeyboard` (keys matched by position, so any layout works; Ctrl, Cmd and Alt are left to the browser), `defaultKeymap`, and `start`, which runs a game on a canvas with one pixel per game pixel and a whole-number zoom.
- **`/react` entry:** `GameView` and `useGame`. React is an optional peer, needed only here.
