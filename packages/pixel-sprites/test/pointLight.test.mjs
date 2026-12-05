import assert from "node:assert/strict";
import test from "node:test";
import { buildDarkness, buildGlow, castPointShadow, lightReach } from "../dist/index.js";

const post = (height) => ({ width: 1, height, colors: ["", "#fff"], px: new Uint8Array(height).fill(1) });
const lamp = { x: 50, y: 50, height: 40, radius: 30 };
const cells = (s) => {
    const out = [];
    for (let y = 0; y < s.raster.height; y += 1)
        for (let x = 0; x < s.raster.width; x += 1) if (s.raster.px[y * s.raster.width + x]) out.push([s.x + x, s.y + y]);
    return out;
};

test("a shadow falls on the far side of the thing from the lamp", () => {
    const right = cells(castPointShadow(post(10), { light: lamp, x: 70, y: 50 }));
    const left = cells(castPointShadow(post(10), { light: lamp, x: 30, y: 50 }));
    assert.ok(Math.max(...right.map((c) => c[0])) > 1, "to the right of a post right of the lamp");
    assert.ok(Math.min(...left.map((c) => c[0])) < 0, "to the left of a post left of the lamp");
});

test("a taller thing throws a longer shadow, and one under the lamp throws almost none", () => {
    const len = (h, x) => cells(castPointShadow(post(h), { light: lamp, x, y: 50 })).length;
    assert.ok(len(16, 70) > len(6, 70));
    assert.ok(len(10, 50) < len(10, 70));
});

test("shadows are remembered and stay put", () => {
    const p = post(8);
    assert.equal(castPointShadow(p, { light: lamp, x: 60, y: 50 }), castPointShadow(p, { light: lamp, x: 60, y: 50 }));
    assert.equal(castPointShadow(post(0), { light: lamp, x: 60, y: 50 }), undefined);
});

test("the glow is a dithered round veil with transparent colours, brightest at the lamp", () => {
    const g = buildGlow(lamp);
    assert.equal(g.width, 61);
    assert.ok(g.colors.slice(1).every((c) => /^#[0-9a-f]{8}$/.test(c)));
    assert.equal(g.px[30 * 61 + 30], 4);
    assert.equal(g.px[0], 0);
    assert.equal(buildGlow(lamp), g);
});

test("the darkness is clear at the lamp and darkest where no lamp reaches, and ambient scales it", () => {
    const night = buildDarkness(100, 100, [lamp], { ambient: 0.8 });
    assert.equal(night.px[50 * 100 + 50], 0);
    assert.equal(night.px[2 * 100 + 2], 5);
    const alpha = (r, i) => parseInt(r.colors[i].slice(7), 16);
    const day = buildDarkness(100, 100, [lamp], { ambient: 0.2 });
    assert.ok(alpha(day, 5) < alpha(night, 5), "faint by day, strong at night");
    const unlit = buildDarkness(10, 10, [], { ambient: 0.5 });
    assert.ok(unlit.px.every((v) => v === 5));
});

test("a lamp's reach is 1 at the lamp, fades with distance and is 0 at its radius", () => {
    assert.equal(lightReach(lamp, 50, 50), 1);
    assert.ok(lightReach(lamp, 60, 50) < 1 && lightReach(lamp, 60, 50) > lightReach(lamp, 70, 50));
    assert.equal(lightReach(lamp, 80, 50), 0);
});
