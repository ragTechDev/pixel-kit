// The studio's sound system must never crash a page, stay silent until a real gesture and while muted, and play what the world reports.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

let createSoundSystem;

before(async () => {
    const bundle = await build({
        entryPoints: [fileURLToPath(new URL("../src/soundCore.ts", import.meta.url))],
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        logLevel: "silent"
    });
    ({ createSoundSystem } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`));
});

/** A stub of the engine's audio and music, recording what it is asked. */
function stub({ supported = true, unlockFails = false } = {}) {
    const log = { created: 0, unlocked: 0, played: [], music: [] };
    const audio = {
        supported,
        volume: 1,
        muted: false,
        async unlock() {
            log.unlocked += 1;
            if (unlockFails) throw new Error("not allowed");
        },
        play: (name, options) => log.played.push([name, options])
    };
    const music = { playing: false, volume: 1, play: (track) => log.music.push(["play", track]), stop: () => log.music.push(["stop"]) };
    const deps = {
        create() {
            log.created += 1;
            return { audio, music };
        },
        available: () => true
    };
    return { log, deps };
}
const memory = () => {
    const data = new Map();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};

test("nothing is made until it is asked for: not at creation, not when asking whether sound is possible", () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    assert.equal(sound.supported(), true);
    assert.equal(log.created, 0);
});

test("the world is silent before a gesture, then plays footsteps, doors and the season change", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    sound.playEvent("step");
    assert.deepEqual(log.played, [], "silent before a gesture");
    assert.equal(await sound.gesture({ type: "pointerdown" }), true);
    sound.playEvent("step");
    sound.playEvent("door");
    sound.playEvent("season");
    assert.deepEqual(log.played.map(([name]) => name), ["footstep", "thud", "whoosh"]);
    const [, footstep] = log.played[0];
    assert.ok(footstep.pitch >= 0.9 && footstep.pitch <= 1.1 && footstep.volume <= 1);
});

test("a bare modifier key is not a gesture, and a failed unlock does not count as one", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    assert.equal(await sound.gesture({ type: "keydown", key: "Shift" }), false);
    assert.equal(log.unlocked, 0, "a modifier does not even try");
    sound.playEvent("step");
    assert.deepEqual(log.played, []);
    assert.equal(await sound.gesture({ type: "keydown", key: "ArrowUp" }), true);
    const failing = stub({ unlockFails: true });
    const other = createSoundSystem(failing.deps);
    assert.equal(await other.gesture({ type: "pointerdown" }), false);
    other.playEvent("step");
    assert.deepEqual(failing.log.played, [], "still silent, and the page keeps listening for the next gesture");
});

test("muting silences the world, is remembered, and does not stop a preview button", async () => {
    const storage = memory();
    const { log, deps } = stub();
    const sound = createSoundSystem({ ...deps, storage });
    await sound.gesture({ type: "pointerdown" });
    let told = 0;
    sound.subscribe(() => (told += 1));
    sound.setMuted(true);
    assert.equal(told, 1);
    sound.playEvent("door");
    assert.deepEqual(log.played, []);
    await sound.preview("coin", { pitch: 1.5 });
    assert.deepEqual(log.played, [["coin", { pitch: 1.5 }]], "the player asked for it");
    assert.equal(createSoundSystem({ ...deps, storage }).muted(), true, "the choice is kept");
});

test("stopping the music makes no audio and needs no unlock, and playing a track does unlock", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    await sound.previewTrack(undefined);
    assert.equal(log.created, 0);
    assert.equal(log.unlocked, 0);
    const track = { tempo: 100, scale: [0], root: 60, patterns: [] };
    await sound.previewTrack(track);
    assert.equal(log.unlocked, 1);
    assert.deepEqual(log.music, [["play", track]]);
});

test("where the audio cannot be made or is unsupported, every call is a quiet no-op", async () => {
    const broken = createSoundSystem({ create: () => { throw new Error("not implemented"); }, available: () => true });
    assert.equal(await broken.gesture({ type: "pointerdown" }), false);
    broken.playEvent("step");
    await broken.preview("pop");
    await broken.previewTrack({ tempo: 1, scale: [0], root: 60, patterns: [] });
    broken.setVolume(0.5);
    assert.equal(broken.volume(), 1);
    const none = stub({ supported: false });
    const quiet = createSoundSystem(none.deps);
    assert.equal(await quiet.gesture({ type: "pointerdown" }), false);
    await quiet.preview("pop");
    assert.deepEqual(none.log.played, []);
});

test("the front page demo is silent: only Play passes onSound", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (f) => readFileSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url)), "utf8");
    assert.ok(!/onSound/.test(read("pages/Home.tsx")));
    assert.match(read("pages/Play.tsx"), /onSound: playEvent/);
    assert.ok(!/from "react"|pixel-engine\/audio/.test(read("play/game.ts")), "game.ts stays free of React and audio");
});
