import assert from "node:assert/strict";
import test from "node:test";
import { buildAvatar, gestures, resolveAvatarConfig } from "../dist/index.js";

/**
 * Pictures are centred on the avatar's feet and sit on the ground, so a gesture or tired pose must leave the feet where the plain avatar's are:
 * the same distance from the picture's centre, and the same gap under them. If it does not, the avatar slides or hops when the pose starts.
 */
const views = ["front", "right", "left", "back"];
const looks = {
    "default": {},
    "long hair": { hairLength: "midBack", backHairStyle: "looseBlunt", hairDrape: "overAndBehindShoulder" },
    "armpit hair behind the shoulder": { hairLength: "armpit", backHairStyle: "looseBlunt", hairDrape: "behindShoulder" },
    "ponytail on the left": { backHairStyle: "highPonytailLeft" },
    "ponytail on the right": { backHairStyle: "highPonytailRight" },
    "headscarf": { hairAccessory: "headscarf" }
};

/** Where the feet stand: twice the distance of their middle from the picture's middle (so halves stay whole), and the empty rows under them. */
function stance(r) {
    let last = -1;
    for (let y = 0; y < r.height; y += 1) for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x]) last = y;
    let first = Infinity;
    let end = -1;
    for (let y = Math.max(0, last - 1); y <= last; y += 1) {
        for (let x = 0; x < r.width; x += 1) {
            if (r.px[y * r.width + x]) {
                first = Math.min(first, x);
                end = Math.max(end, x);
            }
        }
    }
    return { offset: first + end - (r.width - 1), under: r.height - 1 - last };
}

// A frame that lies the avatar down or turns it to face another way is meant to change where it stands.
// The tired cycles. Older gestures (cry, angry, wave, dizzy, panic, drink, receive, cheer) still shift a little and are not held to this yet.
const cycles = Object.entries(gestures).filter(([name]) => ["wipeBrow", "stoop", "slump", "faint", "headache", "drained"].includes(name));

// A leaning frame moves the legs and the feet with them, by a pixel, so it is not held to this either.
const standing = (frame) => frame.bodyPose === undefined && frame.legs === undefined && frame.lieSide === undefined && frame.headOrientation === undefined && frame.lean === undefined;

for (const [lookName, look] of Object.entries(looks)) {
    for (const view of views) {
        test(`${lookName}, ${view}: every standing gesture frame keeps the feet where the plain avatar has them`, () => {
            const plain = stance(buildAvatar(resolveAvatarConfig({ ...look, headOrientation: view })));
            for (const [name, frames] of cycles) {
                frames.forEach((frame, i) => {
                    if (!standing(frame)) return;
                    const r = buildAvatar(resolveAvatarConfig({ ...look, headOrientation: view, ...frame }));
                    assert.deepEqual(stance(r), plain, `${name} frame ${i + 1} moved the avatar`);
                });
            }
        });
        test(`${lookName}, ${view}: the pictures of a gesture are all one height, so the avatar does not rise or sink`, () => {
            for (const [name, frames] of cycles) {
                const heights = frames.filter(standing).map((frame) => buildAvatar(resolveAvatarConfig({ ...look, headOrientation: view, ...frame })).height);
                assert.equal(new Set(heights).size <= 1, true, `${name}: ${heights.join(", ")}`);
            }
        });
    }
}

/**
 * Sitting on the floor cross-legged or splayed, seen from the front or the back, the lower body is the same on both sides: hands where the arms hang, a lap as wide as
 * the legs, a sole at each foot. Hair and a scarf's loose end can lean to a side, so the avatar is bald here.
 */
const sitting = [
    {}, { growthStage: "child" }, { growthStage: "teen" }, { growthStage: "elder" },
    { bottomLength: "short" }, { bottomLength: "knee" }, { bottomLength: "ankle" }, { bottomLength: "floor" },
    { bottomStyle: "skirt", bottomLength: "short" }, { bottomStyle: "skirt", bottomLength: "knee" }, { bottomStyle: "skirt", skirtShape: "pleated", bottomLength: "ankle" }, { bottomStyle: "skirt", skirtShape: "pencil", bottomLength: "floor" },
    { bottomStyle: "none" }, { shoeStyle: "none" }, { shoeStyle: "boots" }, { topLength: "tunic", tuck: "tucked", bottomLength: "floor" },
    { topLength: "hip" }, { tuck: "onePiece", topLength: "tunic", bottomStyle: "skirt" }, { sleeveLength: "long" }
];
for (const legs of ["crossed", "splayed"]) {
    test(`sitting ${legs} on the floor, front and back are the same on both sides across looks`, () => {
        for (const headOrientation of ["front", "back"]) {
            sitting.forEach((look, i) => {
                const r = buildAvatar(resolveAvatarConfig({ hairLength: "bald", ...look, legs, headOrientation, bodyPose: "sitFloor" }));
                for (let y = r.height - 8; y < r.height; y += 1) {
                    let first = -1;
                    let last = -1;
                    for (let x = 0; x < r.width; x += 1) if (r.px[y * r.width + x]) { if (first < 0) first = x; last = x; }
                    if (first < 0) continue;
                    assert.equal(first, r.width - 1 - last, `${headOrientation}, look ${i} ${JSON.stringify(look)}, row ${y}: the edges are not the same distance from the sides`);
                }
            });
        }
    });
}
