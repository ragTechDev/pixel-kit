# Changelog

All notable changes to this package are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project follows
[Semantic Versioning](https://semver.org/). Before 1.0, a breaking change bumps the
minor version.

To draft the next entry from the commit history, run `pnpm changelog create-pixel-game`. See
"Releases" in CLAUDE.md for the full flow.

<!-- next-release -->

## [0.1.8] - 2026-12-03

### Changed
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.20.0`.** It adds child and teen growth stages for avatars (`growthStage`), softer borders between kinds of ground (`{ edges }` on `buildMap`) and `olive` and `olive_leaf` icons. A game made from the starter gets them with no other change; avatars it already draws are unchanged.

## [0.1.7] - 2026-12-02

### Changed
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.19.0`.** It adds rubble you can clear a piece at a time: `rock`, `stick`, `rock_pile` and `rock_heap`, with a `count` of the pieces they show. A new project installs, type-checks and builds with it (`pnpm verify`).

## [0.1.6] - 2026-12-02

### Changed
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.18.1`.** A tent has depth for a mover: only its front blocks, so a character can walk behind it and be covered by it, and the doorway is a shallow recess, so nothing walks through the tent either way. A kettle and a laptop are standing objects that block their front only. A new project installs, type-checks and builds with it (`pnpm verify`).

## [0.1.5] - 2026-12-02

### Changed
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.17.1`.** A mover can now walk behind a tent's peak and right up to its drawn outline, the slanting sides included, and the library has more objects and icons. A new project installs, type-checks and builds with it (`pnpm verify`).

## [0.1.4] - 2026-12-02

### Changed
- **The starter's hero walks with swinging legs.** The legs come from `legPoseOf`, so the feet match the ground, and each facing and leg frame is built the first time it is needed. Before, the hero glided on one still picture per direction.
- **The starter depends on `@ragtechdev/pixel-engine` `^0.4.0`**, which has `legPoseOf`, `createDialogue` and `createClock`.

## [0.1.3] - 2026-12-01

### Changed
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.15.0` and `@ragtechdev/pixel-engine` `^0.3.0`.** The new sprites release has ducks that swim, eat and grow, more chicken looks and growth stages, and a shore tile that blocks from its first row of water; the new engine has `createPopups` and `createCarry`. A new project installs, type-checks and builds with them (`pnpm verify`).

## [0.1.2] - 2026-11-27

### Changed
- **The starter's house is a room with thin walls.** The far wall is seen face on, the side walls from above and the near wall from above and a little in front, and there is no door in the house: the way back to the town is a gap in the near wall. The town's door is unchanged.
- **The starter depends on `@ragtechdev/pixel-sprites` `^0.12.0`**, which has the room tiles this needs.

## [0.1.1] - 2026-11-27

### Fixed
- **New games start on the current kit:** the starter now depends on `@ragtechdev/pixel-sprites` `^0.11.0` and `@ragtechdev/pixel-engine` `^0.2.0`, so it can use composable buildings, pixel-accurate collision and `createMover`.

## [0.1.0] - 2026-11-26

First release: `npm create @ragtechdev/pixel-game my-game` starts a pixel-art game on ragTech Pixel Kit. It has no dependencies and needs Node 20 or newer.

### Added
- **The command.** Give it a name (or a path, or `.` for an empty current folder) or leave it off and it asks. It writes the starter and prints what to run next. It never installs anything or runs a command for you, never overwrites a file, and refuses a folder that already has something in it.
- **The starter**, a [Vite](https://vite.dev) and TypeScript project on `@ragtechdev/pixel-sprites` (`^0.9.0`) and `@ragtechdev/pixel-engine` (`^0.1.0`): a small town and a house you can walk into, with a hero, a camera and a door between them. It type-checks and builds as it comes, to about 19 KB gzipped.
- **The kit's supply-chain settings** in the new project's `pnpm-workspace.yaml`: no install scripts, a three-day delay on brand-new versions with an exception for the `@ragtechdev` packages (so a fresh kit release installs), and a trust check. A commented-out block shows how to point at a local checkout of the kit.
- **An agent guide.** The project's `CLAUDE.md` says how it is set up, what belongs in the game and what belongs in the kit, and the rules to keep. Fill in its first section about your game.
