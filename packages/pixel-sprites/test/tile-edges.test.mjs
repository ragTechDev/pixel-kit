import assert from "node:assert/strict";
import test from "node:test";
import { TILE_SIZE, buildMap, defineMap, mapDrawables, resolveTileEdges, tileEdges, townTileset } from "../dist/index.js";

const paint = (r) => [...r.px].map((i) => r.colors[i]);
const rows = ["gggg", "gppg", "gppg", "gggg"];
const map = () => defineMap(townTileset, rows);
const changed = (a, b) => paint(a).reduce((n, c, i) => n + (c !== paint(b)[i] ? 1 : 0), 0);

test("the options are listed and anything else is hard", () => {
    assert.deepEqual([...tileEdges], ["hard", "dither", "round", "soft"]);
    assert.equal(resolveTileEdges("dither"), "dither");
    assert.equal(resolveTileEdges("nope"), "hard");
    assert.equal(resolveTileEdges(undefined), "hard");
});

test("hard is the same picture as before", () => {
    const m = map();
    assert.deepEqual(paint(buildMap(m, "summer", undefined, { edges: "hard" })), paint(buildMap(m)));
    assert.deepEqual(paint(mapDrawables(m, "summer", undefined, { edges: "hard" }).ground), paint(mapDrawables(m).ground));
});

test("every other option keeps the size, changes some pixels and is repeatable", () => {
    const m = map();
    const hard = buildMap(m);
    for (const edges of ["dither", "round", "soft"]) {
        const r = buildMap(m, "summer", undefined, { edges });
        assert.equal(r.width, hard.width);
        assert.equal(r.height, hard.height);
        assert.ok(changed(r, hard) > 0, edges);
        assert.deepEqual(paint(r), paint(buildMap(defineMap(townTileset, rows), "summer", undefined, { edges })), edges);
    }
    assert.ok(changed(buildMap(m, "summer", undefined, { edges: "soft" }), hard) > changed(buildMap(m, "summer", undefined, { edges: "round" }), hard));
});

test("dither stays within two pixels of a border and round only touches the corners", () => {
    const m = map();
    const hard = paint(buildMap(m));
    const w = buildMap(m).width;
    const near = (x, y) => {
        // Distance to the nearest tile border between grass and path, in tiles of 16.
        const tx = Math.floor(x / TILE_SIZE);
        const ty = Math.floor(y / TILE_SIZE);
        const lx = x % TILE_SIZE;
        const ly = y % TILE_SIZE;
        return Math.min(lx, TILE_SIZE - 1 - lx, ly, TILE_SIZE - 1 - ly) <= 1 && tx >= 0 && ty >= 0;
    };
    const dither = paint(buildMap(m, "summer", undefined, { edges: "dither" }));
    const round = paint(buildMap(m, "summer", undefined, { edges: "round" }));
    dither.forEach((c, i) => c !== hard[i] && assert.ok(near(i % w, Math.floor(i / w)), "dither pixel near a border"));
    round.forEach((c, i) => {
        if (c === hard[i]) return;
        const lx = (i % w) % TILE_SIZE;
        const ly = Math.floor(i / w) % TILE_SIZE;
        const cx = Math.min(lx, TILE_SIZE - 1 - lx);
        const cy = Math.min(ly, TILE_SIZE - 1 - ly);
        assert.ok(cx + cy <= 1, `round pixel at corner (${cx}, ${cy})`);
    });
});

test("solid ground and objects are left alone", () => {
    const m = defineMap(townTileset, ["wwww", "wggw", "wwww"]);
    const hard = buildMap(m);
    const soft = buildMap(m, "summer", undefined, { edges: "soft" });
    // Water is solid in the town tileset, so nothing around the grass changes where it meets water.
    assert.deepEqual(paint(soft), paint(hard));
});
