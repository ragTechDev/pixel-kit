import assert from "node:assert/strict";
import test from "node:test";
import * as library from "../dist/index.js";
import { avatarBlinkCycle, avatarEatCycle, avatarKey, avatarSleepCycle, buildAvatar, defaultAvatarConfig, eyePalettes, randomAvatar, resolveAvatarConfig, skinPalettes } from "../dist/index.js";

const look = (r) => [...r.px].map((p) => r.colors[p]).join(",");
const MOUTH = "#5A2B30";
const TONGUE = "#E2607A";
const BUBBLE = "#CFE9F7";
const count = (r, colour) => [...r.px].filter((p) => r.colors[p] === colour).length;

test("an avatar can close its eyes, open its mouth, put its tongue out and have a snot bubble, from the front and in profile", () => {
    for (const headOrientation of ["front", "right", "left"]) {
        const plain = buildAvatar({ headOrientation });
        const closed = buildAvatar({ headOrientation, eyePose: "closed" });
        const open = buildAvatar({ headOrientation, mouthPose: "open" });
        const tongue = buildAvatar({ headOrientation, tonguePose: "out" });
        assert.notEqual(look(closed), look(plain), `${headOrientation}: closed eyes`);
        assert.equal(count(plain, MOUTH), 0, "no mouth is drawn until it is open");
        assert.ok(count(open, MOUTH) > 0, `${headOrientation}: the open mouth is drawn`);
        // A tongue only comes out of an open mouth, and is its own colour; and the open mouth has a red tongue in it already.
        assert.ok(count(tongue, TONGUE) > 0 && count(tongue, MOUTH) > 0, `${headOrientation}: the tongue comes out of the mouth`);
        assert.ok(count(open, TONGUE) > 0, `${headOrientation}: there is a red tongue in the open mouth`);
        assert.ok(count(tongue, TONGUE) > count(open, TONGUE), `${headOrientation}: out is more tongue than in`);
        const small = buildAvatar({ headOrientation, snot: "small" });
        const large = buildAvatar({ headOrientation, snot: "large" });
        assert.ok(count(small, BUBBLE) > 0 && count(large, BUBBLE) > count(small, BUBBLE), `${headOrientation}: a large bubble is bigger than a small one`);
    }
    // From the front the bubble is at one nostril or the other, and in profile there is one nose.
    assert.notEqual(look(buildAvatar({ snot: "small", snotNostril: "left" })), look(buildAvatar({ snot: "small", snotNostril: "right" })));
    assert.equal(look(buildAvatar({ headOrientation: "right", snot: "small", snotNostril: "left" })), look(buildAvatar({ headOrientation: "right", snot: "small", snotNostril: "right" })));
    // From behind there is no face.
    assert.equal(look(buildAvatar({ headOrientation: "back", eyePose: "closed", mouthPose: "open", snot: "large" })), look(buildAvatar({ headOrientation: "back" })));
});

test("closed eyes are as far apart as open ones, in the outline colour of the skin, not the eyes' colour", () => {
    const skin = skinPalettes.light;
    const eyes = eyePalettes.blue;
    const cols = (r, colour, y) => [...Array(r.width).keys()].filter((x) => r.colors[r.px[y * r.width + x]] === colour);
    const rowOf = (r, colour) => [...Array(r.height).keys()].find((y) => cols(r, colour, y).length > 0);
    const config = { skinTone: "light", eyeColor: "blue", hairLength: "bald" };
    const open = buildAvatar({ ...config });
    const closed = buildAvatar({ ...config, eyePose: "closed" });
    // The eyes' colour is not on the closed face at all, but the skin's outline colour is where the line is.
    assert.ok(count(open, eyes.base) > 0, "open eyes are in the eyes' colour");
    assert.equal(count(closed, eyes.base), 0, "closed eyes are not");
    // The open eyes are at two columns. Each closed eye is a line that contains its open eye's column, so the gap between the two lines is the gap that was between the eyes.
    const y = rowOf(open, eyes.base);
    const openCols = cols(open, eyes.base, y);
    assert.equal(openCols.length, 2);
    // On that same row, in the skin's outline colour, are two lines of two pixels, each holding its open eye's column and reaching outward from the middle,
    // so the gap between them is the gap there was between the open eyes.
    const line = cols(closed, skin.outline, y).filter((x) => x >= openCols[0] - 1 && x <= openCols[1] + 1);
    assert.deepEqual(line, [openCols[0] - 1, openCols[0], openCols[1], openCols[1] + 1]);
    assert.equal(line[2] - line[1], openCols[1] - openCols[0], "the gap between the closed eyes is the gap between the open ones");
});

