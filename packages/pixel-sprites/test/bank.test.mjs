import assert from "node:assert/strict";
import test from "node:test";
import { paintBank } from "../dist/index.js";

const W = 40;
const H = 20;
const isWater = (x) => x >= 20;
const ground = () => ({ width: W, height: H, colors: ["", "#aa9977", "#3366aa"], px: Uint8Array.from({ length: W * H }, (_, i) => (isWater(i % W) ? 2 : 1)) });
const at = (r, x, y) => r.colors[r.px[y * r.width + x]];

test("a bank darkens the ground beside the water and lightens the line above it, and leaves the water and the far ground alone", () => {
    const g = ground();
    const out = paintBank(g, g, isWater, { depth: 2 });
    const seen = new Set();
    for (let y = 0; y < H; y += 1) {
        assert.equal(at(out, 39, y), "#3366aa", "water");
        assert.equal(at(out, 2, y), "#aa9977", "far ground");
        seen.add(at(out, 19, y));
        seen.add(at(out, 17, y));
    }
    assert.ok([...seen].some((c) => c !== "#aa9977"), "the wall and its top line are painted");
});

test("things standing on the bank keep their pixels, and the result is the same every time", () => {
    const g = ground();
    const withRock = { ...g, colors: [...g.colors, "#ff0000"], px: new Uint8Array(g.px) };
    withRock.px[10 * W + 19] = 3;
    const a = paintBank(withRock, g, isWater);
    const b = paintBank(withRock, g, isWater);
    assert.deepEqual([...a.px], [...b.px]);
    assert.equal(at(a, 19, 10), "#ff0000");
});
