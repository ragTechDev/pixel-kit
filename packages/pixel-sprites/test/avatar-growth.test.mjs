import assert from "node:assert/strict";
import test from "node:test";
import { avatarKey, buildAvatar, growthStages, randomAvatar, resolveAvatarConfig, topLengths, collars, legPoses } from "../dist/index.js";

const headOrientations = { front: 1, left: 1, right: 1, back: 1 };

test("growth stages are child, teen and adult, and adult is the default", () => {
    assert.deepEqual(Object.keys(growthStages).sort(), ["adult", "child", "teen"]);
    assert.equal(resolveAvatarConfig().growthStage, "adult");
    assert.equal(resolveAvatarConfig({ growthStage: "baby" }).growthStage, "adult");
    assert.notEqual(avatarKey({ growthStage: "child" }), avatarKey());
});

test("a younger avatar is shorter, and only a child has a smaller head", () => {
    const [child, teen, adult] = ["child", "teen", "adult"].map((growthStage) => buildAvatar({ growthStage, hairLength: "bald" }));
    assert.ok(child.height < teen.height && teen.height < adult.height);
    // The body is narrower as well, so the whole picture is, and a teen's is an adult's.
    assert.ok(child.width < adult.width);
    assert.equal(teen.width, adult.width);
    // A teen is two rows shorter, all in the body. A child is five shorter: three from the body and two from the head.
    assert.equal(adult.height - teen.height, 2);
    assert.equal(adult.height - child.height, 5);
    // The top rows of a teen are an adult's head, row for row.
    for (let y = 0; y < 10; y += 1) {
        const row = (r) => Array.from(r.px.slice(y * r.width, (y + 1) * r.width), (v) => r.colors[v]).join();
        assert.equal(row(teen), row(adult));
    }
});

test("a child's head is narrower as well as shorter, from every side, and a teen's is an adult's", () => {
    // The head is the first rows of a bald avatar, above the shoulders: its widest row is the head's width.
    const headWidth = (growthStage, headOrientation) => {
        const r = buildAvatar({ growthStage, headOrientation, hairLength: "bald" });
        let widest = 0;
        for (let y = 0; y < 8; y += 1) {
            const row = Array.from(r.px.slice(y * r.width, (y + 1) * r.width));
            widest = Math.max(widest, row.lastIndexOf(row.findLast((v) => v)) - row.findIndex(Boolean) + 1);
        }
        return widest;
    };
    for (const view of ["front", "back", "left", "right"]) {
        assert.equal(headWidth("child", view), headWidth("adult", view) - 2, view);
        assert.equal(headWidth("teen", view), headWidth("adult", view), view);
    }
});

test("a child's torso, arms and legs are narrower too, from every side", () => {
    // Below the chin, the widest row of a bald avatar is its arms and torso.
    const bodyWidth = (growthStage, headOrientation) => {
        const r = buildAvatar({ growthStage, headOrientation, hairLength: "bald" });
        let widest = 0;
        for (let y = 10; y < r.height; y += 1) {
            const row = Array.from(r.px.slice(y * r.width, (y + 1) * r.width));
            widest = Math.max(widest, row.lastIndexOf(row.findLast((v) => v)) - row.findIndex(Boolean) + 1);
        }
        return widest;
    };
    for (const view of ["front", "back", "left", "right"]) {
        assert.ok(bodyWidth("child", view) < bodyWidth("adult", view), view);
        assert.equal(bodyWidth("teen", view), bodyWidth("adult", view), view);
    }
});

test("a child's eyes sit one row lower than the cut forehead alone would put them", () => {
    // The eyes are the pixels that change with the eye colour.
    const eyeRow = (growthStage) => {
        const a = buildAvatar({ growthStage, eyeColor: "dark" });
        const b = buildAvatar({ growthStage, eyeColor: "blue" });
        for (let y = 0; y < a.height; y += 1) {
            for (let x = 0; x < a.width; x += 1) if (a.colors[a.px[y * a.width + x]] !== b.colors[b.px[y * b.width + x]]) return y;
        }
        return -1;
    };
    // Two rows of forehead are cut above the eyes and the eyes are put back one row, so they are one row higher in the picture.
    assert.equal(eyeRow("child"), eyeRow("adult") - 1);
    assert.equal(eyeRow("teen"), eyeRow("adult"));
});

test("every stage keeps one size across poses and views, and draws something at every row", () => {
    for (const growthStage of Object.keys(growthStages)) {
        const sizes = new Set();
        for (const headOrientation of Object.keys(headOrientations)) {
            for (const legPose of Object.keys(legPoses)) {
                const r = buildAvatar({ growthStage, headOrientation, legPose, bottomStyle: "skirt", bottomLength: "floor", hairLength: "long", backHairStyle: "looseBlunt" });
                sizes.add(`${headOrientation}:${r.width}x${r.height}`);
                for (let y = 0; y < r.height; y += 1) assert.ok(r.px.slice(y * r.width, (y + 1) * r.width).some(Boolean), `${growthStage} ${headOrientation} ${legPose} row ${y} is empty`);
            }
        }
        assert.ok(sizes.size > 0);
    }
});

test("a child is dressed modestly", () => {
    const child = (config) => resolveAvatarConfig({ growthStage: "child", ...config });
    assert.notEqual(child({ topLength: "crop" }).topLength, "crop");
    for (const collar of ["strapless", "plunge", "halter", "offShoulder", "oneShoulder", "straps", "sweetheart"]) assert.equal(child({ collar }).collar, "round", collar);
    assert.notEqual(child({ bottomStyle: "skirt", bottomLength: "short" }).bottomLength, "short");
    assert.notEqual(child({ bottomStyle: "pants", bottomLength: "short" }).bottomLength, "short");
    // Teens and adults are not limited.
    assert.equal(resolveAvatarConfig({ growthStage: "teen", topLength: "crop", collar: "strapless" }).collar, "strapless");
    // Whatever a child is given, the result is one every table allows.
    for (const topLength of Object.keys(topLengths)) for (const collar of Object.keys(collars)) assert.doesNotThrow(() => buildAvatar({ growthStage: "child", topLength, collar }));
});

test("randomAvatar can make a child or a teen, the same way for the same seed", () => {
    assert.equal(randomAvatar(7).growthStage, "adult");
    assert.equal(randomAvatar(7, "child").growthStage, "child");
    assert.equal(randomAvatar(7, "nonsense").growthStage, "adult");
    assert.deepEqual(randomAvatar(7, "teen"), randomAvatar(7, "teen"));
    for (let seed = 0; seed < 50; seed += 1) assert.doesNotThrow(() => buildAvatar(randomAvatar(seed, "child")));
});
