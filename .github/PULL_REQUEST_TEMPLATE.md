## What and why

<!-- 1-3 sentences: the effect for someone using the kit, not the diff. Link the issue with a keyword:
     "Closes #N". For one slice of a bigger change, "Part of #N". For a stacked PR, "Stacked on #N" and
     open it against that PR's branch. -->

## Kind of change

- [ ] Code (a package or the studio)
- [ ] Art (masks, palettes, tiles, icons, objects)
- [ ] Sound (effect presets, tracks; needs a listening check from a human)
- [ ] Docs or tooling only
- [ ] Draft or prototype (not for merging yet)

## Changes

<!-- One bullet per file or area, with the name of the new or changed export. Say what a reader cannot see
     from the file list: a new entry point, a changed default, a budget raised on purpose. -->

-

## Public API and size

<!-- Delete the block that does not apply, and say "No change." if nothing public moved.
     - Exports added, changed or removed, per package and entry. A breaking change is called out here, in the
       package's README and CHANGELOG, and (engine) in test/api.test.mjs.
     - Gzipped size, before and after, from `pnpm size`. State the baseline: the README table (pixel-sprites) or
       the budgets in scripts/size.mjs (pixel-engine). A raised budget says why. -->

## Evidence

<!-- What the reviewer can look at without building anything. The rule: if the change alters what is drawn,
     shown or heard, attach the real artifact. See .agents/skills/create-pr/reference/attach-evidence.md.
       - Screen change: before and after PNGs at the widths that matter (`node scripts/studio-shot.mjs`).
       - Motion: a GIF with the clip time stamped on it.
       - Sound: an mp4 clip of the real output (rendered offline, with the order and times listed beside it), so
         the reviewer presses play instead of building. The agent cannot hear it: say what was checked in code (the
         nodes created, the gains, the frequencies) and leave the listening to the human section below.
     "Nothing should look different" is a valid line for a refactor; show the same screen before and after. -->

## Test plan

### Already verified by the agent

<!-- Only what was run in the session that wrote this PR, each with the command and the real result. Checked.
     Never leave a check here for the reviewer to repeat. If something was not run, leave it unchecked and say
     what stopped it. -->

- [ ] `pnpm typecheck`:
- [ ] `pnpm test`:
- [ ] `pnpm build:studio`:
- [ ] `pnpm size`:

### Still needs a human reviewer

<!-- Only what blocks merge and that an agent cannot do: a judgment by eye or ear, or a device, OS or account the
     agent lacks. Every box starts unchecked, opens with a judgment verb (Listen, Watch, Look), names what to
     see or hear and where, and says what a failure is. A device or account step also carries "Blocked by:" (the
     command tried, what stopped it). Anything that can wait until after merge is not a box.
     If every claim was verified above and nothing perceptible changed, write one sentence saying so.
     `pnpm check:pr-body <file>` fails a body that hands a human a step a script can run. -->

- [ ] <!-- Listen to <where>: <what you should hear>. A failure is <what it sounds like>. -->
- [ ] <!-- Look at <screenshot or page>: <what you should see>. A failure is <what it looks like>. -->

## Checklist

- [ ] Reusable, not game-specific: a different game would want it (otherwise it belongs in that game's repo)
- [ ] Constrained customisation: no API takes user art, audio data or code; colours go through `parseHex`
- [ ] No new dependency, or its gzipped size and licence are reported above
- [ ] A changed export is in the README, the CHANGELOG, the studio Docs and (engine) `test/api.test.mjs`
- [ ] New art files are listed in `packages/pixel-sprites/LICENSE-ART.md`
- [ ] No secrets, `.env` files or personal data
