import assert from "node:assert/strict";
import test from "node:test";
import { softenGround } from "../dist/index.js";

const W = 64;
const H = 64;
const BLOCK = 16;
/** Two kinds in blocks of 16 pixels: a path in the middle (kind 1, low) and dirt round it (kind 0, high), with one thing standing on it. */
const kindOf = (x, y) => (Math.floor(x / BLOCK) === 1 || Math.floor(x / BLOCK) === 2 ? (Math.floor(y / BLOCK) < 3 ? 1 : 0) : 0);
const ranks = [1, 0];
const palette = ["", "#554433", "#aa9977", "#ff0000"];
const ground = () => {
    const px = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = kindOf(x, y) === 1 ? 2 : 1;
    return { width: W, height: H, colors: palette, px };
};
const withThing = () => {
    const r = ground();
    for (let y = 30; y < 34; y += 1) for (let x = 14; x < 18; x += 1) r.px[y * W + x] = 3;
    return r;
};
const at = (r, x, y) => r.colors[r.px[y * r.width + x]];

test("a boundary that was a straight tile edge wanders and is rounded, with a rim on the lower ground and a light edge on the higher", () => {
    const g = ground();
    const out = softenGround(withThing(), g, kindOf, ranks, { radius: 3, wander: 0.25 });
    assert.equal(out.width, W);
    assert.equal(out.height, H);
    // The left edge of the path was at x = 16 on every row; now it is not.
    const edges = new Set();
    for (let y = 2; y < 44; y += 1) {
        let x = 4;
        while (x < 30 && at(out, x, y) !== "#aa9977" && !/^#a/i.test(at(out, x, y))) x += 1;
        edges.add(x);
    }
    assert.ok(edges.size > 1, "the edge is not a ruled line");
    const seen = new Set();
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) seen.add(at(out, x, y));
    assert.ok(seen.size > 2, "rim and edge tones were added");
    // The path's lower corner is rounded: the corner pixel of its block is no longer path.
    const round = softenGround(withThing(), g, kindOf, ranks, { radius: 3, wander: 0 });
    assert.notEqual(at(round, 16, 47), "#aa9977");
    assert.equal(at(round, 24, 20), "#aa9977", "and its middle is untouched");
});

test("things standing on the ground keep their pixels, and the picture is the same every time", () => {
    const a = softenGround(withThing(), ground(), kindOf, ranks);
    const b = softenGround(withThing(), ground(), kindOf, ranks);
    assert.deepEqual([...a.px], [...b.px]);
    for (let y = 30; y < 34; y += 1) for (let x = 14; x < 18; x += 1) assert.equal(at(a, x, y), "#ff0000");
});

test("pixels whose kind is -1 are left alone, and with one kind nothing changes", () => {
    const s = withThing();
    const sea = softenGround(s, ground(), () => -1, ranks);
    assert.deepEqual([...sea.px].map((v) => sea.colors[v]), [...s.px].map((v) => s.colors[v]));
    const one = softenGround(s, ground(), () => 0, [1]);
    assert.deepEqual([...one.px].map((v) => one.colors[v]), [...s.px].map((v) => s.colors[v]));
});
