import assert from "node:assert/strict";
import test from "node:test";
import { createClock } from "../dist/index.js";

test("it starts on day 1 at 6 o'clock", () => {
    const c = createClock();
    assert.equal(c.day, 1);
    assert.equal(c.hour, 6);
    assert.equal(c.progress, 0.25);
});

test("the hour advances with time and a day ends once, when it wraps", () => {
    const c = createClock({ dayLength: 24, hour: 0 });
    assert.equal(c.update(6), 0);
    assert.equal(c.hour, 6);
    assert.equal(c.update(17), 0);
    assert.equal(c.day, 1);
    assert.equal(c.update(1), 1);
    assert.equal(c.day, 2);
    assert.ok(c.hour < 1e-9);
});

test("a long frame can end more than one day", () => {
    const c = createClock({ dayLength: 24, hour: 0 });
    assert.equal(c.update(50), 2);
    assert.equal(c.day, 3);
    assert.equal(Math.round(c.hour), 2);
});

test("between handles a range inside a day and one that crosses midnight", () => {
    const c = createClock({ dayLength: 24, hour: 7 });
    assert.equal(c.between(6, 12), true);
    assert.equal(c.between(8, 12), false);
    assert.equal(c.between(12, 12), false);
    c.set(1, 23);
    assert.equal(c.between(22, 5), true);
    c.set(1, 3);
    assert.equal(c.between(22, 5), true);
    c.set(1, 12);
    assert.equal(c.between(22, 5), false);
});

test("nextDay and set move the clock directly", () => {
    const c = createClock({ hour: 6 });
    c.update(10);
    c.nextDay();
    assert.equal(c.day, 2);
    assert.equal(c.hour, 6);
    c.nextDay(9);
    assert.equal(c.day, 3);
    assert.equal(c.hour, 9);
    c.set(7, 14);
    assert.equal(c.day, 7);
    assert.equal(c.hour, 14);
});

test("bad values are refused and negative time does not run backwards", () => {
    assert.throws(() => createClock({ dayLength: 0 }), /dayLength/);
    assert.throws(() => createClock({ day: 0 }), /day/);
    assert.throws(() => createClock({ hour: 24 }), /hour/);
    const c = createClock();
    assert.throws(() => c.set(0, 1), /day/);
    assert.throws(() => c.set(1, 25), /hour/);
    assert.throws(() => c.nextDay(24), /hour/);
    c.update(-10);
    assert.equal(c.hour, 6);
});
