import assert from "node:assert/strict";
import test from "node:test";
import { createDialogue } from "../dist/index.js";

const frame = 1 / 60;
const run = (dialogue, seconds) => {
    for (let i = 0; i < Math.round(seconds / frame); i += 1) dialogue.update(frame);
};

test("nothing is open to begin with, and advance does nothing", () => {
    const d = createDialogue();
    assert.equal(d.active, false);
    assert.equal(d.line, undefined);
    assert.equal(d.shown, "");
    assert.equal(d.advance(), "idle");
});

test("an empty list opens nothing", () => {
    const d = createDialogue();
    d.start([]);
    assert.equal(d.active, false);
});

test("text appears letter by letter with the frame's time", () => {
    const d = createDialogue({ speed: 10 });
    d.start([{ text: "Hello there" }]);
    assert.equal(d.shown, "");
    run(d, 0.5);
    assert.equal(d.shown, "Hello");
    assert.equal(d.complete, false);
    run(d, 5);
    assert.equal(d.shown, "Hello there");
    assert.equal(d.complete, true);
});

test("advance completes a line being typed, then moves on, then finishes", () => {
    const d = createDialogue({ speed: 1 });
    d.start([{ speaker: "Nour", text: "One" }, { text: "Two" }]);
    assert.equal(d.advance(), "typed");
    assert.equal(d.shown, "One");
    assert.equal(d.advance(), "next");
    assert.equal(d.line.text, "Two");
    assert.equal(d.shown, "");
    d.advance();
    assert.equal(d.advance(), "done");
    assert.equal(d.active, false);
    assert.equal(d.advance(), "idle");
});

test("a choice appears when the text is complete, can be moved between with wrapping, and its value is kept", () => {
    const d = createDialogue({ speed: Infinity });
    d.start([
        { text: "A keyboard?", choices: [{ label: "Yes", value: "warm" }, { label: "Only if you learn", value: "teach" }] },
        { text: "Thank you." }
    ]);
    assert.equal(d.choice, -1, "nothing is highlighted before the text is shown");
    d.update(frame);
    assert.equal(d.choice, 0);
    d.move(1);
    assert.equal(d.choice, 1);
    d.move(1);
    assert.equal(d.choice, 0, "wraps round");
    d.move(-1);
    assert.equal(d.choice, 1);
    assert.equal(d.advance(), "picked");
    assert.deepEqual(d.picks, ["teach"]);
    assert.equal(d.line.text, "Thank you.");
    assert.equal(d.choice, -1);
    d.update(frame);
    assert.equal(d.advance(), "done");
    assert.deepEqual(d.picks, ["teach"], "picks outlast the conversation");
});

test("a choice on the last line ends the conversation and is still recorded", () => {
    const d = createDialogue({ speed: Infinity });
    d.start([{ text: "Sure?", choices: [{ label: "Yes", value: 1 }] }]);
    d.update(frame);
    assert.equal(d.advance(), "done");
    assert.deepEqual(d.picks, [1]);
});

test("moving does nothing without choices or while typing", () => {
    const d = createDialogue({ speed: 1 });
    d.start([{ text: "Hi", choices: [{ label: "a", value: 0 }, { label: "b", value: 1 }] }]);
    d.move(1);
    d.advance();
    assert.equal(d.choice, 0, "the earlier move did nothing while typing");
});

test("start replaces a conversation and clears the picks; close ends it", () => {
    const d = createDialogue({ speed: Infinity });
    d.start([{ text: "a", choices: [{ label: "x", value: "x" }] }]);
    d.update(frame);
    d.advance();
    d.start([{ text: "b" }]);
    assert.deepEqual(d.picks, []);
    assert.equal(d.line.text, "b");
    d.close();
    assert.equal(d.active, false);
});

test("a bad speed is refused, and a negative dt does not untype", () => {
    assert.throws(() => createDialogue({ speed: 0 }), /speed/);
    const d = createDialogue({ speed: 10 });
    d.start([{ text: "abc" }]);
    run(d, 0.2);
    d.update(-5);
    assert.equal(d.shown, "ab");
});
