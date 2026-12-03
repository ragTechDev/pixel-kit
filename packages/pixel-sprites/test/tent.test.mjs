import assert from "node:assert/strict";
import test from "node:test";
import { TILE_SIZE, buildTent, tentBox, tentDamage, tentFootprint, tentSizes, tentStyles, resolveTentConfig } from "../dist/index.js";

const paint = (r) => [...r.px].map((i) => r.colors[i]);

test("every style, size and damage draws a whole number of tiles with the ground row painted and the corners clear", () => {
    for (const style of tentStyles) for (const size of tentSizes) for (const damage of tentDamage) {
        const config = { style, size, damage };
        const r = buildTent(config);
        const box = tentBox(config);
        assert.equal(r.width, box.width * TILE_SIZE, JSON.stringify(config));
        assert.equal(r.height, box.height * TILE_SIZE, JSON.stringify(config));
        assert.ok(paint(r).slice(-r.width).some((c) => c !== ""), JSON.stringify(config));
        assert.equal(r.px[0], 0);
        assert.equal(r.px[r.width - 1], 0);
        assert.ok(r.colors.length > 5, JSON.stringify(config));
    }
});

test("a tent is repeatable and a different choice is a different picture", () => {
    assert.deepEqual(paint(buildTent({ style: "dome" })), paint(buildTent({ style: "dome" })));
    assert.notDeepEqual(paint(buildTent({ style: "dome" })), paint(buildTent({ style: "ridge" })));
    assert.notDeepEqual(paint(buildTent({ damage: "ruin" })), paint(buildTent()));
});

test("colours: a common colour and a hex colour work, anything else falls back", () => {
    assert.equal(resolveTentConfig({ color: "blue" }).color, "blue");
    assert.equal(resolveTentConfig({ color: "#E83" }).color, "#ee8833");
    assert.equal(resolveTentConfig({ color: "javascript:alert(1)" }).color, "canvas");
    assert.equal(resolveTentConfig({ style: "x", size: 9, damage: "y" }).size, 4);
    assert.ok(buildTent({ color: "#336699" }).colors.includes("#336699"));
});

test("the footprint is solid with the doorway at the foot of the middle: one column for an odd width, the two middle columns for an even one", () => {
    for (const size of tentSizes) {
        const rows = tentFootprint({ size });
        assert.equal(rows.length, size - 1);
        assert.ok(rows.every((r) => r.length === size));
        const doors = size % 2 === 0 ? 2 : 1;
        assert.equal(rows.join("").split("D").length - 1, doors, `${size} wide has ${doors}`);
        assert.equal(rows[rows.length - 1][Math.floor(size / 2)], "D");
        // The doorway is drawn in the middle of the picture, so it is open on both sides of it: the middle of the picture is inside the doorway.
        const first = rows[rows.length - 1].indexOf("D");
        const last = rows[rows.length - 1].lastIndexOf("D") + 1;
        assert.ok(first * TILE_SIZE <= (size * TILE_SIZE) / 2 - 1 && last * TILE_SIZE >= (size * TILE_SIZE) / 2 + 1, `${size}: the doorway spans the middle`);
        assert.equal(last - first, doors, "and it is one block of columns");
    }
});

test("a placed tent blocks walking, has a doorway, covers what is behind it and is checked by defineMap", async () => {
    const { defineMap, townTileset, queryCell, solidBoxes, doorBoxes, mapDrawables, buildMap } = await import("../dist/index.js");
    const rows = ["gggg", "gggg", "gggg"];
    const map = defineMap(townTileset, rows, [], [], [{ config: { size: 4, style: "dome" }, x: 1, y: 1 }]);
    assert.equal(map.tents.length, 1);
    assert.equal(queryCell(map, 1, 1).solid, true);
    assert.equal(queryCell(map, 1, 1).tent, map.tents[0]);
    for (const x of [2, 3]) {
        const door = queryCell(map, x, 3);
        assert.equal(door.door, true, `column ${x} is the doorway: the drawn door is centred between 2 and 3`);
        assert.equal(door.solid, false);
    }
    assert.equal(queryCell(map, 1, 3).door, false);
    assert.deepEqual(doorBoxes(map), [2, 3].map((x) => ({ x: x * TILE_SIZE, y: 3 * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE })));
    const covers = (x, y) => solidBoxes(map).some((b) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height);
    assert.ok(!covers(2 * TILE_SIZE, 2 * TILE_SIZE), "a tent has depth: its body above the front is open, so something can walk behind it");
    assert.ok(!covers(2 * TILE_SIZE, 1 * TILE_SIZE + 2), "the peak is open: something can stand behind the tent");
    assert.equal(queryCell(map, 2, 1).solid, true, "for a walker on tiles the whole tent is still solid");
    assert.ok(covers(1 * TILE_SIZE + 2, 3 * TILE_SIZE + 10), "the front blocks");
    assert.ok(covers(4 * TILE_SIZE + 2, 3 * TILE_SIZE + 10), "on both sides of the doorway");
    assert.ok(!covers(2 * TILE_SIZE + 2, 3 * TILE_SIZE + 10), "the doorway is open on the left of its middle too");
    assert.ok(!covers(3 * TILE_SIZE + 2, 3 * TILE_SIZE + 10), "the doorway is open at its foot");
    assert.equal(mapDrawables(map).standing.length, 1);
    assert.equal(buildMap(map).width, 8 * TILE_SIZE);
    assert.throws(() => defineMap(townTileset, rows, [], [], [{ x: 6, y: 0 }]), /does not fit/);
    assert.throws(() => defineMap(townTileset, rows, [], [], [{ x: 0, y: 0 }, { x: 2, y: 1 }]), /overlaps/);
});

