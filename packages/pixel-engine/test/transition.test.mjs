import assert from "node:assert/strict";
import test from "node:test";
import { createTransition } from "../dist/index.js";

const frame = 1 / 60;

test("it fades out, makes the move while covered, then fades back in", () => {
    const t = createTransition({ out: 0.2, in: 0.2 });
    assert.equal(t.active, false);
    assert.equal(t.alpha, 0);
    let moved = 0;
    let alphaAtMove = -1;
    assert.equal(t.start(() => { moved += 1; alphaAtMove = t.alpha; }), true);
    assert.equal(t.leaving, true);
    let peak = 0;
    for (let i = 0; i < 60; i += 1) {
        t.update(frame);
        peak = Math.max(peak, t.alpha);
        if (moved && t.leaving) assert.fail("still leaving after the move");
    }
    assert.equal(moved, 1, "the move is made once");
    assert.ok(alphaAtMove >= 0.9, "while the screen was covered");
    assert.ok(peak > 0.95);
    assert.equal(t.active, false);
    assert.equal(t.alpha, 0);
});

test("a second start is ignored while one is running", () => {
    const t = createTransition();
    assert.equal(t.start(() => {}), true);
    assert.equal(t.start(() => assert.fail("not run")), false);
});

test("alpha rises while leaving and falls while arriving", () => {
    const t = createTransition({ out: 0.3, in: 0.3 });
    t.start(() => {});
    const out = [];
    for (let i = 0; i < 12; i += 1) { t.update(frame); out.push(t.alpha); }
    assert.ok(out.every((a, i) => i === 0 || a >= out[i - 1]), "rising");
    const back = [];
    for (let i = 0; i < 40; i += 1) { t.update(frame); if (!t.leaving) back.push(t.alpha); }
    assert.ok(back.every((a, i) => i === 0 || a <= back[i - 1]), "falling");
});

test("bad times are refused", () => {
    assert.throws(() => createTransition({ out: 0 }));
    assert.throws(() => createTransition({ in: -1 }));
});
