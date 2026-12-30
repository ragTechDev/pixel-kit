import assert from "node:assert/strict";
import test from "node:test";
import { createMusic } from "../dist/audio.js";

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// A tiny AudioContext double that records every node and lets the test move the clock.
function mockContext(state = "running") {
    const ctx = {
        state,
        currentTime: 0,
        sampleRate: 8000,
        nodes: [],
        createGain() {
            const n = node("gain", { gain: param() });
            return n;
        },
        createOscillator() {
            return node("osc", { type: "sine", frequency: param(), detune: param(), wave: null, setPeriodicWave(w) { this.wave = w; } });
        },
        createBiquadFilter() {
            return node("filter", { type: "lowpass", frequency: param() });
        },
        createPeriodicWave(real, imag) {
            return { real, imag };
        },
        createBufferSource() {
            return node("noise", { buffer: null, loop: false });
        },
        createBuffer(_c, length) {
            const data = new Float32Array(length);
            return { getChannelData: () => data };
        },
    };
    function param() {
        return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} };
    }
    function node(kind, props) {
        const n = {
            kind, ...props, started: null, stopped: null, connected: [], disconnected: false, onended: null,
            connect(to) { n.connected.push(to); },
            disconnect() { n.disconnected = true; },
            start(t) { n.started = t; },
            stop(t) { n.stopped = t ?? ctx.currentTime; },
        };
        ctx.nodes.push(n);
        return n;
    }
    return ctx;
}

function setup(state) {
    const ctx = mockContext(state);
    const out = ctx.createGain();
    ctx.nodes.length = 0;
    const audio = { supported: true, context: ctx, output: out };
    let tick = null;
    const scheduler = { set: (fn) => ((tick = fn), 1), clear: () => { tick = null; } };
    const music = createMusic(audio, { scheduler });
    return { ctx, out, audio, music, tick: () => tick?.(), hasTimer: () => tick !== null };
}

const sources = (ctx) => ctx.nodes.filter((n) => n.kind === "osc" || n.kind === "noise");
const track = (extra = {}) => ({
    tempo: 120, scale: [0, 2, 4, 7, 9], root: 60,
    patterns: [{ instrument: "square", steps: [0, null, 2, null] }],
    ...extra,
});

test("schedules notes from the start time, not by accumulating", () => {
    const { ctx, music, tick } = setup();
    music.play(track());
    assert.equal(music.playing, true);
    const stepLen = 60 / 120 / 4;
    // Advance in uneven jumps; step times must still land exactly on t0 + n * stepLen.
    for (const dt of [0.07, 0.013, 0.1, 0.0009, 0.05, 0.09, 0.02, 0.06, 0.04, 0.07, 0.013, 0.1, 0.0009, 0.05, 0.09, 0.02, 0.06, 0.04, 0.08, 0.07, 0.1, 0.03, 0.09]) { ctx.currentTime += dt; tick(); }
    const times = sources(ctx).map((s) => s.started);
    assert.ok(times.length >= 4);
    const t0 = 0.05;
    times.forEach((t) => {
        const n = Math.round((t - t0) / stepLen);
        assert.ok(Math.abs(t - (t0 + n * stepLen)) < 1e-12);
    });
    // Looping: the pattern has two notes per four steps, evenly spaced.
    assert.deepEqual(times.slice(0, 3).map((t) => +(t - t0).toFixed(6)), [0, 0.25, 0.5 + 0]);
});

test("notes use the scale and root", () => {
    const { ctx, music } = setup();
    music.play(track());
    const freqs = sources(ctx).map((s) => s.frequency.value);
    assert.ok(Math.abs(freqs[0] - midiToHz(60)) < 1e-9);
    const hz = (steps, scale = [0, 2, 4]) => {
        const e = setup();
        e.music.play(track({ scale, patterns: [{ instrument: "triangle", steps }] }));
        return sources(e.ctx)[0].frequency.value;
    };
    assert.ok(Math.abs(hz([4]) - midiToHz(60 + 2 + 12)) < 1e-9);
    assert.ok(Math.abs(hz([-1]) - midiToHz(60 + 4 - 12)) < 1e-9);
});

