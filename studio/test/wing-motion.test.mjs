// A chicken's wings on the Animals page: they open from rest, flap, and fold again, and every step is the next pose, never a jump.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

const aliases = { "@ragtechdev/pixel-sprites": fileURLToPath(new URL("../../packages/pixel-sprites/src/index.ts", import.meta.url)) };
let motion;
let sprites;

before(async () => {
    const bundle = await build({
        stdin: {
            contents: `export * from "./src/wingMotion"; export { animalWingPoses, flapCycle, spreadCycle, foldCycle } from "@ragtechdev/pixel-sprites";`,
            resolveDir: fileURLToPath(new URL("..", import.meta.url)),
            loader: "ts"
        },
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        logLevel: "silent",
        plugins: [{ name: "source-aliases", setup(b) { b.onResolve({ filter: /^@ragtechdev\// }, (args) => (aliases[args.path] ? { path: aliases[args.path] } : undefined)); } }]
    });
    motion = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
    sprites = motion;
});

/** How open a wing is, from folded to raised: the poses in the order a wing turns through them. */
const angle = (pose) => ["folded", "hang", "down", "out", "up"].indexOf(pose ?? "folded");

/** Presses the button, and presses it again `after` frames later, then plays on until the wings are at rest again, giving the pose shown at each frame. */
function play(after) {
    const shown = [];
    let m = motion.pressed(motion.resting);
    for (let i = 0; i < 300; i += 1) {
        shown.push(motion.wingPoseOf(m));
        if (i === after) m = motion.pressed(m);
        else m = motion.advance(m);
        if (m.phase === "rest") break;
    }
    shown.push(motion.wingPoseOf(m));
    return { shown, last: m };
}

test("the cycles are the poses in the order a wing turns: opening from rest into a flap, and folding back", () => {
    assert.deepEqual([...sprites.animalWingPoses], ["folded", "hang", "down", "out", "up"]);
    assert.deepEqual([...sprites.spreadCycle], ["hang", "down", "out"]);
    assert.deepEqual([...sprites.flapCycle], ["up", "out", "down", "out"]);
    assert.deepEqual([...sprites.foldCycle], ["down", "hang", "folded"]);
    // One cycle runs into the next without a jump: folded to the first of the opening, the opening into the flap, round the flap, and the end of it into the folding.
    const steps = (list) => list.slice(1).map((pose, i) => Math.abs(angle(pose) - angle(list[i])));
    const whole = ["folded", ...sprites.spreadCycle, ...sprites.flapCycle, sprites.flapCycle[0], "out", ...sprites.foldCycle];
    for (const [i, d] of steps(whole).entries()) assert.equal(d, 1, `from ${whole[i]} to ${whole[i + 1]}`);
});

test("the button opens her wings from rest and flaps them, and pressed again she folds them, one angle at a time, whenever it is pressed", () => {
    // At rest she is as the page has her.
    assert.equal(motion.wingPoseOf(motion.resting), undefined);
    for (let after = 0; after < 24; after += 1) {
        const { shown, last } = play(after);
        assert.equal(last.phase, "rest", `pressed again after ${after} frames her wings are at rest in the end`);
        assert.equal(shown[shown.length - 1], undefined, "and she is as the page has her");
        assert.equal(shown[shown.length - 2], "folded", `${after}: folded before that`);
        // Every step is one angle from the last, from rest to rest: no jump.
        const poses = ["folded", ...shown.slice(0, -1)];
        for (let i = 1; i < poses.length; i += 1) assert.equal(Math.abs(angle(poses[i]) - angle(poses[i - 1])), 1 * (poses[i] === poses[i - 1] ? 0 : 1), `${after}: from ${poses[i - 1]} to ${poses[i]} at frame ${i}`);
        // It starts by opening, loose from her body first.
        assert.equal(shown[0], "hang");
    }
    // Left to open and flap for a while, it opens, then flaps: up, out, down and out.
    const long = play(20).shown;
    assert.deepEqual(long.slice(0, 3), ["hang", "down", "out"], "opening");
    assert.deepEqual(long.slice(3, 7), ["up", "out", "down", "out"], "then a flap");
    assert.ok(long.slice(3).includes("up") && long.slice(3).includes("down"), "both up and down");
    // Pressed while the wings are closing, she opens them again from the start.
    let m = motion.pressed(motion.pressed(motion.resting));
    for (let i = 0; i < 40 && m.phase !== "closing"; i += 1) m = motion.advance(m);
    m = motion.pressed(motion.advance(motion.pressed(motion.resting)));
    assert.equal(m.phase, "closing");
    assert.equal(motion.pressed(m).phase, "opening");
});
