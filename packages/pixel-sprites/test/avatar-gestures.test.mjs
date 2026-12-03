import assert from "node:assert/strict";
import test from "node:test";
import { armSides, avatarHands, blushes, buildAvatar, expressions, gesturePoses, gestures, resolveAvatarConfig } from "../dist/index.js";

const look = (r) => `${r.width}x${r.height}:${[...r.px].map((p) => r.colors[p]).join(",")}`;
const views = ["front", "right", "left", "back"];

test("every expression, blush and arm gesture changes the picture in every view and builds at every growth stage", () => {
    for (const headOrientation of views) {
        const plain = look(buildAvatar({ headOrientation }));
        for (const expression of Object.keys(expressions).filter((e) => e !== "neutral" && headOrientation !== "back")) assert.notEqual(look(buildAvatar({ headOrientation, expression })), plain, `${headOrientation} ${expression}`);
        for (const armPose of Object.keys(gesturePoses)) {
            for (const growthStage of ["child", "teen", "adult", "elder"]) buildAvatar({ headOrientation, armPose, growthStage });
            assert.notEqual(look(buildAvatar({ headOrientation, armPose })), plain, `${headOrientation} ${armPose}`);
        }
    }
    assert.notEqual(look(buildAvatar({ expression: "smile", blush: "flushed" })), look(buildAvatar({ expression: "smile" })));
    assert.ok(Object.keys(blushes).includes("flushed"));
});

test("a gesture keeps the avatar one size in whatever pose, and the defaults are untouched", () => {
    const sizes = new Set(Object.keys(gesturePoses).map((armPose) => `${buildAvatar({ armPose }).width}x${buildAvatar({ armPose }).height}`));
    assert.equal(sizes.size, 1);
    assert.equal(resolveAvatarConfig({}).armSide, "both");
    assert.equal(resolveAvatarConfig({ armPose: "wave", armSide: "left" }).armSide, "left");
    assert.equal(resolveAvatarConfig({ armPose: "wave", armSide: "both" }).armSide, "right", "a one-arm gesture picks an arm");
    assert.equal(resolveAvatarConfig({ armPose: "cheer", armSide: "left" }).armSide, "both", "a two-arm gesture ignores the side");
    assert.equal(resolveAvatarConfig({ armSide: "left" }).armSide, "both");
    assert.equal(resolveAvatarConfig({ armPose: "bogus" }).armPose, "down");
    assert.deepEqual(Object.keys(armSides), ["both", "right", "left"]);
});

test("a one-arm gesture draws one arm, and a sleeve covers the arm of a top with sleeves", () => {
    assert.notEqual(look(buildAvatar({ armPose: "wave", armSide: "left" })), look(buildAvatar({ armPose: "wave", armSide: "right" })));
    assert.notEqual(look(buildAvatar({ armPose: "raised", sleeveLength: "long" })), look(buildAvatar({ armPose: "raised", sleeveLength: "none" })));
});

test("avatarHands says where the hands are, inside the picture", () => {
    assert.deepEqual(avatarHands({}), {});
    const both = avatarHands({ armPose: "reach" });
    assert.ok(both.left && both.right);
    const one = avatarHands({ armPose: "drink", armSide: "left" });
    assert.ok(one.left && !one.right);
    for (const armPose of Object.keys(gesturePoses)) {
        for (const headOrientation of views) {
            const r = buildAvatar({ armPose, headOrientation });
            for (const h of Object.values(avatarHands({ armPose, headOrientation }))) assert.ok(h.x >= 0 && h.y >= 0 && h.x <= r.width && h.y <= r.height, `${armPose} ${headOrientation}`);
        }
    }
    assert.ok(avatarHands({ armPose: "reach" }).left.x > avatarHands({ armPose: "reach" }).right.x, "the character's left is on the viewer's right from the front");
});

test("the gesture table builds, and each frame is a valid config", () => {
    for (const [name, frames] of Object.entries(gestures)) {
        assert.ok(frames.length >= 2, name);
        for (const frame of frames) buildAvatar(frame);
    }
});

test("every emote draws on the avatar and the picture stays one size whichever it shows", async () => {
    const { emotes, iconIds } = await import("../dist/index.js");
    const names = Object.keys(emotes).filter((e) => e !== "none");
    assert.ok(names.length >= 10);
    for (const headOrientation of views) {
        const plain = look(buildAvatar({ headOrientation }));
        const sizes = new Set();
        for (const emote of names) {
            const r = buildAvatar({ headOrientation, emote });
            sizes.add(`${r.width}x${r.height}`);
            // From behind only the marks above the head show.
            if (headOrientation !== "back" || ["sweatdrop", "anger", "dizzy", "sleepy", "question", "exclamation", "idea", "gloom", "love"].includes(emote)) assert.notEqual(look(r), plain, `${headOrientation} ${emote}`);
        }
        assert.equal(sizes.size, 1, `${headOrientation}: one size`);
    }
    for (const id of ["sweatdrop", "tear", "anger", "eye_flame", "dizzy", "sparkle", "zzz", "question", "exclamation", "idea", "gloom", "love"]) assert.ok(iconIds.includes(id), `${id} is an icon`);
    assert.equal(look(buildAvatar({ emote: "none" })), look(buildAvatar({})));
    assert.equal(resolveAvatarConfig({ emote: "bogus" }).emote, "none");
});

test("from behind, a hand held in front of the body is not seen: carrying, reaching and working show the arm to the elbow and no hand", () => {
    for (const armPose of ["carry", "reach", "work"]) {
        assert.deepEqual(avatarHands({ armPose, headOrientation: "back" }), {}, `${armPose}: no hand to find from behind`);
        for (const headOrientation of ["front", "left", "right"]) {
            assert.ok(Object.keys(avatarHands({ armPose, headOrientation })).length > 0, `${armPose} from the ${headOrientation} still has hands`);
        }
        const back = buildAvatar({ armPose, headOrientation: "back" });
        const down = buildAvatar({ armPose: "down", headOrientation: "back" });
        assert.ok(back.height >= down.height, `${armPose}: the picture is not smaller`);
    }
    // Gestures that are seen from behind, such as raising an arm, keep their hands.
    assert.ok(Object.keys(avatarHands({ armPose: "raised", headOrientation: "back" })).length > 0);
});
