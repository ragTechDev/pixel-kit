import { test } from "node:test";
import assert from "node:assert/strict";
import { tracks } from "../dist/audio.js";

const INSTRUMENTS = ["square", "triangle", "noise"];

test("the built-in tracks are town, house and jingle", () => {
  assert.deepEqual(Object.keys(tracks).sort(), ["house", "jingle", "town"]);
});

test("tracks are plain, JSON-serialisable data", () => {
  for (const [name, t] of Object.entries(tracks)) {
    assert.deepEqual(JSON.parse(JSON.stringify(t)), t, name);
  }
});

for (const [name, t] of Object.entries(tracks)) {
  test(`${name}: fields are valid`, () => {
    assert.ok(t.tempo >= 40 && t.tempo <= 240);
    assert.ok(Number.isInteger(t.root) && t.root >= 0 && t.root <= 127);
    assert.ok(t.scale.length > 0 && t.scale.every((s) => Number.isInteger(s) && s >= 0 && s < 12));
    assert.ok(t.patterns.length > 0);
    for (const p of t.patterns) {
      assert.ok(INSTRUMENTS.includes(p.instrument), p.instrument);
      assert.ok(p.volume === undefined || (p.volume > 0 && p.volume <= 1));
      assert.ok(p.steps.some((s) => s !== null), "pattern is not silent");
      for (const s of p.steps) {
        assert.ok(s === null || (Number.isInteger(s) && s >= 0 && s < t.scale.length), `degree ${s}`);
        if (s !== null) {
          const midi = t.root + t.scale[s];
          assert.ok(midi >= 24 && midi <= 108, `note ${midi}`);
        }
      }
    }
  });

  test(`${name}: every pattern ends on the same boundary`, () => {
    const longest = Math.max(...t.patterns.map((p) => p.steps.length));
    for (const p of t.patterns) {
      assert.ok(p.steps.length > 0);
      assert.equal(longest % p.steps.length, 0, `${p.instrument} length ${p.steps.length} vs ${longest}`);
    }
  });
}

test("town and house loop, the jingle plays once", () => {
  assert.notEqual(tracks.town.loop, false);
  assert.notEqual(tracks.house.loop, false);
  assert.equal(tracks.jingle.loop, false);
});

test("the jingle is short", () => {
  const steps = Math.max(...tracks.jingle.patterns.map((p) => p.steps.length));
  const seconds = (steps * 60) / tracks.jingle.tempo / 4;
  assert.ok(seconds < 5, `${seconds}s`);
});
