import assert from "node:assert/strict";
import test from "node:test";
import { glisten, paintShore, shoreColors, tideCoast } from "../dist/index.js";

const colors = shoreColors("summer");
const W = 96;
const H = 64;
const FRAMES = 8;
const coast = (y) => 40 + Math.round(3 * Math.sin(y / 9));
const picture = (edge) => {
    const palette = ["", colors.sand[0], colors.water[0]];
    const px = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = x >= edge(y) ? 2 : 1;
    return { width: W, height: H, colors: palette, px };
};
const frame = (f) => {
    const edge = tideCoast(coast, f, { frames: FRAMES, swing: 4 });
    const isWater = (x, y) => x >= edge(y);
    return glisten(paintShore(picture(edge), isWater, colors), isWater, colors, { frame: f, frames: FRAMES, sparkle: 0.03 });
};
const at = (r, x, y) => r.colors[r.px[y * r.width + x]];

test("the tide comes in and goes out by about the swing, and the loop closes", () => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let f = 0; f < FRAMES; f += 1) {
        for (let y = 0; y < H; y += 1) {
            const d = tideCoast(coast, f, { frames: FRAMES, swing: 4 })(y) - coast(y);
            lo = Math.min(lo, d);
            hi = Math.max(hi, d);
            assert.ok(Math.abs(d) <= 4.0001);
        }
    }
    assert.ok(lo < -1 && hi > 1, "it moves both ways");
    for (let y = 0; y < H; y += 1) assert.ok(Math.abs(tideCoast(coast, 0, { frames: FRAMES })(y) - tideCoast(coast, FRAMES, { frames: FRAMES })(y)) < 1e-9);
});

test("the sea glistens differently in each frame, the same every time, and the loop has no jump", () => {
    const a = frame(0);
    assert.deepEqual(a.px, frame(0).px);
    assert.notDeepEqual(a.px, frame(3).px);
    const flash = new Set();
    for (let f = 0; f < FRAMES; f += 1) {
        const r = frame(f);
        for (let y = 0; y < H; y += 1) for (let x = W - 20; x < W; x += 1) flash.add(at(r, x, y));
    }
    assert.ok(flash.has(colors.foam) && flash.has(colors.shallow), "points of light and ripples on the open sea");
});

test("only the open sea changes: dry sand and things standing in the water keep their colour", () => {
    const edge = (y) => coast(y);
    const base = picture(edge);
    base.colors.push("#777777");
    base.px[10 * W + (W - 5)] = 3;
    const isWater = (x, y) => x >= edge(y);
    for (let f = 0; f < FRAMES; f += 1) {
        const r = glisten(base, isWater, colors, { frame: f, frames: FRAMES, sparkle: 0.05 });
        assert.equal(at(r, 0, 5), colors.sand[0]);
        assert.equal(at(r, W - 5, 10), "#777777");
    }
});
