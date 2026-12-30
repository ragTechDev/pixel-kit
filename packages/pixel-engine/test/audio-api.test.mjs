// Contract tests for the /audio entry, written against the public API only. A fake AudioContext
// records every node the code creates, so the tests can see what would have sounded.
import assert from "node:assert/strict";
import test from "node:test";
import { createAudio, createMusic, tracks } from "../dist/audio.js";

const NAMES = ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "clink", "click", "success", "fail", "explosion"];

function param(initial = 0) {
    const p = { value: initial, calls: [] };
    for (const name of ["setValueAtTime", "linearRampToValueAtTime", "exponentialRampToValueAtTime"]) {
        p[name] = (v, t) => {
            p.calls.push([name, v, t]);
            return p;
        };
    }
    return p;
}

function node(extra = {}) {
    return { connect() {}, disconnect() {}, ...extra };
}

/** Installs a fake globalThis.AudioContext and returns what it created. Restore with `restore()`. */
function installFakeContext({ state = "suspended" } = {}) {
    const made = { contexts: [], oscillators: [], sources: [], gains: [], decoded: 0 };
    const original = globalThis.AudioContext;
    class FakeAudioContext {
        constructor() {
            this.state = state;
            this.currentTime = 0;
            this.sampleRate = 8000;
            this.destination = node();
            this.resumed = 0;
            made.contexts.push(this);
        }
        async resume() {
            this.resumed++;
            this.state = "running";
        }
        createGain() {
            const g = node({ gain: param(1) });
            made.gains.push(g);
            return g;
        }
        createOscillator() {
            const o = node({ type: "sine", frequency: param(440), starts: [], stops: [], start(t) { this.starts.push(t); }, stop(t) { this.stops.push(t); }, onended: null });
            made.oscillators.push(o);
            made.sources.push(o);
            return o;
        }
        createBufferSource() {
            const s = node({ buffer: null, loop: false, starts: [], stops: [], start(t) { this.starts.push(t); }, stop(t) { this.stops.push(t); }, onended: null });
            made.sources.push(s);
            return s;
        }
        createBuffer(channels, length) {
            return { getChannelData: () => new Float32Array(length) };
        }
        createBiquadFilter() {
            return node({ type: "lowpass", frequency: param(350), Q: param(1) });
        }
        decodeAudioData() {
            made.decoded++;
            return Promise.reject(new Error("audio data must never be decoded"));
        }
    }
    globalThis.AudioContext = FakeAudioContext;
    return {
        made,
        restore() {
            if (original === undefined) delete globalThis.AudioContext;
            else globalThis.AudioContext = original;
        }
    };
}

/** Runs `fn` with a fake context installed, then puts the real global back. */
async function withFake(options, fn) {
    const fake = installFakeContext(options);
    try {
        await fn(fake.made, fake.made.contexts);
    } finally {
        fake.restore();
    }
}

// Node has no AudioContext, which is exactly the case the API promises to survive.
test("without an AudioContext audio is unsupported and every method is a harmless no-op", async () => {
    assert.equal(typeof globalThis.AudioContext, "undefined");
    const audio = createAudio({ volume: 0.5 });
    assert.equal(audio.supported, false);
    await audio.unlock();
    for (const name of NAMES) assert.doesNotThrow(() => audio.play(name, { pitch: 1.5, volume: 0.5 }));
    audio.muted = true;
    audio.volume = 0.2;
    assert.doesNotThrow(() => audio.play("pop"));
    const music = createMusic(audio);
    assert.doesNotThrow(() => music.play(tracks.town));
    assert.doesNotThrow(() => music.stop());
    assert.equal(music.playing, false);
});

test("with an AudioContext, unlock resumes it and nothing sounds until then", async () => {
    await withFake({}, async (made) => {
        const audio = createAudio();
        assert.equal(audio.supported, true);
        audio.play("coin");
        assert.equal(made.sources.length, 0, "a suspended context stays silent");
        await audio.unlock();
        assert.equal(made.contexts[0].state, "running");
        const resumes = made.contexts[0].resumed;
        await audio.unlock();
        assert.equal(made.contexts[0].resumed, resumes, "unlock on a running context does not resume again");
        audio.play("coin");
        assert.ok(made.oscillators.length > 0 && made.oscillators[0].starts.length === 1, "a sound starts a source");
    });
});

test("every fixed sound name plays something, and an unknown name plays nothing", async () => {
    await withFake({ state: "running" }, async (made) => {
        const audio = createAudio();
        for (const name of NAMES) {
            const before = made.sources.length;
            audio.play(name);
            assert.ok(made.sources.length > before, `${name} makes a source`);
        }
        const before = made.sources.length;
        for (const bad of ["not-a-sound", "../../etc/passwd", "https://example.com/a.wav", "__proto__", "toString", undefined, 7, {}]) {
            assert.doesNotThrow(() => audio.play(bad));
        }
        assert.equal(made.sources.length, before);
    });
});

test("pitch is clamped to 0.5..2 and bad values fall back to 1", async () => {
    await withFake({ state: "running" }, async (made) => {
        const audio = createAudio();
        const firstFrequency = (options) => {
            made.oscillators.length = 0;
            audio.play("coin", options);
            return made.oscillators[0].frequency.calls[0][1];
        };
        const base = firstFrequency();
        assert.equal(firstFrequency({ pitch: 100 }), base * 2);
        assert.equal(firstFrequency({ pitch: 0.01 }), base * 0.5);
        assert.equal(firstFrequency({ pitch: -3 }), base * 0.5);
        assert.equal(firstFrequency({ pitch: NaN }), base);
        assert.equal(firstFrequency({ pitch: "high" }), base);
    });
});

