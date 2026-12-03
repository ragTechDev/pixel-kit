import assert from "node:assert/strict";
import test from "node:test";
import { createGame, createInput } from "../dist/index.js";
import { attachCross, attachHoldButton, attachKeyboard, crossDirection, defaultKeymap, start } from "../dist/dom.js";

const key = (type, code, extra = {}) => Object.assign(new Event(type, { cancelable: true }), { code }, extra);

test("the default keymap only maps to real actions", async () => {
    const { isAction } = await import("../dist/index.js");
    for (const [code, action] of Object.entries(defaultKeymap)) assert.ok(isAction(action), `${code} -> ${action}`);
});

test("keys on the target drive the input, and mapped keys do not scroll the page", () => {
    const target = new EventTarget();
    const input = createInput();
    attachKeyboard(target, input);
    const down = key("keydown", "ArrowLeft");
    target.dispatchEvent(down);
    assert.ok(input.isDown("left") && input.wasPressed("left"));
    assert.ok(down.defaultPrevented);
    input.endFrame(); // an update has run while the key was held
    const up = key("keyup", "ArrowLeft");
    target.dispatchEvent(up);
    assert.ok(!input.isDown("left"));
    assert.ok(up.defaultPrevented);
});

test("other keys and browser shortcuts are left alone", () => {
    const target = new EventTarget();
    const input = createInput();
    attachKeyboard(target, input);
    const other = key("keydown", "KeyQ");
    target.dispatchEvent(other);
    assert.ok(!other.defaultPrevented);
    for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
        const shortcut = key("keydown", "KeyA", { [modifier]: true });
        target.dispatchEvent(shortcut);
        assert.ok(!shortcut.defaultPrevented && !input.isDown("left"), modifier);
    }
    const proto = key("keydown", "constructor");
    target.dispatchEvent(proto);
    assert.ok(!proto.defaultPrevented);
});

test("losing focus releases every key, and detaching stops listening", () => {
    const target = new EventTarget();
    const input = createInput();
    const detach = attachKeyboard(target, input);
    target.dispatchEvent(key("keydown", "KeyD"));
    target.dispatchEvent(key("keydown", "Space"));
    assert.ok(input.isDown("right") && input.isDown("a"));
    target.dispatchEvent(new Event("blur"));
    assert.ok(!input.isDown("right") && !input.isDown("a"));
    detach();
    target.dispatchEvent(key("keydown", "KeyD"));
    assert.ok(!input.isDown("right"));
});

test("a custom keymap works, and values that are not actions are ignored", () => {
    const target = new EventTarget();
    const input = createInput();
    attachKeyboard(target, input, { KeyJ: "a", KeyK: "fire" });
    target.dispatchEvent(key("keydown", "KeyJ"));
    const bad = key("keydown", "KeyK");
    target.dispatchEvent(bad);
    assert.ok(input.isDown("a"));
    assert.ok(!bad.defaultPrevented);
});

function fakeCanvas() {
    const ctx = { cleared: [], clearRect(...args) { this.cleared.push(args); }, imageSmoothingEnabled: true };
    return { ctx, canvas: { width: 0, height: 0, style: {}, getContext: (kind) => (kind === "2d" ? ctx : null) } };
}

function fakeFrames() {
    const queue = new Map();
    let next = 1;
    const cancelled = [];
    return {
        queue,
        cancelled,
        requestFrame: (callback) => (queue.set(next, callback), next++),
        cancelFrame: (handle) => (cancelled.push(handle), queue.delete(handle)),
        tick(time) {
            const [handle, callback] = [...queue][0];
            queue.delete(handle);
            callback(time);
        }
    };
}

