import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { stripTypeScriptTypes } from "node:module";
import { addTrack, SOUNDS, TRACKS } from "../scripts/new-track.mjs";

const read = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), "utf8");
const files = () => ({ [TRACKS]: read(TRACKS), [SOUNDS]: read(SOUNDS) });
const entry = `  forest: {
    tempo: 100,
    scale: [0, 2, 4, 7, 9],
    root: 69,
    patterns: [
      {
        instrument: "square",
        volume: 0.5,
        steps: [0, _, 2, _, 4, _, 2, _, 3, _, 4, _, 2, _, _, _],
      },
    ],
  },`;

// tracks.ts has only type syntax to remove (the engine's tests cover the built result), so Node can strip it and import the data.
const load = async (text) => {
    const js = stripTypeScriptTypes(text);
    return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
};

test("a track entry is added to tracks.ts and the result still parses and holds the new track", { skip: typeof stripTypeScriptTypes !== "function" && "needs Node 22.13 or newer" }, async () => {
    const next = addTrack(files(), "forest", entry, "Under the trees.");
    assert.match(next[TRACKS], /Record<"town" \| "house" \| "jingle" \| "forest", Track>/);
    const { tracks } = await load(next[TRACKS]);
    assert.deepEqual(Object.keys(tracks).sort(), ["forest", "house", "jingle", "town"]);
    assert.equal(tracks.forest.tempo, 100);
    assert.equal(tracks.forest.patterns[0].steps[1], null);
    assert.deepEqual(tracks.town, (await load(files()[TRACKS])).tracks.town, "the others are untouched");
});

test("the card text is added to the Sounds page without breaking its list", () => {
    const next = addTrack(files(), "forest", entry, 'Under "the" trees.');
    assert.match(next[SOUNDS], /jingle: "[^"]*",\n {4}forest: "Under \\"the\\" trees\."\n\};/);
});

test("it refuses a bad name, a taken name, a missing use, a mismatched or unsafe entry", () => {
    const fail = (name, text, use = "x") => assert.throws(() => addTrack(files(), name, text, use));
    fail("Bad Name", entry);
    fail("town", entry.replace("forest", "town"));
    fail("forest", entry, "");
    fail("forest", entry, "two\nlines");
    fail("other", entry);
    fail("forest", entry.replace("tempo: 100,", ""));
    fail("forest", entry.replace("root: 69", "root: process.exit(1)"));
    fail("forest", entry.replace("tempo: 100,", "tempo: 100, // note"));
    fail("forest", entry.replace('"square"', "`square`"));
});
