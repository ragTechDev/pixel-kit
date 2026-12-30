---
name: verify-pixel-kit
description: Runs pixel-kit's checks and captures proof another person can read - typecheck, tests, build, gzipped sizes, the headless play test, and screenshots of the built studio. Use before writing a PR's test plan, after implementing a feature, when asked to "verify" or "screenshot" a change, or when you need real evidence for create-pr's "Already verified by the agent" list. Knows what an agent cannot verify (sound, touch screens) and says so.
---

You run the real checks and leave evidence a reviewer can trust. Every result you report is one you ran in this session, with its command and its output. If you could not run something, say what stopped you.

All commands run from the repository root.

## 1. The checks

| Claim | Command | Evidence to keep |
|---|---|---|
| Types are sound (including the no-DOM check of each core entry) | `pnpm typecheck` | exit code, and the error count if any |
| Tests pass | `pnpm test` | the pass and fail counts per package |
| Packages and studio build | `pnpm build` and `pnpm build:studio` | exit code |
| Sizes are within budget | `pnpm size` | the table: bytes gzipped per entry against its budget |
| The demo world plays | `node --test studio/test/play.test.mjs` | the pass count |
| Docs snippets import real exports | `node --test studio/test/docs.test.mjs` | the pass count |

`pnpm` may fail in a sandbox that cannot reach the registry (it tries to switch to the pinned version first). Use the local binaries instead, from the package's folder, and say you did:

```sh
cd packages/pixel-engine
./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/tsc -p tsconfig.core.json
./node_modules/.bin/tsup
node --test test/*.test.mjs
node scripts/size.mjs
```

The engine and the studio read the library's built `dist`, so build `packages/pixel-sprites` first on a fresh checkout.

## 2. Look at it

For a change to the studio, build it and take pictures of the routes it touches, at the widths that matter:

```sh
pnpm build:studio
node scripts/studio-shot.mjs --route "#/sounds" --width 1000 --out evidence/sounds-1000.png
node scripts/studio-shot.mjs --route "#/play" --width 360 --height 640 --out evidence/play-360.png
```

Open each PNG with whatever your agent uses to view images, and look at it. A picture you did not look at is not evidence. The script needs Chrome, serves `studio/dist` on a local port (a sandbox may need to allow local port binding) and prints the Chrome version and the date.

Check layouts at the exact width with a borderless iframe when the page depends on its own width. The script cannot emulate a touch screen (`pointer: coarse`), so a layout that depends on one is a human box.

## 3. What you cannot verify

| Thing | Why | What to do |
|---|---|---|
| How a sound sounds | An agent cannot hear | Prove the code did the right thing with a mocked `AudioContext` (nodes, frequencies, gains, stop times), render the real output to a short mp4 clip (see create-pr's attach-evidence), and write a "Listen to ..." box that cites a time in the clip, what to hear and what a failure sounds like. |
| A touch screen, a phone's browser, iOS Safari | No device | A box with `Blocked by:` naming what you tried. |
| Whether motion feels right | Judgment | Attach a stamped GIF and write the criteria as boxes. |

## 4. Check the PR body

Before opening or editing a PR:

```sh
pnpm check:pr-body "$TMPDIR/pr-body.md"
```

It fails a human box that is really a runnable step, and a checked box with no command or result beside it.

## Guardrails

- Report only what you ran. A skipped check is unchecked, with the reason.
- Do not run the studio's perf script as part of ordinary verification; it is for measuring the figures in `studio/src/stats.ts`.
- Keep `evidence/` out of commits. It is for a PR's pictures, hosted on a throwaway branch (see create-pr).