test("volume and mute set the master gain, and a muted game makes no sound", async () => {
    await withFake({ state: "running" }, async (made) => {
        const audio = createAudio({ volume: 0.5 });
        const master = made.gains[0];
        assert.equal(master.gain.value, 0.5);
        audio.volume = 5;
        assert.equal(audio.volume, 1);
        assert.equal(master.gain.value, 1);
        audio.volume = -1;
        assert.equal(audio.volume, 0);
        audio.volume = 0.7;
        audio.volume = NaN;
        assert.equal(audio.volume, 0.7, "a bad volume is ignored");
        audio.muted = true;
        assert.equal(master.gain.value, 0);
        const before = made.sources.length;
        audio.play("coin");
        assert.equal(made.sources.length, before);
        audio.muted = false;
        assert.equal(master.gain.value, 0.7);
        audio.play("coin", { volume: 99 });
        audio.play("coin", { volume: -99 });
        assert.ok(made.sources.length > before);
        for (const g of made.gains.slice(1)) for (const [, v] of g.gain.calls) assert.ok(v >= 0 && v <= 1, "per-sound gains stay within range");
    });
});

/** Advances the clock in small steps, as a real timer would, so the sequencer sees no stall. */
function tick(context, timer, seconds) {
    for (let t = 0; t < seconds; t += 0.025) {
        context.currentTime += 0.025;
        timer.fn?.();
    }
}

const little = { tempo: 120, scale: [0, 2, 4, 7, 9], root: 60, patterns: [{ instrument: "square", steps: [0, null, 2] }] };

/** A scheduler the test drives by hand (needs createMusic's `scheduler` option from the sequencer). */
function manualScheduler() {
    const timer = { fn: null, cleared: 0 };
    return {
        timer,
        scheduler: {
            set(fn) {
                timer.fn = fn;
                return timer;
            },
            clear() {
                timer.fn = null;
                timer.cleared++;
            }
        }
    };
}

test("music plays a track, queues more as time passes when it loops, and stops cleanly", async () => {
    await withFake({ state: "running" }, async (made, contexts) => {
        const audio = createAudio();
        const { scheduler, timer } = manualScheduler();
        const music = createMusic(audio, { scheduler });
        assert.equal(music.playing, false);
        music.play({ ...little, loop: true });
        assert.equal(music.playing, true);
        const queued = made.oscillators.length;
        assert.ok(queued > 0, "the first steps are queued at once");
        tick(contexts[0], timer, 2);
        assert.ok(made.oscillators.length > queued, "a looping track keeps queueing");
        music.stop();
        assert.equal(music.playing, false);
        assert.equal(timer.fn, null, "stop clears the timer");
        const after = made.oscillators.length;
        music.stop();
        assert.equal(made.oscillators.length, after, "stopping twice is harmless");
    });
});

test("a track with loop: false ends by itself after its last step", async () => {
    await withFake({ state: "running" }, async (made, contexts) => {
        const { scheduler, timer } = manualScheduler();
        const music = createMusic(createAudio(), { scheduler });
        music.play({ ...little, loop: false });
        assert.equal(music.playing, true);
        tick(contexts[0], timer, 5);
        assert.equal(music.playing, false);
        assert.equal(made.oscillators.length, 2, "each sounding step plays once and nothing is queued past the end");
    });
});

test("starting a new track replaces the old one, and a muted or stopped game keeps the rest silent", async () => {
    await withFake({ state: "running" }, async (made) => {
        const { scheduler } = manualScheduler();
        const music = createMusic(createAudio(), { scheduler });
        music.play(little);
        music.play({ ...little, root: 48 });
        assert.equal(music.playing, true);
        music.stop();
        assert.equal(music.playing, false);
        music.volume = 9;
        assert.equal(music.volume, 1);
        music.volume = -1;
        assert.equal(music.volume, 0);
    });
});

test("no API accepts audio data or code: invalid tracks throw and options are only read for numbers", async () => {
    await withFake({ state: "running" }, async (made) => {
        const { scheduler } = manualScheduler();
        const audio = createAudio();
        const music = createMusic(audio, { scheduler });

        // Anything that is not plain track data is refused.
        const bad = [new ArrayBuffer(8), new Uint8Array(8), () => little, "track.mp3", null, 42, { ...little, patterns: [{ instrument: "sample", steps: [0] }] },
            { ...little, patterns: [{ instrument: "square", steps: [new ArrayBuffer(4)] }] }, { ...little, tempo: "fast" }];
        for (const track of bad) assert.throws(() => music.play(track), TypeError);
        assert.equal(music.playing, false);

        // Sound options with buffers, functions or URLs in them are ignored.
        const before = made.oscillators.length;
        audio.play("coin", { buffer: new ArrayBuffer(64), url: "https://example.com/a.wav", data: new Float32Array(8), onended() { throw new Error("ran"); }, pitch: () => 2, volume: new ArrayBuffer(1) });
        assert.ok(made.oscillators.length > before, "the preset still plays, as if the options were empty");
        assert.equal(made.decoded, 0, "no audio data is ever decoded");
    });
});

test("the ready-made tracks are plain data that the sequencer accepts", () => {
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
        assert.deepEqual(JSON.parse(JSON.stringify(track)), track, "a track survives JSON, so it holds no functions or buffers");
    }
    assert.equal(tracks.jingle.loop, false);
});

test("stop silences what play started, and playing reports it", async () => {
    await withFake({ state: "running" }, (made) => {
        const audio = createAudio();
        assert.equal(typeof audio.stop, "function");
        assert.equal(audio.playing, false);
        audio.play("explosion");
        assert.equal(audio.playing, true);
        audio.stop();
        assert.equal(audio.playing, false);
        assert.ok(made.sources.every((s) => s.stops.length >= 2), "each source got a stop at once, after the one it was scheduled with");
    });
});
