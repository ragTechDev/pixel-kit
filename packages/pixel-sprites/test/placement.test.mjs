import assert from "node:assert/strict";
import test from "node:test";
import { avatarFrame, avatarHandPoint, avatarPortrait, buildAvatar, buildHeldObject, buildObject, outlineRaster, placeAvatar, scaleRaster, trimRaster, TILE_SIZE } from "../dist/index.js";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

test("trimRaster cuts the empty edges away and keeps what is painted", () => {
    const raster = { width: 5, height: 4, colors: ["", "#111"], px: Uint8Array.from([0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]) };
    const cut = trimRaster(raster);
    assert.deepEqual([cut.width, cut.height], [2, 2]);
    assert.deepEqual([...cut.px], [1, 1, 1, 0]);
    assert.equal(cut.colors, raster.colors);
    const empty = { width: 3, height: 3, colors: [""], px: new Uint8Array(9) };
    assert.equal(trimRaster(empty), empty, "nothing painted: unchanged");
});

test("a held object is small, trimmed to its painting, and the same every time", () => {
    const kettle = buildHeldObject("kettle", "ash");
    assert.ok(kettle.width < TILE_SIZE && kettle.height < TILE_SIZE, "smaller than a map tile");
    assert.ok(kettle.px.some((p) => p !== 0));
    assert.deepEqual([...kettle.px.slice(0, kettle.width)].some((p) => p !== 0), true, "its top row is painted");
    assert.ok(same(buildHeldObject("kettle", "ash"), kettle));
    assert.ok(buildHeldObject("kettle", "ash").width < buildObject("kettle", "ash").width);
});

test("a standing character is centred on the tile with the feet at its foot, for every way of facing", () => {
    const look = { skinTone: "tan" };
    for (const facing of ["up", "down", "left", "right"]) {
        const p = placeAvatar(look, facing);
        assert.equal(p.y, -8);
        assert.equal(p.x, Math.floor((TILE_SIZE - p.raster.width) / 2));
        assert.equal(p.raster, avatarFrame(look, facing), "the picture is the cached frame");
    }
    assert.notEqual(placeAvatar(look, "up").raster, placeAvatar(look, "down").raster);
    assert.equal(placeAvatar(look, "down", "contactLeft").raster, avatarFrame(look, "down", "contactLeft"));
});

test("an emote leaves the body where it is without one", () => {
    const look = { skinTone: "tan" };
    for (const facing of ["down", "left", "right"]) {
        const plain = placeAvatar(look, facing);
        const emoting = placeAvatar({ ...look, emote: "sweatdrop" }, facing);
        // The feet are the bottom row of both pictures: they must land on the same pixel row and column.
        assert.equal(emoting.y + emoting.raster.height, plain.y + plain.raster.height, `${facing}: feet on the same row`);
        const feet = (r) => { const row = (r.height - 1) * r.width; for (let x = 0; x < r.width; x += 1) if (r.px[row + x]) return x; return 0; };
        assert.equal(emoting.x + feet(emoting.raster), plain.x + feet(plain.raster), `${facing}: feet in the same column`);
    }
});

test("someone sitting is set by the point they rest on, and `rest` moves it", () => {
    const sitting = { bodyPose: "sitFloor", legs: "crossed" };
    const a = placeAvatar(sitting, "down");
    const b = placeAvatar(sitting, "down", "neutral", { x: 16, y: 22 });
    assert.equal(b.x - a.x, 16 - 8);
    assert.equal(b.y - a.y, 22 - 14);
});

test("the hand point follows the pose, and a pose with no hands gives the middle of the picture", () => {
    const look = { skinTone: "tan" };
    const carrying = avatarHandPoint({ ...look, armPose: "carry", armSide: "right" }, "down");
    const walking = avatarHandPoint(look, "down");
    assert.notDeepEqual(carrying, walking);
    const p = placeAvatar(look, "down");
    assert.deepEqual(walking, { x: p.x + Math.round(p.raster.width / 2), y: p.y + Math.round(p.raster.height / 2) });
    // An emote does not move the hands.
    assert.deepEqual(avatarHandPoint({ ...look, armPose: "carry", emote: "idea" }, "down"), avatarHandPoint({ ...look, armPose: "carry" }, "down"));
});

test("a portrait is the head and the top of the body, facing us, and a child's is taller in proportion", () => {
    const adult = avatarPortrait({ skinTone: "tan" });
    assert.equal(adult.height, 18);
    assert.equal(adult.width, avatarFrame({ skinTone: "tan" }, "down").width);
    const child = avatarPortrait({ skinTone: "tan", growthStage: "child" });
    const full = buildAvatar({ skinTone: "tan", growthStage: "child", headOrientation: "front" });
    assert.equal(child.height, Math.round(full.height * 0.8));
    assert.equal(avatarPortrait({ skinTone: "tan" }, 10).height, 10);
    assert.equal(avatarPortrait({ skinTone: "tan" }, 999).height, avatarFrame({ skinTone: "tan" }, "down").height, "never more than the picture");
    // The rows are the top rows of the picture.
    assert.deepEqual([...adult.px], [...avatarFrame({ skinTone: "tan" }, "down").px.slice(0, adult.width * 18)]);
});

test("outlineRaster puts a halo round what is painted, grows the picture, and leaves a bad colour out", () => {
    const dot = { width: 1, height: 1, colors: ["", "#112233"], px: Uint8Array.of(1) };
    const out = outlineRaster(dot, "#FFF", 1);
    assert.deepEqual([out.width, out.height], [3, 3]);
    assert.equal(out.px[4], 1, "the dot is in the middle");
    assert.ok([0, 1, 2, 3, 5, 6, 7, 8].every((i) => out.px[i] === 2), "the eight round it are the halo");
    assert.equal(out.colors[2], "#ffffff");
    assert.equal(dot.px.length, 1, "the original is untouched");
    const plain = outlineRaster(dot, "red", 1);
    assert.equal(plain.colors.length, 2, "not a hex colour: no halo colour");
    assert.ok([0, 1, 2, 3, 5, 6, 7, 8].every((i) => plain.px[i] === 0));
});

test("scaleRaster makes each pixel a block, and leaves a bad factor alone", () => {
    const two = { width: 2, height: 1, colors: ["", "#112233"], px: Uint8Array.of(1, 0) };
    const big = scaleRaster(two, 2);
    assert.deepEqual([big.width, big.height], [4, 2]);
    assert.deepEqual([...big.px], [1, 1, 0, 0, 1, 1, 0, 0]);
    assert.equal(scaleRaster(two, 1), two);
    assert.equal(scaleRaster(two, Number.NaN), two);
});
