import assert from "node:assert/strict";
import test from "node:test";
import { TILE_SIZE, buildObject, defineMap, mapDrawables, objectInfo, produceLimits, queryCell, solidBoxes, townTileset } from "../dist/index.js";

const filled = (raster) => [...raster.px].filter((i) => i !== 0).length;
const piles = ["rock_pile", "rock_heap"];

test("a stone, a stick, a pile and a heap are standing objects of the sizes they need", () => {
    for (const id of ["rock", "stick", "rock_heap"]) assert.deepEqual([objectInfo[id].width, objectInfo[id].height, objectInfo[id].layer], [1, 1, "standing"], id);
    assert.deepEqual([objectInfo.rock_pile.width, objectInfo.rock_pile.height, objectInfo.rock_pile.layer], [2, 2, "standing"]);
    assert.deepEqual([produceLimits.rock_pile, produceLimits.rock_heap], [10, 6]);
    for (const id of ["rock", "stick", "rock_pile", "rock_heap"]) assert.equal(buildObject(id).width, objectInfo[id].width * TILE_SIZE, id);
});

test("a pile or heap shows the first count of its pieces: each count adds to the last, and none is the most", () => {
    for (const id of piles) {
        const most = produceLimits[id];
        let before = 0;
        for (let count = 1; count <= most; count += 1) {
            const now = filled(buildObject(id, undefined, undefined, undefined, { count }));
            assert.ok(now > before, `${id} with ${count} piece(s) draws more than with ${count - 1}`);
            before = now;
        }
        const whole = buildObject(id);
        assert.deepEqual([...buildObject(id, undefined, undefined, undefined, { count: most }).px], [...whole.px], `${id}: the default is the most`);
        for (const odd of [undefined, "many", NaN, Infinity, {}, 99]) assert.deepEqual([...buildObject(id, undefined, undefined, undefined, { count: odd }).px], [...whole.px], `${id}: ${String(odd)} is the most`);
        assert.equal(filled(buildObject(id, undefined, undefined, undefined, { count: 0 })), 0, `${id}: none draws nothing`);
        assert.equal(filled(buildObject(id, undefined, undefined, undefined, { count: 2.9 })), filled(buildObject(id, undefined, undefined, undefined, { count: 2 })), `${id}: a fraction is kept to a whole number`);
    }
});

test("the pieces of a pile stay inside it, and a pile is the same picture each time", () => {
    for (const id of piles) {
        const a = buildObject(id, "ash");
        const b = buildObject(id, "ash");
        assert.deepEqual([...a.px], [...b.px]);
        assert.ok(filled(a) > 0 && a.colors.length > 4, id);
    }
});

test("a pile blocks only its front, so a mover can stand behind it, and a smaller pile blocks less", () => {
    const rows = ["gggggg", "gggggg", "gggggg", "gggggg"];
    const block = (count) => {
        const map = defineMap(townTileset, rows, [{ id: "rock_pile", x: 1, y: 1, count }]);
        return solidBoxes(map).filter((b) => b.x >= TILE_SIZE && b.x < 3 * TILE_SIZE && b.y >= TILE_SIZE && b.y < 3 * TILE_SIZE);
    };
    const whole = block(undefined);
    assert.equal(whole.length, 1);
    assert.ok(whole[0].height <= 8, "only the lowest 8 rows");
    assert.ok(whole[0].y + whole[0].height <= 3 * TILE_SIZE, "inside the pile's own tiles");
    assert.ok(whole[0].width > block(1)[0].width, "one stone is narrower than the whole pile");
    const map = defineMap(townTileset, rows, [{ id: "rock_pile", x: 1, y: 1 }]);
    assert.equal(queryCell(map, 1, 1).object, "rock_pile");
    assert.equal(queryCell(map, 2, 2).solid, true, "a walker on tiles cannot walk into it");
    assert.equal(mapDrawables(map, "ash").standing.length, 1, "it is drawn with the standing things, so a mover behind it is covered");
});

test("a heap can grow: the same place with a higher count is a bigger heap", () => {
    const rows = ["gggg", "gggg"];
    const wide = (count) => solidBoxes(defineMap(townTileset, rows, [{ id: "rock_heap", x: 1, y: 1, count }])).reduce((sum, b) => sum + b.width, 0);
    assert.ok(wide(1) < wide(3) && wide(3) <= wide(6));
    assert.throws(() => defineMap(townTileset, rows, [{ id: "rock_heap", x: 1, y: 1, count: "lots" }]), /cannot hold/);
});
