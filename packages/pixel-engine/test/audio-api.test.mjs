// Contract tests for the /audio entry that do not depend on how the synth or sequencer work inside.
import assert from "node:assert/strict";
import test from "node:test";
import { createAudio, createMusic, tracks } from "../dist/audio.js";

const NAMES = ["whoosh", "pop", "coin", "jump", "hit", "footstep", "click"];

// Node has no AudioContext, which is exactly the case the API promises to survive.
test("without an AudioContext audio is unsupported and every method is a harmless no-op", async () => {
    assert.equal(typeof globalThis.AudioContext, "undefined");
    const audio = createAudio({ volume: 0.5 });
    assert.equal(audio.supported, false);
    await audio.unlock();
    for (const name of NAMES) assert.doesNotThrow(() => audio.play(name, { pitch: 1.5, volume: 0.5 }));
    assert.doesNotThrow(() => audio.play("coin"));
    audio.muted = true;
    audio.volume = 0.2;
    assert.doesNotThrow(() => audio.play("pop"));
});

test("music without an AudioContext does not throw", () => {
    const music = createMusic(createAudio());
    assert.doesNotThrow(() => music.play(tracks.town));
    assert.doesNotThrow(() => music.stop());
    assert.equal(music.playing, false);
});

test("an unknown sound name or out-of-range option never throws", () => {
    const audio = createAudio();
    assert.doesNotThrow(() => audio.play("not-a-sound"));
    assert.doesNotThrow(() => audio.play("coin", { pitch: 100, volume: -3 }));
    assert.doesNotThrow(() => audio.play("coin", { pitch: NaN, volume: NaN }));
});

test("the ready-made tracks are plain data with the documented shape", () => {
    assert.deepEqual(Object.keys(tracks).sort(), ["house", "jingle", "town"]);
    for (const track of Object.values(tracks)) {
        assert.ok(track.tempo > 0);
        assert.ok(Array.isArray(track.scale) && track.scale.length > 0);
        assert.ok(Number.isInteger(track.root));
        assert.ok(track.patterns.length > 0);
        for (const pattern of track.patterns) {
            assert.ok(["square", "triangle", "noise"].includes(pattern.instrument));
            for (const step of pattern.steps) assert.ok(step === null || Number.isInteger(step));
        }
        assert.doesNotThrow(() => JSON.parse(JSON.stringify(track)));
    }
    assert.equal(tracks.jingle.loop, false);
});

test("no API takes audio data: the entry exports only functions that read names and plain options", () => {
    assert.equal(createAudio.length <= 1, true);
    assert.equal(createMusic.length, 1);
    assert.equal(createAudio().play.length <= 2, true);
});
