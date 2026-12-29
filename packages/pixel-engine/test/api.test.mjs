import assert from "node:assert/strict";
import test from "node:test";
import * as core from "../dist/index.js";
import * as dom from "../dist/dom.js";
import * as react from "../dist/react.js";
import * as audio from "../dist/audio.js";

// The published surface. Adding or removing an export should be a deliberate change to this list.
test("the core entry exports exactly the documented API", () => {
    assert.deepEqual(Object.keys(core).sort(), [
        "TARGET_HEIGHT", "actions", "cameraOrigin", "createCamera", "createCarry", "createClock", "createDialogue", "createGame", "createInput", "createLoop",
        "createMover", "createPopups", "createScenes", "createToss", "createTransition", "createWalker", "createWanderer", "directions", "fitWindow", "isAction", "isOpen",
        "isWalkable", "legPoseOf", "neighbor", "overlaps", "stepToward"
    ]);
});

test("the dom and react entries export exactly the documented API", () => {
    assert.deepEqual(Object.keys(dom).sort(), ["attachCross", "attachHoldButton", "attachKeyboard", "attachStick", "crossDirection", "defaultKeymap", "start", "stickDirection"]);
    assert.deepEqual(Object.keys(react).sort(), ["GameView", "useGame"]);
});

test("the audio entry exports exactly the documented API", () => {
    assert.deepEqual(Object.keys(audio).sort(), ["createAudio", "createMusic", "tracks"]);
});
