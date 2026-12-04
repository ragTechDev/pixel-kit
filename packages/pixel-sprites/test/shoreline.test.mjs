import assert from "node:assert/strict";
import test from "node:test";
import { buildMap, defineMap, paintShore, shoreColors, townTileset } from "../dist/index.js";

const colors = shoreColors("summer");
const W = 40;
const H = 24;
/** Sand on the left, sea on the right, split by a curve; one rock (a colour of its own) on the beach and one in the water. */
const coast = (y) => 20 + Math.round(4 * Math.sin(y / 3));
const isWater = (x, y) => x >= coast(y);
const picture = () => {
    const palette = ["", colors.sand[0], colors.water[0], "#777777"];
    const px = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = isWater(x, y) ? 2 : 1;
    px[10 * W + (coast(10) - 2)] = 3;
    px[10 * W + (coast(10) + 2)] = 3;
    return { width: W, height: H, colors: palette, px };
};
const at = (r, x, y) => r.colors[r.px[y * r.width + x]];

test("the shore has wet sand, foam and shallows, and the open sea and the dry beach are left alone", () => {
    const r = paintShore(picture(), isWater, colors, { reach: 8, wet: 3 });
    const seen = new Set();
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) seen.add(at(r, x, y));
    for (const c of [colors.wet, colors.foam, colors.shallow, colors.mid]) assert.ok(seen.has(c), c);
    for (let y = 0; y < H; y += 1) {
        assert.equal(at(r, 0, y), colors.sand[0], "dry sand");
        assert.equal(at(r, W - 1, y), colors.water[0], "deep water");
    }
});

test("it follows the coast wherever it goes, not a straight edge", () => {
    const r = paintShore(picture(), isWater, colors);
    for (let y = 1; y < H - 1; y += 1) {
        const edge = coast(y);
        assert.equal(at(r, edge - 1, y) === colors.wet || at(r, edge - 1, y) === colors.sand[0], true, `row ${y} land side`);
        assert.notEqual(at(r, edge, y), colors.water[0], `row ${y} water side is repainted at the shore`);
    }
});

test("things on the beach and in the shallows keep their own colour, and the picture is the same size and the same every time", () => {
    const a = paintShore(picture(), isWater, colors);
    const b = paintShore(picture(), isWater, colors);
    assert.equal(a.width, W);
    assert.equal(a.height, H);
    assert.deepEqual(a.px, b.px);
    assert.equal(at(a, coast(10) - 2, 10), "#777777");
    assert.equal(at(a, coast(10) + 2, 10), "#777777");
});

test("buildMap draws a shoreline only when asked", () => {
    const map = defineMap(townTileset, ["pppwww", "pppwww", "pppwww"]);
    const plain = buildMap(map, "summer");
    assert.deepEqual(buildMap(map, "summer", undefined, { shore: "off" }).px, plain.px);
    const shore = buildMap(map, "summer", undefined, { shore: "auto" });
    assert.equal(shore.width, plain.width);
    assert.ok([...shore.px].some((v, i) => v !== plain.px[i]) || shore.colors.length !== plain.colors.length);
    assert.deepEqual(buildMap(map, "summer", undefined, { shore: "auto" }).px, shore.px);
});

test("a picture that lists more colours than it uses still gets its shore", () => {
    const base = picture();
    const colorsList = [...base.colors, ...Array.from({ length: 252 }, (_, i) => `#${(i + 4).toString(16).padStart(2, "0")}0000`)];
    const r = paintShore({ ...base, colors: colorsList }, isWater, colors);
    assert.ok(r.colors.length <= 256);
    assert.ok(r.colors.includes(colors.foam));
    assert.equal(at(r, 0, 0), colors.sand[0]);
});
