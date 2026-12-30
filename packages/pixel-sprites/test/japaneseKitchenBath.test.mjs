import assert from "node:assert/strict";
import test from "node:test";
import { buildObject, objectColors, objectIds, objectInfo, objectParams, objectRamps, parseHex } from "../dist/index.js";

const items = ["ofuro", "wash_basin", "gas_hob", "rice_cooker", "low_sink", "slipper_rack", "shoe_cabinet"];

/** The colours a picture is painted in, without the empty slot. */
const used = (raster) => new Set(Array.from(new Set(raster.px)).filter((p) => p !== 0).map((p) => raster.colors[p]));
const same = (a, b) => a.width === b.width && a.height === b.height && a.px.every((p, i) => p === b.px[i]) && a.colors.length === b.colors.length && a.colors.every((c, i) => c === b.colors[i]);

test("the Japanese kitchen and bath objects are in the library, sized to their footprint and drawn only in fixed ramps", () => {
    const rampColors = new Set(Object.values(objectRamps).flatMap((r) => Object.values(r)));
    for (const id of items) {
        assert.ok(objectIds.includes(id), id);
        const { width, height, footprint } = objectInfo[id];
        assert.equal(footprint.length, height, id);
        const raster = buildObject(id);
        assert.equal(raster.width, width * 16, id);
        assert.equal(raster.height, height * 16, id);
        assert.ok(raster.px.some((p) => p !== 0), `${id} is empty`);
        for (const color of used(raster)) assert.ok(rampColors.has(color), `${id}: ${color}`);
    }
    assert.deepEqual(objectParams.gas_hob.fire, ["none", "lit"]);
    assert.notDeepEqual(buildObject("gas_hob", undefined, undefined, undefined, undefined, { fire: "lit" }).px, buildObject("gas_hob").px);
});

test("only the ofuro and the rice cooker take a colour", () => {
    assert.deepEqual(items.filter((id) => objectColors[id]), ["ofuro", "rice_cooker"]);
});

test("a custom colour recolours the body as one piece and leaves the water, lid, handle and lamp alone", () => {
    for (const [id, body, keep] of [
        ["ofuro", objectRamps.wood_light, [objectRamps.glass]],
        ["rice_cooker", objectRamps.plastic_white, [objectRamps.steel, objectRamps.cast_iron, objectRamps.flame]]
    ]) {
        const plain = buildObject(id);
        const blue = buildObject(id, undefined, "#2a6f97");
        assert.equal(blue.width, plain.width);
        assert.equal(blue.height, plain.height);
        const before = used(plain);
        const after = used(blue);
        // The body's tones are gone and the colour's own tones are in their place.
        for (const tone of [body.base, body.shadow]) assert.ok(before.has(tone) && !after.has(tone), `${id} body ${tone}`);
        const lower = new Set([...after].map((c) => c.toLowerCase()));
        assert.ok(lower.has("#2a6f97"), `${id} takes the colour as its base`);
        const fresh = [...after].filter((c) => !before.has(c));
        assert.ok(fresh.length >= 3, `${id}: the shading is derived from the colour (${fresh.join(" ")})`);
        // Everything else keeps its tones.
        for (const other of keep) for (const tone of [other.base, other.shadow, other.highlight]) assert.equal(after.has(tone), before.has(tone), `${id} keeps ${tone}`);
    }
});

test("an invalid colour is refused and the item is drawn in its default colours, with no error", () => {
    assert.equal(parseHex("#12"), undefined);
    for (const id of ["ofuro", "rice_cooker"]) {
        const plain = buildObject(id);
        for (const bad of ["#12", "2a6f97", "#2a6f9", "#gggggg", "red; drop", "url(x)", "#2a6f97ff", ""]) {
            assert.ok(same(buildObject(id, undefined, bad), plain), `${id} ${JSON.stringify(bad)}`);
        }
        assert.ok(same(buildObject(id, undefined, "#2A6F97"), buildObject(id, undefined, "#2a6f97")), `${id} hex is case-insensitive`);
    }
    // An item with no colour option ignores a colour, valid or not.
    assert.ok(same(buildObject("shoe_cabinet", undefined, "#2a6f97"), buildObject("shoe_cabinet")));
});

test("every item breaks in its own way when it is damaged", () => {
    for (const id of items) {
        const plain = buildObject(id);
        const half = buildObject(id, undefined, undefined, "half");
        const ruin = buildObject(id, undefined, undefined, "ruin");
        assert.notDeepEqual(half.px, plain.px, `${id} half`);
        assert.notDeepEqual(ruin.px, plain.px, `${id} ruin`);
        assert.notDeepEqual(ruin.px, half.px, `${id} ruin differs from half`);
    }
});

test("the basin and slippers borrow the lemon, red cloth and blue book ramps on purpose", () => {
    const colors = (id) => used(buildObject(id));
    assert.ok(colors("wash_basin").has(objectRamps.fruit_lemon.base));
    for (const tone of [objectRamps.cloth_red.base, objectRamps.book_blue.base]) assert.ok(colors("slipper_rack").has(tone));
});
