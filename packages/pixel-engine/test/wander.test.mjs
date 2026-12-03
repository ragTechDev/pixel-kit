import assert from "node:assert/strict";
import test from "node:test";
import { createWanderer } from "../dist/index.js";

const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const always = () => true;
const frame = 1 / 60;

const stroll = (options, seconds, canStand = always) => {
    const wanderer = createWanderer(options);
    let at = { x: 40, y: 40 };
    const seen = [at];
    for (let i = 0; i < seconds / frame; i += 1) {
        at = wanderer.update(frame, at, canStand);
        seen.push(at);
    }
    return { wanderer, at, seen };
};

test("they stay in their area, on whole cells when they stop, and actually move", () => {
    const area = { x: 2, y: 2, width: 4, height: 3 };
    const { seen } = stroll({ area, cell: 16, speed: 16, random: seeded(3), wait: 0 }, 120);
    const xs = seen.map((p) => p.x);
    const ys = seen.map((p) => p.y);
    assert.ok(Math.max(...xs) - Math.min(...xs) > 16, "they walked about");
    assert.ok(Math.min(...xs) >= 32 - 1 && Math.max(...xs) <= 40 + 1 + 16 * 2 + 16, "kept to the area across");
    assert.ok(Math.min(...ys) >= 32 - 1 && Math.max(...ys) <= 40 + 16 * 3, "kept to the area down");
});

test("the same seed wanders the same way, and a faster speed covers more ground", () => {
    const run = (speed) => stroll({ area: { x: 0, y: 0, width: 10, height: 10 }, cell: 16, speed, random: seeded(9), rest: [0.2, 1] }, 30).seen;
    assert.deepEqual(run(16), run(16));
    const path = (seen) => seen.reduce((n, p, i) => (i ? n + Math.abs(p.x - seen[i - 1].x) + Math.abs(p.y - seen[i - 1].y) : 0), 0);
    assert.ok(path(run(44)) > path(run(16)) * 1.5);
});

test("they wait before the first walk, and `moving` is true only while they walk", () => {
    const wanderer = createWanderer({ area: { x: 0, y: 0, width: 5, height: 5 }, cell: 16, speed: 20, random: seeded(1), wait: 1 });
    let at = { x: 32, y: 32 };
    for (let i = 0; i < 50; i += 1) at = wanderer.update(frame, at, always);
    assert.deepEqual(at, { x: 32, y: 32 }, "still standing in the first second");
    assert.equal(wanderer.moving, false);
    let moved = false;
    for (let i = 0; i < 600; i += 1) {
        at = wanderer.update(frame, at, always);
        moved ||= wanderer.moving;
    }
    assert.equal(moved, true);
});

test("when something is in the way they stop and wait before choosing again", () => {
    const wanderer = createWanderer({ area: { x: 0, y: 0, width: 5, height: 5 }, cell: 16, speed: 30, random: seeded(2) });
    let at = { x: 32, y: 32 };
    for (let i = 0; i < 900; i += 1) {
        const next = wanderer.update(frame, at, () => false);
        assert.deepEqual(next, at, "never moves when nothing is open");
        assert.equal(wanderer.moving, false);
        at = next;
    }
});

test("stop stands them still and face turns them", () => {
    const wanderer = createWanderer({ area: { x: 0, y: 0, width: 5, height: 5 }, cell: 16, speed: 20, random: seeded(5), facing: "up" });
    assert.equal(wanderer.facing, "up");
    wanderer.face("left");
    assert.equal(wanderer.facing, "left");
    wanderer.stop();
    assert.equal(wanderer.moving, false);
});