test("only the front of a tent blocks: its lowest rows, as wide as they are drawn, with the doorway open", async () => {
    const { defineMap, townTileset, solidBoxes, buildTent, OBJECT_FOOT } = await import("../dist/index.js");
    for (const style of tentStyles) {
        const config = { size: 4, style };
        const map = defineMap(townTileset, ["gggggg", "gggggg", "gggggg", "gggggg"], [], [], [{ config, x: 1, y: 0 }]);
        const r = buildTent(config);
        const boxes = solidBoxes(map);
        const blocked = (x, y) => boxes.some((b) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height);
        for (let y = 0; y < r.height - OBJECT_FOOT; y += 1) {
            for (let x = 0; x < r.width; x += 1) {
                const lintel = x >= 1 * TILE_SIZE && x < 3 * TILE_SIZE && y >= r.height - 2 * OBJECT_FOOT;
                if (!lintel) assert.ok(!blocked(TILE_SIZE + x, y), `${style}: (${x}, ${y}) is behind the front and open`);
            }
        }
        const doorFrom = 1 * TILE_SIZE;
        assert.ok(!blocked(TILE_SIZE - 1, r.height - 1) && !blocked(TILE_SIZE + r.width, r.height - 1), `${style}: nothing blocks beside the tent`);
        for (let y = r.height - OBJECT_FOOT; y < r.height; y += 1) {
            for (let x = 0; x < r.width; x += 1) {
                const inDoor = x >= doorFrom && x < doorFrom + 2 * TILE_SIZE;
                if (inDoor) assert.ok(!blocked(TILE_SIZE + x, y), `${style}: the doorway is open`);
                else if (r.px[y * r.width + x] !== 0) assert.ok(blocked(TILE_SIZE + x, y), `${style}: the drawn front blocks at (${x}, ${y})`);
            }
        }
    }
});

test("a mover behind a tent cannot walk out through it, doorway included, and one at the door cannot walk on into it", async () => {
    const { defineMap, townTileset, solidBoxes, OBJECT_FOOT } = await import("../dist/index.js");
    for (const style of tentStyles) {
        const map = defineMap(townTileset, ["gggggg", "gggggg", "gggggg", "gggggg", "gggggg"], [], [], [{ config: { size: 4, style }, x: 1, y: 1 }]);
        const boxes = solidBoxes(map);
        // Feet 10 pixels wide and 4 tall, like a character's.
        const hit = (x, y) => boxes.some((b) => x < b.x + b.width && x + 10 > b.x && y < b.y + b.height && y + 4 > b.y);
        const from = Math.min(...boxes.map((b) => b.x));
        const to = Math.max(...boxes.map((b) => b.x + b.width));
        const bottom = 4 * TILE_SIZE;
        let tried = 0;
        for (let x = from - 9; x < to; x += 1) {
            // Down from behind the tent: the feet stop above the front, whatever the column.
            let y = TILE_SIZE;
            while (y < bottom + 8 && !hit(x, y + 1)) y += 1;
            assert.ok(y + 4 < bottom, `${style}: walking down at x = ${x} stopped at y = ${y}, through the front`);
            tried += 1;
        }
        assert.ok(tried > 40, style);
        // Up from the ground into the doorway: the feet go in as far as the foot of the front and stop at the lintel.
        const door = 3 * TILE_SIZE + 3;
        let up = bottom + 8;
        while (up > 0 && !hit(door, up - 1)) up -= 1;
        assert.ok(up >= bottom - OBJECT_FOOT && up < bottom, `${style}: the doorway is a recess ${bottom - up} pixels deep (feet top at ${up})`);
    }
});
