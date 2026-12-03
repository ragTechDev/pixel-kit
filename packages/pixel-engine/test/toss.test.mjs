import assert from "node:assert/strict";
import test from "node:test";
import { createToss } from "../dist/index.js";

const frame = 1 / 60;

test("nothing flies to begin with", () => {
    assert.equal(createToss().flight, undefined);
});

test("an item goes from one point to another in an arc and then is gone", () => {
    const toss = createToss({ duration: 1, arc: 10 });
    toss.start("map", { x: 0, y: 40 }, { x: 60, y: 40 });
    assert.deepEqual([toss.flight.x, toss.flight.y, toss.flight.item], [0, 40, "map"]);
    for (let i = 0; i < 30; i += 1) toss.update(frame);
    const mid = toss.flight;
    assert.ok(Math.abs(mid.x - 30) < 2 && mid.y < 32, `at the top of the arc (${mid.x}, ${mid.y})`);
    for (let i = 0; i < 40; i += 1) toss.update(frame);
    assert.equal(toss.flight, undefined);
});

test("it can land on someone who moves", () => {
    const toss = createToss({ duration: 1, arc: 0 });
    const target = { x: 10, y: 0 };
    toss.start("cup", { x: 0, y: 0 }, () => target);
    target.x = 100;
    for (let i = 0; i < 59; i += 1) toss.update(frame);
    assert.ok(toss.flight.x > 90, "follows where they are now");
});

test("a new toss replaces one still flying, and a bad duration is refused", () => {
    const toss = createToss();
    toss.start("a", { x: 0, y: 0 }, { x: 1, y: 1 });
    toss.start("b", { x: 0, y: 0 }, { x: 1, y: 1 });
    assert.equal(toss.flight.item, "b");
    assert.throws(() => createToss({ duration: 0 }));
});
