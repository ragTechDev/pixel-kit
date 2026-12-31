# Attach evidence

The reviewer's time is for judgment. Everything an agent can show, it shows, so the reviewer opens the PR and
sees the result instead of rebuilding it.

## Pick the format

| The reviewer judges | Attach |
|---|---|
| A state at one moment (layout, colour, a page) | A PNG. Before and after side by side in a table when the change is a difference. |
| A layout at several widths | One PNG per width that matters (1000, 720 and 360 here), named for the width. |
| Motion: a walk, a door warp, a season change | A GIF, 400 px wide, 15 fps, under 2 MB, with the clip time stamped on the frames. |
| Sound | A short mp4 clip of the real output, so the reviewer presses play instead of building anything (see "Sound" below). The agent cannot hear it, so the judgment stays a human box. |

Make a screenshot of the built studio:

```sh
pnpm build:studio
node scripts/studio-shot.mjs --route "#/sounds" --width 1000 --out evidence/sounds-1000.png
node scripts/studio-shot.mjs --route "#/play" --width 360 --height 640 --click "Sound on" --out evidence/play-360.png
```

The script prints the Chrome version and the date; put them under the picture. It takes a picture of what headless
Chrome draws. It does not emulate a touch screen, so a layout that depends on `pointer: coarse` needs a real device
or an exact-width iframe, and the human box says so.

## Sound

An agent cannot hear, but it can hand the reviewer the real output to press play on. Attach a clip, and keep the
judgment as a human box.

1. **Render it.** Run the same call the PR adds on an `OfflineAudioContext` (in headless Chrome, with the built
   `/audio` entry), and write the result to a mono 44.1 kHz WAV. 
   `createAudio()` makes its own context, so it needs a stub to render offline: follow step 5 of
   `.agents/skills/make-sound-effect/SKILL.md`. Put several sounds in one clip, in a fixed order with
   about half a second of silence between them, and list that order under the clip ("0.0 s whoosh, 0.9 s pop ...") so
   a box can cite a time. Keep a clip under 10 s.
2. **Wrap it as mp4.** Use mp4 (AAC audio plus a tiny still video track). Measured on a 0.5 s tone: mp4 6,565 B, mov
   6,616 B, so mp4 is the lighter, and GitHub accepts both. A 5 fps video track of 320x80 pixels costs
   about 1.4 KB over audio alone; without the video track, ffmpeg writes audio only and the clip may not show a player.

   ```sh
   ffmpeg -y -i sounds.wav -f lavfi -i "color=c=0x222222:s=320x80:r=5" -shortest \
     -c:v libx264 -tune stillimage -pix_fmt yuv420p -crf 51 -c:a aac -b:a 64k -movflags +faststart evidence/sounds.mp4
   ```

   Check it has both streams: `ffprobe -v error -show_entries stream=codec_type -of csv=p=0 evidence/sounds.mp4`
   prints `video` and `audio`.
3. **Attach it.** `gh` cannot upload a video. Host it on the evidence branch (below) and link it, saying the file is for
   download or for the browser's player; an mp4 linked from a branch does not play inline. To make it play inline, a
   human drags the file into a PR comment in the browser.
4. **State what the code did**, with real output, in "Already verified by the agent": for a mocked `AudioContext`, the
   oscillator types, frequencies, gain values and stop times a sound created. This proves the clip came from the code.
5. **Write the human box as a judgment**, citing the clip time and the failure:

   ```
   - [ ] Listen to the clip at 1.8 s (the coin): two short rising notes, bright, finished within half a second. A
         failure is a buzz, a click at the end, or a note that does not stop.
   ```

An agent that did not hear the clip does not say the sound is good. Never write "check that the sound works": it names
no sound and no failure.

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