test("a lowered head still moves down (and forward in profile), but the cycles leave the head where it is and never change the picture size", () => {
    for (const headOrientation of ["front", "right"]) {
        const level = buildAvatar({ headOrientation, eyePose: "closed", snot: "small" });
        const lowered = buildAvatar({ headOrientation, eyePose: "closed", snot: "small", headPose: "lowered" });
        assert.notEqual(look(lowered), look(level), `${headOrientation}: lowered differs`);
        // A lowered head makes room for itself, so it is at least as big.
        assert.ok(lowered.width >= level.width && lowered.height >= level.height, `${headOrientation}: room for the lowered head`);
    }
    // No cycle lowers the head, and every frame of every cycle is the size of the others, for any avatar and any view.
    for (const cycle of [avatarSleepCycle, avatarEatCycle, avatarBlinkCycle]) assert.ok(cycle.every((f) => f.headPose === undefined || f.headPose === "level"));
    for (let seed = 0; seed < 40; seed += 1) {
        const avatar = randomAvatar(seed);
        for (const headOrientation of ["front", "right", "left"]) {
            for (const cycle of [avatarSleepCycle, avatarEatCycle, avatarBlinkCycle]) {
                const sizes = new Set(cycle.map((f) => { const r = buildAvatar({ ...avatar, headOrientation, ...f }); return `${r.width}x${r.height}`; }));
                assert.equal(sizes.size, 1, `seed ${seed} ${headOrientation}: a cycle does not jump`);
            }
        }
    }
    const plain = buildAvatar({});
    assert.deepEqual([plain.width, plain.height], [18, 24]);
});

test("the sleep, drink, eat and blink cycles are frames to spread into an avatar's config", () => {
    // Sleeping: eyes shut and a bubble that swells (small, large, held) and shrinks at one nostril and then the other, the head still.
    assert.equal(avatarSleepCycle.length, 8);
    assert.ok(avatarSleepCycle.every((f) => f.eyePose === "closed"));
    assert.deepEqual(avatarSleepCycle.map((f) => f.snot), ["small", "large", "large", "small", "small", "large", "large", "small"]);
    assert.deepEqual(avatarSleepCycle.map((f) => f.snotNostril), ["left", "left", "left", "left", "right", "right", "right", "right"]);
    // There is no drinking cycle for an avatar: a person does not drink by lapping with the tongue.
    assert.equal(library.avatarDrinkCycle, undefined);
    assert.deepEqual(avatarBlinkCycle.map((f) => f.eyePose), ["open", "closed"]);
    // Eating is an open mouth, then closed, and nothing else: no food or grass is drawn, and the open mouth is dark with its red tongue.
    assert.deepEqual(avatarEatCycle.map((f) => f.mouthPose), ["open", "closed"]);
    const [open, closed] = avatarEatCycle.map((f) => buildAvatar(f));
    assert.ok(count(open, MOUTH) > 0 && count(closed, MOUTH) === 0);
    assert.deepEqual([...open.colors].filter((c) => !buildAvatar({}).colors.includes(c)).sort(), [MOUTH, TONGUE].sort(), "the only new colours are the mouth and its tongue");
    const different = (cycle) => new Set(cycle.map((f) => look(buildAvatar(f)))).size;
    assert.equal(different(avatarSleepCycle), 4, "a small and a large bubble at each nostril");
    assert.equal(different(avatarBlinkCycle), 2);
});

test("the new choices are fixed lists, and an avatar with none of them is the avatar it was", () => {
    const resolved = resolveAvatarConfig({ eyePose: "squint", mouthPose: "wide", tonguePose: "long", snot: "huge", snotNostril: "up", headPose: "tilted" });
    for (const key of ["eyePose", "mouthPose", "tonguePose", "snot", "snotNostril", "headPose"]) assert.equal(resolved[key], defaultAvatarConfig[key], key);
    // Which nostril does not count without a bubble, so equivalent configs share a key.
    assert.equal(avatarKey({ snotNostril: "right" }), avatarKey({}));
    assert.notEqual(avatarKey({ snot: "small", snotNostril: "right" }), avatarKey({ snot: "small" }));
});
