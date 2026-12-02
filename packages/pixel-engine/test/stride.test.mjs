import assert from "node:assert/strict";
import test from "node:test";
import { createMover, createWalker, legPoseOf } from "../dist/index.js";

const body = (x, y, facing = "right", moving = true) => ({ x, y, facing, moving });

test("a character standing still has neutral legs", () => {
    assert.equal(legPoseOf(body(40, 0, "right", false)), "neutral");
});

test("the legs go through the walk in order, a frame every half stride (8 px by default)", () => {
    const poses = [0, 8, 16, 24, 32].map((x) => legPoseOf(body(x, 0)));
    assert.deepEqual(poses, ["contactLeft", "neutral", "contactRight", "neutral", "contactLeft"]);
    assert.equal(legPoseOf(body(7, 0)), "contactLeft");
});

test("it follows the distance, not the axis: walking down counts the same as walking right", () => {
    assert.equal(legPoseOf(body(0, 16, "down")), legPoseOf(body(16, 0, "right")));
});

test("walking left or up counts the distance down, so the cycle runs backwards", () => {
    // Four pixels into the stride is still the first frame going right, and already the last one (feet together) going left.
    assert.equal(legPoseOf(body(4, 0, "right")), "contactLeft");
    assert.equal(legPoseOf(body(4, 0, "left")), "neutral");
    assert.equal(legPoseOf(body(12, 0, "left")), "contactRight");
    assert.equal(legPoseOf(body(28, 0, "left")), "contactLeft");
    assert.equal(legPoseOf(body(0, 12, "up")), "contactRight");
});

test("it works with a negative position and with another stride", () => {
    assert.equal(legPoseOf(body(-8, 0)), "neutral");
    assert.equal(legPoseOf(body(4, 0), 16), "neutral", "a 16 px stride has a frame every 4 px");
});

test("a walker and a mover both fit", () => {
    const walker = createWalker({ x: 2, y: 2 });
    assert.equal(legPoseOf(walker), "neutral", "not moving yet");
    walker.walk("right", () => true);
    walker.update(0.0625);
    assert.notEqual(legPoseOf(walker), "neutral");
    const mover = createMover({ x: 0, y: 0 });
    assert.equal(legPoseOf(mover), "neutral");
});