test("a looping track never ends; a one-shot track stops itself", () => {
    const a = setup();
    a.music.play(track());
    for (let i = 0; i < 100; i++) { a.ctx.currentTime += 0.1; a.tick(); }
    assert.equal(a.music.playing, true);

    const b = setup();
    b.music.play(track({ loop: false }));
    for (let i = 0; i < 40; i++) { b.ctx.currentTime += 0.1; b.tick(); }
    assert.equal(b.music.playing, false);
    assert.equal(b.hasTimer(), false);
    assert.equal(sources(b.ctx).length, 2);
});

test("stop halts the timer, stops and disconnects every node", () => {
    const { ctx, music, hasTimer } = setup();
    music.play(track());
    assert.ok(hasTimer());
    music.stop();
    assert.equal(music.playing, false);
    assert.equal(hasTimer(), false);
    for (const n of ctx.nodes) assert.ok(n.disconnected, `${n.kind} disconnected`);
    for (const s of sources(ctx)) assert.notEqual(s.stopped, null);
});

test("nodes are freed when a note ends", () => {
    const { ctx, music } = setup();
    music.play(track());
    const s = sources(ctx)[0];
    s.onended();
    assert.ok(s.disconnected);
});

test("playing a new track replaces the old one", () => {
    const { ctx, music } = setup();
    music.play(track());
    const first = sources(ctx);
    music.play(track());
    assert.ok(first.every((n) => n.disconnected));
    assert.equal(music.playing, true);
});

test("volume is clamped and reaches the bus", () => {
    const { ctx, music } = setup();
    music.volume = 5;
    assert.equal(music.volume, 1);
    music.volume = -1;
    assert.equal(music.volume, 0);
    music.volume = Number.NaN;
    assert.equal(music.volume, 0);
    music.volume = 0.4;
    music.play(track());
    const bus = ctx.nodes.find((n) => n.kind === "gain");
    assert.equal(bus.gain.value, 0.4);
});

test("noise and triangle instruments are supported", () => {
    const { ctx, music } = setup();
    music.play(track({ patterns: [{ instrument: "noise", steps: [0] }, { instrument: "triangle", steps: [1] }] }));
    assert.deepEqual(sources(ctx).map((n) => n.kind).sort(), ["noise", "osc"]);
    assert.equal(sources(ctx).find((n) => n.kind === "osc").type, "triangle");
});

test("every instrument plays and cleans up after itself", () => {
    for (const instrument of ["square", "triangle", "noise", "pulse", "flute", "strings", "piano", "bell", "pluck", "hat"]) {
        const { ctx, music } = setup();
        music.play(track({ loop: false, patterns: [{ instrument, steps: [0] }] }));
        const made = sources(ctx);
        assert.ok(made.length >= 1, instrument);
        assert.ok(made.every((n) => n.started !== null && n.stopped !== null), `${instrument} starts and stops every source`);
        for (const n of made) n.onended();
        assert.ok(ctx.nodes.filter((n) => n.kind !== "gain" || n !== ctx.nodes[0]).every((n) => n.disconnected || n === ctx.nodes[0]), `${instrument} disconnects its nodes`);
    }
});

test("the new voices are built from the expected oscillators", () => {
    const types = (instrument) => {
        const { ctx, music } = setup();
        music.play(track({ patterns: [{ instrument, steps: [0] }] }));
        return sources(ctx).map((n) => n.type ?? n.kind).sort();
    };
    assert.deepEqual(types("pulse"), ["square"]);
    assert.deepEqual(types("strings"), ["sawtooth", "sawtooth"]);
    assert.deepEqual(types("piano"), ["sine", "triangle"]);
    assert.deepEqual(types("bell"), ["sine", "sine"]);
    assert.deepEqual(types("pluck"), ["sawtooth"]);
    assert.deepEqual(types("hat"), ["noise"]);
    assert.deepEqual(types("flute"), ["noise", "sine", "sine"]);
});

