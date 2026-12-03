import assert from "node:assert/strict";
import test from "node:test";
import { avatarHands, avatarSeat, bodyPoses, buildAvatar, floorLegs, lieSides, resolveAvatarConfig } from "../dist/index.js";

const look = (r) => `${r.width}x${r.height}:${[...r.px].map((p) => r.colors[p]).join(",")}`;
const views = ["front", "right", "left", "back"];
const stages = ["child", "teen", "adult"];

test("standing is the avatar as it was, and a body pose only keeps the choices that mean something", () => {
    assert.equal(resolveAvatarConfig({}).bodyPose, "stand");
    assert.deepEqual(Object.keys(bodyPoses), ["stand", "sit", "sitFloor", "lie"]);
    assert.deepEqual(Object.keys(floorLegs), ["crossed", "forward"]);
    assert.deepEqual(Object.keys(lieSides), ["left", "right"]);
    assert.equal(resolveAvatarConfig({ bodyPose: "bogus" }).bodyPose, "stand");
    assert.equal(resolveAvatarConfig({ bodyPose: "sit", legs: "forward" }).legs, "crossed", "only sitting on the floor has a way to sit the legs");
    assert.equal(resolveAvatarConfig({ bodyPose: "sitFloor", legs: "forward" }).legs, "forward");
    assert.equal(resolveAvatarConfig({ bodyPose: "sit", lieSide: "left" }).lieSide, "right", "only lying down has a side");
    assert.equal(resolveAvatarConfig({ bodyPose: "lie", lieSide: "left" }).lieSide, "left");
    assert.equal(look(buildAvatar({ bodyPose: "stand" })), look(buildAvatar({})));
});

test("every pose builds in every view and at every growth stage, and differs from standing", () => {
    for (const headOrientation of views)
        for (const growthStage of stages) {
            const standing = look(buildAvatar({ headOrientation, growthStage }));
            for (const bodyPose of ["sit", "sitFloor", "lie"])
                for (const legs of Object.keys(floorLegs))
                    for (const lieSide of Object.keys(lieSides)) {
                        const r = buildAvatar({ headOrientation, growthStage, bodyPose, legs, lieSide });
                        assert.ok(r.width > 0 && r.height > 0);
                        assert.notEqual(look(r), standing, `${headOrientation} ${growthStage} ${bodyPose}`);
                    }
        }
});

test("sitting is lower than standing, and lying is wider than it is tall, head to the chosen side", () => {
    const standing = buildAvatar({});
    assert.ok(buildAvatar({ bodyPose: "sit" }).height < standing.height);
    assert.ok(buildAvatar({ bodyPose: "sitFloor", legs: "forward" }).height < buildAvatar({ bodyPose: "sit" }).height + 1);
    const lying = buildAvatar({ bodyPose: "lie" });
    assert.ok(lying.width > lying.height);
    assert.notEqual(look(buildAvatar({ bodyPose: "lie", lieSide: "left" })), look(buildAvatar({ bodyPose: "lie", lieSide: "right" })));
});

test("every pose works with every look, an emote and a gesture", () => {
    for (const bodyPose of ["sit", "sitFloor", "lie"]) {
        const plain = look(buildAvatar({ bodyPose }));
        assert.notEqual(look(buildAvatar({ bodyPose, emote: "sleepy" })), plain);
        assert.notEqual(look(buildAvatar({ bodyPose, expression: "smile" })), plain);
        assert.notEqual(look(buildAvatar({ bodyPose, armPose: "wave" })), plain);
        buildAvatar({ bodyPose, topStyle: "top", tuck: "onePiece", topLength: "long", bottomStyle: "skirt", bottomLength: "floor", hairAccessory: "headscarf", emote: "tears" });
    }
});

test("avatarSeat says where the avatar rests, inside the picture", () => {
    for (const bodyPose of Object.keys(bodyPoses))
        for (const headOrientation of views) {
            const r = buildAvatar({ bodyPose, headOrientation });
            const seat = avatarSeat({ bodyPose, headOrientation });
            assert.ok(seat.x >= 0 && seat.x <= r.width && seat.y >= 0 && seat.y <= r.height, `${bodyPose} ${headOrientation} ${JSON.stringify(seat)}`);
        }
    const stand = buildAvatar({});
    assert.equal(avatarSeat({}).y, stand.height, "a standing avatar rests on its feet");
    assert.ok(avatarSeat({ bodyPose: "sit" }).y < buildAvatar({ bodyPose: "sit" }).height, "the seat of a sitting avatar is above its feet");
});

test("the hands of a gesture follow the body pose", () => {
    const hands = avatarHands({ armPose: "reach", bodyPose: "lie" });
    const r = buildAvatar({ armPose: "reach", bodyPose: "lie" });
    for (const h of Object.values(hands)) assert.ok(h.x >= 0 && h.x < r.width && h.y >= 0 && h.y < r.height);
    assert.ok(Object.keys(hands).length > 0);
});
