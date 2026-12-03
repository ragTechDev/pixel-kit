import assert from "node:assert/strict";
import test from "node:test";
import { stepToward } from "../dist/index.js";

test("a step goes across first, then up or down, and never past the goal", () => {
    let at = { x: 0, y: 0 };
    const goal = { x: 5, y: -3 };
    const facings = new Set();
    for (let i = 0; i < 20; i += 1) {
        const next = stepToward(at, goal, 2);
        if (next.arrived) break;
        facings.add(next.facing);
        at = { x: next.x, y: next.y };
        assert.ok(at.x <= 5 && at.y >= -3, "not past the goal");
    }
    assert.ok(Math.abs(at.x - goal.x) <= 1 && Math.abs(at.y - goal.y) <= 1, "ends within the tolerance");
    assert.deepEqual([...facings], ["right", "up"]);
});

test("it says it has arrived within the tolerance, and then stays put and keeps its facing", () => {
    const step = stepToward({ x: 10, y: 10 }, { x: 10.5, y: 9.6 }, 5, "left");
    assert.equal(step.arrived, true);
    assert.deepEqual([step.x, step.y, step.facing], [10, 10, "left"]);
    assert.equal(stepToward({ x: 0, y: 0 }, { x: 3, y: 0 }, 5, "down", 4).arrived, true, "a wider tolerance");
});

test("a negative distance does not walk backwards", () => {
    assert.deepEqual(stepToward({ x: 0, y: 0 }, { x: 8, y: 0 }, -3), { x: 0, y: 0, facing: "right", arrived: false });
});