test("pulse uses a 25% pulse wave, and the drums ignore pitch", () => {
    const { ctx, music } = setup();
    music.play(track({ patterns: [{ instrument: "pulse", steps: [0] }] }));
    const wave = sources(ctx)[0].wave;
    assert.ok(wave && wave.real.length > 8);
    const a = setup(), b = setup();
    a.music.play(track({ patterns: [{ instrument: "hat", steps: [0] }] }));
    b.music.play(track({ patterns: [{ instrument: "hat", steps: [3] }] }));
    assert.equal(sources(a.ctx).length, sources(b.ctx).length);
});

test("rejects anything outside the fixed set", () => {
    const bad = [
        null, "x", {}, track({ tempo: Number.NaN }), track({ tempo: "120" }), track({ scale: [] }), track({ scale: [0.5] }),
        track({ patterns: [] }), track({ patterns: [{ instrument: "sawtooth", steps: [0] }] }),
        track({ patterns: [{ instrument: "square", steps: [{ buffer: new ArrayBuffer(8) }] }] }),
        track({ patterns: [{ instrument: "square", steps: [() => 0] }] }),
        track({ patterns: [{ instrument: "square", steps: [] }] }),
        track({ patterns: [{ instrument: "square", steps: [1.5] }] }),
        track({ loop: "yes" }), track({ root: Number.POSITIVE_INFINITY }),
    ];
    for (const t of bad) {
        const { ctx, music } = setup();
        assert.throws(() => music.play(t), TypeError);
        assert.equal(music.playing, false);
        assert.equal(ctx.nodes.length, 0);
    }
});

test("clamps tempo, root and volume", () => {
    const fast = setup();
    fast.music.play(track({ tempo: 9999, root: 500, patterns: [{ instrument: "square", steps: [0, 0] }] }));
    fast.ctx.currentTime = 0.06;
    fast.tick();
    const [a, b] = sources(fast.ctx);
    assert.ok(Math.abs(b.started - a.started - 60 / 300 / 4) < 1e-12);
    assert.ok(Math.abs(a.frequency.value - midiToHz(127)) < 1e-9);
    const slow = setup();
    slow.music.play(track({ tempo: 1, patterns: [{ instrument: "square", steps: [0, 0] }] }));
    slow.ctx.currentTime = 0.5;
    slow.tick();
    const [c, d] = sources(slow.ctx);
    assert.ok(Math.abs(d.started - c.started - 60 / 30 / 4) < 1e-12);
});

test("is a no-op when unsupported or locked", () => {
    const locked = setup("suspended");
    locked.music.play(track());
    assert.equal(locked.music.playing, false);
    assert.equal(locked.ctx.nodes.length, 0);

    const music = createMusic({ supported: false, context: null, output: null });
    music.play(track());
    music.stop();
    assert.equal(music.playing, false);
});

test("changing volume while playing updates the live gain", () => {
    const { ctx, music } = setup();
    music.play(track());
    const bus = ctx.nodes.find((n) => n.kind === "gain");
    assert.equal(bus.gain.value, 1);
    music.volume = 0.25;
    assert.equal(bus.gain.value, 0.25);
    music.volume = 9;
    assert.equal(bus.gain.value, 1);
});

test("a stalled timer skips past steps instead of queueing a burst", () => {
    const { ctx, music, tick } = setup();
    music.play(track({ patterns: [{ instrument: "square", steps: [0] }] }));
    const before = sources(ctx).length;
    ctx.currentTime = 30; // the timer did not run for 30 seconds
    tick();
    const late = sources(ctx).slice(before);
    assert.ok(late.length <= 2, `queued ${late.length} notes`);
    const stepLen = 60 / 120 / 4;
    for (const s of late) {
        assert.ok(s.started >= 30);
        const n = Math.round((s.started - 0.05) / stepLen);
        assert.ok(Math.abs(s.started - (0.05 + n * stepLen)) < 1e-9, "still on the original grid");
    }
});