test("start sizes the canvas in game pixels, scales it without smoothing, and runs the game", () => {
    const { canvas, ctx } = fakeCanvas();
    const frames = fakeFrames();
    let updates = 0;
    let renders = 0;
    const game = createGame({ scene: { update: () => (updates += 1), render: () => (renders += 1) } });
    start(game, canvas, { width: 160, height: 144, scale: 3, ...frames });
    assert.deepEqual([canvas.width, canvas.height, canvas.style.width, canvas.style.height, canvas.style.imageRendering], [160, 144, "480px", "432px", "pixelated"]);
    assert.equal(ctx.imageSmoothingEnabled, false);
    frames.tick(1000);
    assert.deepEqual([updates, renders], [0, 1], "the first frame draws but does not update");
    frames.tick(1000 + 1000 / 60);
    frames.tick(1000 + 2000 / 60);
    assert.deepEqual([updates, renders], [2, 3]);
    assert.equal(ctx.cleared.length, 3);
    assert.deepEqual(ctx.cleared[0], [0, 0, 160, 144]);
});

test("stop cancels the pending frame and nothing runs after it", () => {
    const { canvas } = fakeCanvas();
    const frames = fakeFrames();
    let renders = 0;
    const game = createGame({ scene: { update() {}, render: () => (renders += 1) } });
    const stop = start(game, canvas, { width: 16, height: 16, ...frames });
    frames.tick(0);
    const pending = [...frames.queue.keys()][0];
    stop();
    assert.deepEqual(frames.cancelled, [pending]);
    assert.equal(frames.queue.size, 0);
    assert.equal(renders, 1);
});

test("start refuses a size or scale that would blur or fail", () => {
    const { canvas } = fakeCanvas();
    const game = createGame({ scene: { update() {}, render() {} } });
    const frames = fakeFrames();
    for (const scale of [0, 1.5, -2, NaN]) assert.throws(() => start(game, canvas, { width: 16, height: 16, scale, ...frames }), /scale/, String(scale));
    for (const [width, height] of [[0, 16], [16, 0], [16.5, 16], [NaN, 16]]) {
        assert.throws(() => start(game, canvas, { width, height, ...frames }), /whole numbers/, `${width}x${height}`);
    }
    assert.throws(() => start(game, { ...canvas, getContext: () => null }, { width: 16, height: 16, ...frames }), /2D canvas/);
    assert.equal(frames.queue.size, 0, "nothing was scheduled by a refused start");
});

const pad = () => Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), setPointerCapture() {} });
const pointer = (type, clientX, clientY) => Object.assign(new Event(type, { cancelable: true }), { clientX, clientY, pointerId: 1 });

test("crossDirection reads the arm of a pad and nothing inside the dead zone", () => {
    assert.equal(crossDirection(0, 0, 100), undefined);
    assert.equal(crossDirection(30, 5, 100), "right");
    assert.equal(crossDirection(-30, 5, 100), "left");
    assert.equal(crossDirection(5, -30, 100), "up");
    assert.equal(crossDirection(5, 30, 100), "down");
});

test("a cross holds the arm under the thumb, slides between arms and lets go", () => {
    const element = pad();
    const input = createInput();
    const seen = [];
    const detach = attachCross(element, input, { onChange: (d) => seen.push(d) });
    element.dispatchEvent(pointer("pointerdown", 90, 50));
    assert.ok(input.isDown("right"));
    input.endFrame(); // an update has run: a press shorter than that would still count
    element.dispatchEvent(pointer("pointermove", 50, 10));
    assert.ok(!input.isDown("right") && input.isDown("up"));
    input.endFrame();
    element.dispatchEvent(pointer("pointerup", 50, 10));
    assert.ok(!input.isDown("up"));
    assert.deepEqual(seen, ["right", "up", undefined]);
    element.dispatchEvent(pointer("pointermove", 90, 50)); // not touching: ignored
    assert.ok(!input.isDown("right"));
    element.dispatchEvent(pointer("pointerdown", 10, 50));
    input.endFrame();
    detach();
    assert.ok(!input.isDown("left"));
});

test("a hold button presses its action while it is down", () => {
    const element = pad();
    const input = createInput();
    const seen = [];
    attachHoldButton(element, input, "b", (down) => seen.push(down));
    element.dispatchEvent(pointer("pointerdown", 0, 0));
    assert.ok(input.isDown("b"));
    input.endFrame();
    element.dispatchEvent(pointer("pointercancel", 0, 0));
    assert.ok(!input.isDown("b"));
    assert.deepEqual(seen, [true, false]);
});
