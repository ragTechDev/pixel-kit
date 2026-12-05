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

test("the sun shades a thing behind another along its rays, longer when it is low, and needs a light or a sun", () => {
    // The sun is in the south (azimuth 180: the bottom of the page), 30 degrees up: shadows run up the page.
    const front = { raster: block(16, 30), x: 56, y: 40 }; // foot at 70, 30 tall
    const back = { raster: block(8, 28), x: 60, y: 22 }; // foot at 50
    const low = buildSceneShadows({ width: 128, height: 96, sun: { azimuth: 180, elevation: 30 }, ground: false, casters: [front, back] });
    assert.equal(low.surface, undefined, "ground: false works out nothing for the floor");
    assert.equal(low.onCaster[0], undefined, "the front one is in the sun");
    assert.ok(low.onCaster[1], "the one behind it is in its shadow");
    const high = buildSceneShadows({ width: 128, height: 96, sun: { azimuth: 180, elevation: 80 }, ground: false, casters: [front, back] });
    assert.equal(high.onCaster[1], undefined, "with the sun nearly overhead the shadow is too short to reach it");
    const east = buildSceneShadows({ width: 128, height: 96, sun: { azimuth: 90, elevation: 30 }, ground: false, casters: [front, back] });
    assert.equal(east.onCaster[1], undefined, "and with the sun in the east the shadow runs sideways, not onto it");
    assert.throws(() => buildSceneShadows({ width: 8, height: 8, casters: [] }), /light or a sun/);
});

test("a walker's shadow falls on the front of a tent behind them when the sun is low in the south", () => {
    const tent = { raster: block(32, 24), x: 40, y: 30 }; // front at row 54
    const walker = { raster: block(10, 22), x: 51, y: 56 }; // foot at 78, in front of the tent
    const { onCaster } = buildSceneShadows({ width: 128, height: 96, sun: { azimuth: 180, elevation: 35 }, ground: false, casters: [tent, walker] });
    assert.ok(onCaster[0], "the tent takes the walker's shadow");
    assert.equal(onCaster[1], undefined, "and the walker is in full sun");
});

test("with depth, a thing standing beside a tent shades its side when the sun is low and along its front, and not when it stands in front", () => {
    // A tent 32 wide and 24 tall whose front is at row 54 and which reaches 24 back; the sun is in the west, low.
    const tent = { raster: block(32, 24), x: 40, y: 30, depth: 24 };
    const sun = { azimuth: 270, elevation: 20 };
    const beside = { raster: block(10, 22), x: 24, y: 16, depth: 10 }; // foot at 38: beside the tent's middle, on its west
    const front = { raster: block(10, 22), x: 24, y: 48, depth: 10 }; // foot at 70: in front of it, clear of its front
    const near = buildSceneShadows({ width: 128, height: 96, sun, ground: false, casters: [tent, beside] }).onCaster[0];
    assert.ok(near, "a person beside the tent shades its west side");
    const clear = buildSceneShadows({ width: 128, height: 96, sun, ground: false, casters: [tent, front] }).onCaster[0];
    assert.equal(clear, undefined, "a person in front of the tent, beyond its front, does not");
    // And without depth the cut-outs hide nothing from a ray along their planes, as before.
    const flat = buildSceneShadows({ width: 128, height: 96, sun, ground: false, casters: [{ ...tent, depth: 0 }, { ...beside, depth: 0 }] }).onCaster[0];
    assert.equal(flat, undefined);
});

test("a person at a tent's front, with the sun along it, shades its side and never its flat facade", () => {
    const tent = { raster: block(32, 24), x: 40, y: 30, depth: 24 };
    const touching = { raster: block(10, 22), x: 24, y: 40, depth: 10 }; // foot at 62, 8 in front of the tent's front at 54... reaching back past it
    const { onCaster } = buildSceneShadows({ width: 128, height: 96, sun: { azimuth: 270, elevation: 20 }, ground: false, casters: [tent, touching] });
    const px = onCaster[0]?.px ?? [];
    let facade = 0;
    for (let i = 0; i < px.length; i += 1) if (px[i] && Math.abs((i % 32) + 0.5 - 16) / 16 < 0.5) facade += 1;
    assert.equal(facade, 0, "nothing on the middle of the front");
});
