import assert from "node:assert/strict";
import test from "node:test";
import { inPool, meander, ramp, waterway } from "../dist/index.js";

test("ramp is 0 before it starts, 1 after it ends, and smooth between", () => {
    assert.equal(ramp(0, 10, 20), 0);
    assert.equal(ramp(30, 10, 20), 1);
    assert.equal(ramp(15, 10, 20), 0.5);
});

test("meander is its base plus its waves", () => {
    const y = meander(50, [[10, 0.1, 0]]);
    assert.equal(y(0), 50);
    assert.ok(Math.abs(y(Math.PI / 0.2) - 60) < 1e-9);
});

test("a pool is water at its middle and dry far outside, and its edge is not a clean oval", () => {
    const pool = { x: 50, y: 50, rx: 20, ry: 10 };
    assert.ok(inPool(pool, 50, 50));
    assert.ok(!inPool(pool, 90, 50));
    const reach = new Set();
    for (let a = 0; a < 360; a += 10) {
        let r = 0;
        while (inPool(pool, 50 + (r + 1) * Math.cos((a * Math.PI) / 180), 50 + ((r + 1) * Math.sin((a * Math.PI) / 180)) / 2)) r += 1;
        reach.add(r);
    }
    assert.ok(reach.size > 4, "the edge wanders");
});

test("a waterway flows along its centre, widens, rises from a pool, and is dry under a bridge and upstream of its head", () => {
    const water = waterway({
        centre: meander(100, [[6, 0.05, 0]]),
        reach: (x) => 1 + 5 * ramp(x, 100, 300),
        from: 100,
        pools: [{ x: 110, y: 100, rx: 12, ry: 8 }],
        dry: [[200, 216]]
    });
    const centre = meander(100, [[6, 0.05, 0]]);
    assert.ok(water(150, Math.round(centre(150))), "on the line");
    assert.ok(!water(150, Math.round(centre(150)) + 30), "off the line");
    assert.ok(water(110, 100), "the pool");
    assert.ok(!water(60, 100), "upstream of the head");
    assert.ok(!water(205, Math.round(centre(205))), "dry under the bridge");
    assert.ok(water(350, Math.round(centre(350)) + 4), "wider downstream");
    assert.ok(!water(150, Math.round(centre(150)) + 4), "narrow upstream");
});
