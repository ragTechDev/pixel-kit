import assert from "node:assert/strict";
import test from "node:test";
import {
    DEFAULT_LIGHT,
    MIN_ELEVATION,
    avatarShadow,
    buildBuilding,
    buildIcon,
    buildObject,
    buildTent,
    buildAvatar,
    DEFAULT_LIGHT as NW,
    setLight,
    getLight,
    shadeDirectionOf,
    castShadow,
    defineMap,
    mapDrawables,
    normalizeLight,
    quantizeLight,
    randomAvatar,
    shadowVector,
    sunLight,
    townTileset
} from "../dist/index.js";

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
/** A one-pixel-wide post `height` pixels tall. */
const post = (height) => ({ width: 1, height, colors: ["", "#fff"], px: new Uint8Array(height).fill(1) });
const cellsOf = (shadow) => {
    const out = [];
    for (let y = 0; y < shadow.raster.height; y += 1) for (let x = 0; x < shadow.raster.width; x += 1) if (shadow.raster.px[y * shadow.raster.width + x]) out.push([x + shadow.x, y + shadow.y]);
    return out;
};

test("a light is wrapped and kept off the horizon, and the default is the top left the art is drawn in", () => {
    assert.deepEqual(normalizeLight({ azimuth: -90, elevation: 200 }), { azimuth: 270, elevation: 90 });
    assert.equal(normalizeLight({ azimuth: 10, elevation: 0 }).elevation, MIN_ELEVATION);
    assert.deepEqual(DEFAULT_LIGHT, { azimuth: 315, elevation: 45 });
    assert.deepEqual(quantizeLight({ azimuth: 100, elevation: 33 }), { azimuth: 105, elevation: 35 });
});

test("a shadow falls away from the light and is as long as the thing is tall at 45 degrees", () => {
    const fromTopLeft = shadowVector(DEFAULT_LIGHT, 10);
    assert.ok(near(fromTopLeft.x, 7.07, 0.01) && near(fromTopLeft.y, 7.07, 0.01), "down and right");
    const fromEast = shadowVector({ azimuth: 90, elevation: 45 }, 10);
    assert.ok(near(fromEast.x, -10) && near(fromEast.y, 0), "a sun in the east throws it west");
    const fromSouth = shadowVector({ azimuth: 180, elevation: 45 }, 10);
    assert.ok(near(fromSouth.x, 0) && near(fromSouth.y, -10), "a sun in the south throws it north, up the picture");
    // Lower sun, longer shadow; overhead, none; never more than maxLength times the height.
    assert.ok(Math.hypot(...Object.values(shadowVector({ azimuth: 180, elevation: 20 }, 10))) > 10);
    assert.ok(Math.hypot(...Object.values(shadowVector({ azimuth: 180, elevation: 90 }, 10))) < 1e-6);
    assert.ok(Math.hypot(...Object.values(shadowVector({ azimuth: 180, elevation: MIN_ELEVATION }, 10, 2))) <= 20 + 1e-9);
});

test("the sun rises in the east, is highest and due south at midday, and sets in the west", () => {
    assert.equal(sunLight(6).azimuth, 90);
    assert.equal(sunLight(6).elevation, MIN_ELEVATION);
    assert.equal(sunLight(12).azimuth, 180);
    assert.equal(sunLight(12).elevation, 65);
    assert.equal(sunLight(18).azimuth, 270);
    assert.equal(sunLight(23).azimuth, 270, "stays at the horizon after sunset");
    assert.ok(sunLight(9).elevation > sunLight(7).elevation && sunLight(9).elevation < sunLight(12).elevation);
    assert.equal(sunLight(8, { sunrise: 8, sunset: 20 }).azimuth, 90, "the day can be any length");
});

test("a post casts a shadow along the ground, longer for a taller post and a lower light, and nothing for a light overhead", () => {
    const west = { azimuth: 270, elevation: 45 }; // light from the west: the shadow points east
    const short = castShadow(post(8), { light: west });
    const tall = castShadow(post(16), { light: west });
    assert.ok(short && tall);
    assert.ok(tall.raster.width > short.raster.width, "taller, longer");
    assert.ok(short.raster.width >= 8 && short.raster.width <= 10, "about as long as it is tall at 45 degrees");
    assert.ok(short.x >= 0 && cellsOf(short).every(([, y]) => y === 8), "it lies along the ground line, below the post");
    // Overhead the light throws it straight down onto the post's own foot.
    const above = castShadow(post(8), { light: { azimuth: 270, elevation: 90 } });
    assert.equal(above.raster.width, 1);
    // Told it is twice as tall it is twice as long.
    const doubled = castShadow(post(8), { light: west, height: 16 });
    assert.ok(Math.abs(doubled.raster.width - tall.raster.width) <= 1);
    // The light moving to the other side turns the shadow round.
    const east = castShadow(post(8), { light: { azimuth: 90, elevation: 45 } });
    assert.ok(east.x < 0 && short.x >= 0, "west light: to the right; east light: to the left");
});

test("a shadow has no gaps, even a long one from a low light", () => {
    const low = castShadow(post(6), { light: { azimuth: 270, elevation: MIN_ELEVATION } });
    const xs = cellsOf(low).map(([x]) => x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 1) assert.ok(xs[i] - xs[i - 1] <= 1, "no hole along the shadow");
});

test("pixels below the ground line cast nothing, and a picture with nothing above it has no shadow", () => {
    const raster = post(10);
    const shortened = castShadow(raster, { light: DEFAULT_LIGHT, groundY: 4 });
    assert.ok(shortened.raster.width <= 4 + 1);
    assert.equal(castShadow(raster, { light: DEFAULT_LIGHT, groundY: 0 }), undefined);
});

