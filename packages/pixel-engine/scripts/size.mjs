// Reports the gzipped size of each entry including the shared chunks it imports, and
// fails when an entry goes over its budget. The peer dependencies (@ragtechdev/pixel-sprites
// and react) are not counted: they are external to this package.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

// Gzipped bytes. Raise a budget on purpose, in the same commit that explains why.
// Raised by about 600 B each for `createMover` (free pixel movement), which is 1562 -> 2159 B for the core entry.
// Raised by about 450 B each for `createCarry` (an avatar picking an object up and holding it): the core entry is 2159 -> 2600 B.
// Raised by about 200 B each for `createPopups` (a picture that appears over something else for a moment): the core entry is 2600 -> 2813 B.
// Raised by about 600 B each for `createDialogue` (lines typed out, with choices) and `createClock` (a day number and an hour): the core entry is 2813 -> 3421 B.
// Raised by 100 B each for `legPoseOf` (the leg frame of a walk, from the distance travelled): the core entry is 3421 -> 3512 B.
// Raised by about 700 B each for `stepToward`, `createWanderer`, `createTransition`, `createToss` and `fitWindow` (movement between points, a soft cut between places, an item handed over, and filling a window): the core entry is 3512 -> 4293 B.
// Raised by about 450 B for `attachCross` and `attachHoldButton` (touch pads): the dom entry is 4740 -> 5143 B, and react imports it.
// Raised by about 700 B for `attachStick` and `stickDirection` (a floating touch stick) and for cancelling the browser's touch handling on pads: the dom entry is 5143 -> 5592 B, and react imports it.
// Raised by 50 B for `audio.stop()` and `audio.playing` (cut one sound off before the next): the audio entry is 2976 -> 3020 B.
// Raised by about 200 B for `visibleArea` and `scrollToShow` (the part of the window an on-screen keyboard leaves): the core entry is 4293 -> 4458 B; and by about 250 B more for `watchVisibleArea`: the dom entry is 5592 -> 5947 B, and react imports it (5821 -> 6161 B).
// Raised by about 850 B for seven more track instruments (pulse, hat, flute, strings, piano, bell, pluck): the audio entry is 3022 -> 3847 B.
// Raised by about 330 B for `fitTouchScreen` (a touch screen's zoom, read from the screen): the core entry is 4458 -> 4784 B, and dom and react import it (5947 -> 6257 B, 6161 -> 6470 B).
const BUDGETS = { "index.js": 4850, "dom.js": 6300, "react.js": 6550, "audio.js": 3900 };

function collect(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const src = readFileSync(`dist/${file}`, "utf8");
  for (const m of src.matchAll(/(?:from|import)\s*["']\.\/([^"']+)["']/g)) collect(m[1], seen);
  return seen;
}
const measure = (files) => {
  const code = [...files].map((f) => readFileSync(`dist/${f}`, "utf8")).join("\n");
  return { min: Buffer.byteLength(code), gzip: gzipSync(code, { level: 9 }).length };
};

let over = false;
const all = new Set();
for (const [entry, budget] of Object.entries(BUDGETS)) {
  const files = collect(entry);
  files.forEach((f) => all.add(f));
  const { min, gzip } = measure(files);
  const flag = gzip > budget ? "  OVER BUDGET" : "";
  if (gzip > budget) over = true;
  console.log(`${entry.padEnd(10)} ${min} B min, ${gzip} B gzip (budget ${budget} B)${flag}`);
}
const total = measure(all);
console.log(`${"total".padEnd(10)} ${total.min} B min, ${total.gzip} B gzip`);
if (over) {
  console.error("An entry is over its size budget.");
  process.exit(1);
}
