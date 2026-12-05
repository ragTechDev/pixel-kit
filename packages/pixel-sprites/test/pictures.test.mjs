import assert from "node:assert/strict";
import test from "node:test";
import { avatarHands, buildAvatar, buildHandshake, buildLeaf, buildTentWalls, burningObjects, defineMap, fireCycle, flameAt, stampRasters, TENT_NEAR_WALL, townTileset } from "../dist/index.js";

const dot = (color) => ({ width: 1, height: 1, colors: ["", color], px: new Uint8Array([1]) });
const at = (r, x, y) => r.colors[r.px[y * r.width + x]];

test("stampRasters sets pictures on a new one, the later over the earlier, and cuts what is off the edge", () => {
    const r = stampRasters(3, 2, [{ raster: dot("#111111"), x: 1, y: 1 }, { raster: dot("#222222"), x: 1, y: 1 }, { raster: dot("#333333"), x: 5, y: 0 }, { raster: dot("#444444"), x: -1, y: 0 }]);
    assert.equal(at(r, 1, 1), "#222222");
    assert.equal(at(r, 0, 0), "");
    assert.equal(r.px.filter(Boolean).length, 1);
});

test("a leaf is a pointed lens of the olive leaf's colours, longer than it is wide", () => {
    const leaf = buildLeaf({ width: 16, height: 16, x: 2, y: 8, angle: 0, length: 12, half: 2.5 });
    const painted = [...leaf.px].filter(Boolean).length;
    assert.ok(painted > 20 && painted < 120);
    assert.ok(leaf.colors.includes("#3B4A32"), "outlined in the olive_leaf outline");
    const rows = new Set();
    const columns = new Set();
    leaf.px.forEach((v, i) => { if (v) { rows.add(Math.floor(i / 16)); columns.add(i % 16); } });
    assert.ok(columns.size > rows.size, "pointing right");
    assert.deepEqual(buildLeaf({ width: 16, height: 16, x: 2, y: 8, angle: 0, length: 12, half: 2.5 }).px, leaf.px);
});

test("two avatars shake hands: facing each other, hands in one place, the same ground", () => {
    const man = { skinTone: "tan", hairStyle: "short", hairColor: "black" };
    const picture = buildHandshake(man, { ...man, hairColor: "grey" });
    const one = buildAvatar({ ...man, armPose: "reach", armSide: "right", headOrientation: "right" });
    assert.ok(picture.width > one.width && picture.height === one.height + 1);
    assert.ok(avatarHands({ ...man, armPose: "reach", armSide: "right", headOrientation: "right" }).right);
    const bottom = (picture.height - 1) * picture.width;
    assert.ok([...picture.px.slice(bottom - picture.width, bottom)].some(Boolean), "both stand on the bottom row but one");
});

test("the walls of a tent room are two pictures the size of the room, in the tent's colour", () => {
    const room = { width: 128, height: 96, wall: 28, side: 9, gapFrom: 48, gapTo: 80 };
    const walls = buildTentWalls(room);
    assert.equal(walls.back.width, 128);
    assert.equal(walls.front.height, 96);
    assert.strictEqual(buildTentWalls(room), walls, "built once");
    assert.equal(at(walls.back, 40, 10) !== "", true);
    assert.equal(at(walls.back, 40, 60), "", "the floor shows between the side walls");
    assert.equal(at(walls.front, 60, 96 - 4), "", "the gap in the near wall is open");
    assert.notEqual(at(walls.front, 10, 96 - 4), "");
    assert.equal(at(walls.front, 10, 96 - TENT_NEAR_WALL - 1), "");
    const blue = buildTentWalls({ ...room, color: "blue" });
    assert.notEqual(at(blue.back, 40, 10), at(walls.back, 40, 10));
});

test("the two side walls of a tent room are mirror images of each other, at any thickness", () => {
    for (const side of [5, 9]) {
        const w = 128;
        const { back } = buildTentWalls({ width: w, height: 96, wall: 28, side, gapFrom: 48, gapTo: 80 });
        for (let y = 0; y < 96; y += 1) {
            for (let x = 0; x < side; x += 1) {
                assert.equal(at(back, x, y), at(back, w - 1 - x, y), `side ${side}: (${x}, ${y}) matches its mirror`);
            }
            assert.equal(at(back, side + 1, y) !== "" && y > 28, false, `side ${side}: no wall paint beyond the wall at row ${y}`);
        }
    }
});

test("a stove and a lantern flicker through the frames of the cycle, each out of step with its neighbour", () => {
    const map = defineMap(townTileset, ["NNNN", "NNNN"], [
        { id: "brick_stove", x: 0, y: 0 },
        { id: "lantern", x: 3, y: 1, params: { fire: "dim" } },
        { id: "box", x: 5, y: 1 }
    ]);
    const burning = burningObjects(map);
    assert.deepEqual(burning.map((o) => o.id), ["brick_stove", "lantern"]);
    const seen = new Set();
    for (let t = 0; t < 2; t += 0.05) seen.add(flameAt(burning[0], t).raster);
    assert.equal(seen.size, new Set(fireCycle).size, "every frame of the cycle is shown, as the same cached pictures");
    const flame = flameAt(burning[1], 0);
    assert.deepEqual([flame.x, flame.y, flame.sortY], [48, 16, 32]);
    assert.equal(flameAt({ id: "box", x: 0, y: 0 }, 0), undefined);
});
