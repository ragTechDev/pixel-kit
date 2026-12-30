# Attach evidence

The reviewer's time is for judgment. Everything an agent can show, it shows, so the reviewer opens the PR and
sees the result instead of rebuilding it.

## Pick the format

| The reviewer judges | Attach |
|---|---|
| A state at one moment (layout, colour, a page) | A PNG. Before and after side by side in a table when the change is a difference. |
| A layout at several widths | One PNG per width that matters (1000, 720 and 360 here), named for the width. |
| Motion: a walk, a door warp, a season change | A GIF, 400 px wide, 15 fps, under 2 MB, with the clip time stamped on the frames. |
| Sound | Nothing to attach: an agent cannot hear. State what the code did (see below) and write the human box. |

Make a screenshot of the built studio:

```sh
pnpm build:studio
node scripts/studio-shot.mjs --route "#/library/sounds" --width 1000 --out evidence/sounds-1000.png
node scripts/studio-shot.mjs --route "#/play" --width 360 --height 640 --click "Sound on" --out evidence/play-360.png
```

The script prints the Chrome version and the date; put them under the picture. It takes a picture of what headless
Chrome draws. It does not emulate a touch screen, so a layout that depends on `pointer: coarse` needs a real device
or an exact-width iframe, and the human box says so.

## Sound the agent cannot hear

State what the code did, with real output, in "Already verified by the agent": for a mocked `AudioContext`, the
oscillator types, frequencies, gain values and stop times a sound created. Then write the human box as a judgment:

```
- [ ] Listen to the coin in the Sounds page at the default pitch: two short rising notes, bright, finished within
      half a second. A failure is a buzz, a click at the end, or a note that does not stop.
```

Never write "check that the sound works": it names no sound and no failure.

## Host the files

`gh` cannot upload images. Commit them to a throwaway evidence branch with git plumbing, so the working tree and the
PR branch stay untouched, then embed them pinned to the commit:

```sh
H=$(git hash-object -w evidence/sounds-1000.png)
GIT_INDEX_FILE=$TMPDIR/idx git update-index --add --cacheinfo 100644,$H,pr-<N>/sounds-1000.png
T=$(GIT_INDEX_FILE=$TMPDIR/idx git write-tree)
C=$(git commit-tree $T -m "chore: evidence for PR <N> (not for merge)")
git push origin ${C}:refs/heads/evidence/pr-<N>
```

Embed with `![caption](https://github.com/ragTechDev/pixel-kit/blob/$C/pr-<N>/sounds-1000.png?raw=true)`. Say in the
PR that the `evidence/pr-<N>` branch is not for merge and can be deleted after review. Do not commit `evidence/` to
the PR branch.

## Write the criteria as boxes

Under the artifact, one unchecked box per thing the reviewer judges. Each box is one observable fact with a place or
a time ("at 0:03 the door closes behind the hero and the map changes in one frame"), answerable yes or no, and says
what a no looks like. Always include a box for what must stay the same ("the front page demo is still silent").
