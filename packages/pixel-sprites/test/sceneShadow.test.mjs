import assert from "node:assert/strict";
import test from "node:test";
import { buildSceneShadows } from "../dist/index.js";

/** A solid block `w` wide and `h` tall. */
const block = (w, h) => ({ width: w, height: h, colors: ["", "#fff"], px: new Uint8Array(w * h).fill(1) });
const at = (r, x, y) => r.px[y * r.width + x] === 1;
const lamp = { x: 64, y: 90, height: 40, radius: 100 };
const room = { width: 128, height: 96, light: lamp };

test("a thing throws its shadow on the floor away from the lamp, and nothing in front of it", () => {
    // A post 6 wide and 16 tall, its foot at row 60 (the lamp is in front of it, lower on the page).
    const { surface } = buildSceneShadows({ ...room, casters: [{ raster: block(6, 16), x: 61, y: 44 }] });
    assert.equal(at(surface, 64, 56), true, "behind it, away from the lamp, is in shadow");
    assert.equal(at(surface, 64, 75), false, "between it and the lamp is lit");
    assert.equal(at(surface, 20, 56), false, "and beside it is lit");
});

test("the shadow of a tall thing climbs the back wall, and a short thing's does not reach it", () => {
    const wallY = 28;
    const tall = buildSceneShadows({ ...room, wallY, casters: [{ raster: block(6, 24), x: 61, y: 40 }] });
    let wall = 0;
    for (let y = 0; y < wallY; y += 1) for (let x = 0; x < 128; x += 1) if (at(tall.surface, x, y)) wall += 1;
    assert.ok(wall > 0, "a tall post throws a shadow up the wall");
    const short = buildSceneShadows({ ...room, wallY, casters: [{ raster: block(6, 4), x: 61, y: 56 }] });
    let low = 0;
    for (let y = 0; y < wallY; y += 1) for (let x = 0; x < 128; x += 1) if (at(short.surface, x, y)) low += 1;
    assert.equal(low, 0, "a low thing far from the wall casts none on it");
});

test("a thing in front shades one behind it, on its own pixels only", () => {
    const front = { raster: block(16, 30), x: 56, y: 40 }; // foot at 70
    const back = { raster: block(8, 28), x: 60, y: 22 }; // foot at 50
    const { onCaster } = buildSceneShadows({ ...room, casters: [front, back] });
    assert.equal(onCaster[0], undefined, "the one nearest the lamp is lit all over");
    assert.ok(onCaster[1], "the one behind it takes a shadow");
    const s = onCaster[1];
    assert.equal(s.width, 8);
    assert.equal(s.height, 28);
    let low = 0;
    let high = 0;
    for (let x = 0; x < 8; x += 1) {
        if (at(s, x, 27)) low += 1;
        if (at(s, x, 0)) high += 1;
    }
    assert.ok(low > 0, "its foot is in shadow");
    assert.equal(high, 0, "its top, above the shadow, is lit");
});

test("a thing does not shade itself, a lamp's fixture can be left out, and transparent pixels take no shadow", () => {
    const post = { raster: block(6, 16), x: 61, y: 44 };
    assert.equal(buildSceneShadows({ ...room, casters: [post] }).onCaster[0], undefined);
    const hole = { width: 4, height: 4, colors: ["", "#fff"], px: new Uint8Array(16) };
    const shaded = buildSceneShadows({ ...room, casters: [{ raster: block(16, 30), x: 56, y: 40 }, { raster: hole, x: 60, y: 46 }] });
    assert.equal(shaded.onCaster[1], undefined, "nothing opaque, nothing shaded");
    const off = buildSceneShadows({ ...room, casters: [{ ...post, casts: false }] });
    assert.equal(at(off.surface, 64, 56), false, "casts: false throws no shadow");
});
