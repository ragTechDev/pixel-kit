import assert from "node:assert/strict";
import test from "node:test";
import { buildMap, buildObject, defineMap, houseTileset, objectColors, objectInfoOf, objectIds, objectParams, parseHex, queryCell, colorableObjectIds } from "../dist/index.js";

const japanese = ["futon", "zabuton", "chabudai", "kotatsu", "tansu", "tokonoma", "paper_lantern"];
const px = (r) => Array.from(r.px, (p) => (p === 0 ? 0 : 1)).join("");

test("the Japanese living-room objects are in the library and draw to whole tiles", () => {
    for (const id of japanese) {
        assert.ok(objectIds.includes(id), id);
        const raster = buildObject(id);
        const info = objectInfoOf(id);
        assert.equal(raster.width, info.width * 16, `${id} width`);
        assert.equal(raster.height, info.height * 16, `${id} height`);
        assert.ok(raster.px.some((p) => p !== 0), `${id} draws something`);
    }
    assert.deepEqual(objectParams.futon.size, ["single", "double"]);
    assert.deepEqual([objectInfoOf("futon").width, objectInfoOf("futon").height], [1, 2]);
    assert.deepEqual([objectInfoOf("futon", { size: "double" }).width, objectInfoOf("futon", { size: "double" }).height], [2, 2]);
});

test("the soft ones take a colour, in the same shape", () => {
    for (const id of ["futon", "zabuton", "kotatsu", "paper_lantern"]) {
        assert.ok(colorableObjectIds.includes(id), id);
        const plain = buildObject(id);
        const blue = buildObject(id, undefined, "blue");
        assert.notDeepEqual(blue.colors, plain.colors, id);
        assert.equal(px(blue), px(plain), `${id} keeps its shape`);
        const custom = buildObject(id, undefined, "#336699");
        assert.equal(px(custom), px(plain));
        assert.ok(!custom.colors.every((c) => plain.colors.includes(c)), `${id} shows the hex colour`);
    }
    assert.ok(!objectColors.tansu && !colorableObjectIds.includes("chabudai"));
});

test("an invalid colour is refused and the object is drawn in its default colours, without an error", () => {
    for (const bad of ["red; drop", "#12", "#gggggg", "#12345", "rgb(1,2,3)", "", "javascript:1", "#ff00ff00"]) {
        assert.equal(parseHex(bad), undefined, bad);
        for (const id of ["futon", "zabuton", "kotatsu", "paper_lantern"]) {
            const drawn = buildObject(id, undefined, bad);
            const plain = buildObject(id);
            assert.deepEqual([drawn.colors, [...drawn.px]], [plain.colors, [...plain.px]], `${id} with ${JSON.stringify(bad)}`);
        }
    }
    for (const good of ["#abc", "#aabbcc"]) assert.ok(parseHex(good), good);
});

test("furniture on a floor draws on top of it and blocks where it should", () => {
    const map = defineMap(houseTileset, ["ffff", "ffff", "ffff", "ffff"], [
        { id: "futon", x: 0, y: 0 },
        { id: "zabuton", x: 2, y: 0 },
        { id: "chabudai", x: 1, y: 2 }
    ]);
    const bare = buildMap(defineMap(houseTileset, ["ffff", "ffff", "ffff", "ffff"]));
    assert.notDeepEqual(buildMap(map).px, bare.px);
    assert.equal(queryCell(map, 0, 0).solid, false, "a futon is walked over");
    assert.equal(queryCell(map, 2, 0).solid, false, "so is a zabuton");
    assert.equal(queryCell(map, 1, 2).solid, true, "a low table blocks");
    assert.equal(queryCell(map, 2, 2).solid, true);
    assert.equal(queryCell(map, 3, 2).solid, false);
});

test("what stands blocks only where it should", () => {
    const map = defineMap(houseTileset, ["ffff", "ffff", "ffff", "ffff"], [
        { id: "tokonoma", x: 0, y: 0 },
        { id: "tansu", x: 4, y: 0 },
        { id: "kotatsu", x: 0, y: 4 },
        { id: "paper_lantern", x: 4, y: 4 }
    ]);
    assert.equal(queryCell(map, 0, 0).solid, false, "the scroll is on the wall: its row is open");
    assert.equal(queryCell(map, 1, 0).solid, false);
    assert.equal(queryCell(map, 0, 1).solid, true, "the raised floor and vase block");
    assert.equal(queryCell(map, 1, 1).solid, true);
    for (const [x, y] of [[4, 0], [5, 0], [0, 4], [1, 4], [4, 4]]) assert.equal(queryCell(map, x, y).solid, true, `${x},${y}`);
    assert.equal(queryCell(map, 6, 0).solid, false);
    assert.equal(queryCell(map, 5, 4).solid, false);
    for (const [id, foot] of [["chabudai", 8], ["kotatsu", 10], ["paper_lantern", 12], ["tansu", undefined], ["tokonoma", undefined]]) assert.equal(objectInfoOf(id).foot, foot, id);
});

test("the paper lantern leaves out the named colours that would read as unlit", () => {
    for (const dull of ["brown", "grey"]) assert.equal(buildObject("paper_lantern", undefined, dull), buildObject("paper_lantern"), dull);
    for (const lit of ["orange", "blue"]) assert.notDeepEqual(buildObject("paper_lantern", undefined, lit).colors, buildObject("paper_lantern").colors, lit);
});