test("a shadow is made once for a picture and a light", () => {
    const raster = post(8);
    assert.strictEqual(castShadow(raster, { light: DEFAULT_LIGHT }), castShadow(raster, { light: { ...DEFAULT_LIGHT } }));
    assert.notStrictEqual(castShadow(raster, { light: DEFAULT_LIGHT }), castShadow(raster, { light: sunLight(9) }));
});

test("a map lit by a light gets a shadow for each thing that stands on it, taller things longer", () => {
    const map = defineMap(townTileset, ["gggggggg", "gggggggg", "gggggggg", "gggggggg"], [{ id: "box", x: 1, y: 2 }, { id: "tree", x: 4, y: 1 }].filter((o) => true));
    const without = mapDrawables(map, "summer");
    assert.equal(without.shadows.length, 0, "no light, no shadows");
    const lit = mapDrawables(map, "summer", undefined, { light: { azimuth: 270, elevation: 40 } });
    assert.equal(lit.shadows.length, lit.standing.length);
    assert.ok(lit.shadows.length >= 2);
    assert.strictEqual(lit, mapDrawables(map, "summer", undefined, { light: { azimuth: 270, elevation: 40 } }), "memoised per light");
    const widest = lit.shadows.reduce((m, s) => Math.max(m, s.raster.width), 0);
    const narrowest = lit.shadows.reduce((m, s) => Math.min(m, s.raster.width), Infinity);
    assert.ok(widest > narrowest, "a taller thing throws a longer shadow");
    const morning = mapDrawables(map, "summer", undefined, { light: sunLight(8) });
    assert.notStrictEqual(morning, lit);
});

test("a character's shadow follows the light and does not include an emote", () => {
    const person = randomAvatar();
    const afternoon = avatarShadow(person, "down", { azimuth: 270, elevation: 35 });
    const morning = avatarShadow(person, "down", { azimuth: 90, elevation: 35 });
    assert.ok(afternoon && morning);
    assert.ok(afternoon.x > morning.x, "west light puts the shadow to the right of where an east light does");
    const withEmote = avatarShadow({ ...person, emote: "idea" }, "down", { azimuth: 270, elevation: 35 });
    assert.equal(withEmote.raster.width, afternoon.raster.width);
});

test("a building casts a longer shadow than a character", () => {
    const light = { azimuth: 270, elevation: 40 };
    const house = castShadow(buildBuilding({}), { light });
    const person = avatarShadow(randomAvatar(), "down", light);
    assert.ok(house.raster.width > person.raster.width);
});

const same = (a, b) => a.width === b.width && a.height === b.height && a.px.every((v, i) => v === b.px[i]) && a.colors.join() === b.colors.join();

test("the light is snapped to one of eight directions for shading", () => {
    const dir = (azimuth) => shadeDirectionOf({ azimuth, elevation: 40 });
    assert.deepEqual(dir(0), { x: 0, y: -1 });
    assert.deepEqual(dir(90), { x: 1, y: 0 });
    assert.deepEqual(dir(200), { x: 0, y: 1 });
    assert.deepEqual(dir(315), { x: -1, y: -1 });
    assert.deepEqual(dir(350), { x: 0, y: -1 });
});

test("setLight changes the shading of objects, buildings, tents, icons and avatars, and putting the default back restores them", () => {
    setLight(NW);
    const before = {
        box: buildObject("box"),
        house: buildBuilding({}),
        tent: buildTent({}),
        icon: buildIcon("heart"),
        person: buildAvatar({})
    };
    try {
        setLight({ azimuth: 135, elevation: 40 }); // from the bottom right: the opposite way
        assert.deepEqual(getLight(), { azimuth: 135, elevation: 40 });
        const after = {
            box: buildObject("box"),
            house: buildBuilding({}),
            tent: buildTent({}),
            icon: buildIcon("heart"),
            person: buildAvatar({})
        };
        for (const name of Object.keys(before)) {
            assert.equal(same(before[name], after[name]), false, `${name} is shaded the other way`);
            // The shape is the same: only which pixels are lit and shaded changed.
            assert.equal(after[name].width, before[name].width);
            assert.equal(after[name].height, before[name].height);
            assert.deepEqual(Array.from(after[name].px, (v) => v === 0), Array.from(before[name].px, (v) => v === 0), `${name} has the same outline`);
        }
        // The same light again gives the picture it made before (memoised); a small move inside the same direction changes nothing.
        const box = buildObject("box");
        setLight({ azimuth: 150, elevation: 20 });
        assert.strictEqual(buildObject("box"), box, "still the same one of eight directions");
    } finally {
        setLight(NW);
    }
    assert.equal(same(before.box, buildObject("box")), true, "the default light gives back the original shading");
    assert.equal(same(before.person, buildAvatar({})), true);
    assert.equal(same(before.house, buildBuilding({})), true);
});

test("a map's drawables are made again in a new light", () => {
    const map = defineMap(townTileset, ["gggg", "gggg"], [{ id: "box", x: 1, y: 0 }]);
    setLight(NW);
    const a = mapDrawables(map, "summer");
    try {
        setLight({ azimuth: 135, elevation: 40 });
        const b = mapDrawables(map, "summer");
        assert.notStrictEqual(a, b);
        assert.equal(same(a.standing[0].raster, b.standing[0].raster), false);
    } finally {
        setLight(NW);
    }
    assert.strictEqual(mapDrawables(map, "summer"), a, "the first light's drawables are still remembered");
});
