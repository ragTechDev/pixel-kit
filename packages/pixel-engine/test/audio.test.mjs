import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { createAudio } from "../dist/audio.js";

const param = () => ({ value: 0, calls: [], setValueAtTime(v) { this.calls.push(["set", v]); }, linearRampToValueAtTime(v) { this.calls.push(["lin", v]); }, exponentialRampToValueAtTime(v) { this.calls.push(["exp", v]); } });
const node = (extra = {}) => ({ connect() {}, start(t) { this.started = true; this.t0 = t; }, stop(t) { this.t1 = t; }, ...extra });

function install(state = "suspended") {
    const made = { osc: [], noise: [], gain: [], filter: [] };
    class Ctx {
        constructor() {
            this.state = state;
            this.currentTime = 0;
            this.sampleRate = 8000;
            this.destination = node();
            this.resumed = 0;
        }
        async resume() { this.resumed++; this.state = "running"; }
        createGain() { const n = node({ gain: param() }); made.gain.push(n); return n; }
        createOscillator() { const n = node({ frequency: param(), type: "sine" }); made.osc.push(n); return n; }
        createBiquadFilter() { const n = node({ frequency: param(), type: "lowpass" }); made.filter.push(n); return n; }
        createBuffer(_c, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
        createBufferSource() { const n = node({ get buffer() { return this._b; }, set buffer(v) { this._b = v; } }); made.noise.push(n); return n; }
    }
    globalThis.AudioContext = Ctx;
    return made;
}

afterEach(() => { delete globalThis.AudioContext; });

test("without an AudioContext it is unsupported and every call is a no-op", async () => {
    const a = createAudio();
    assert.equal(a.supported, false);
    assert.equal(a.context, null);
    assert.equal(a.output, null);
    await a.unlock();
    a.play("coin");
    a.volume = 0.2;
    a.muted = true;
});

test("a constructor that throws counts as unsupported", () => {
    globalThis.AudioContext = class { constructor() { throw new Error("no"); } };
    assert.equal(createAudio().supported, false);
});

test("sounds do nothing until unlock resumes the context", async () => {
    const made = install();
    const a = createAudio();
    assert.equal(a.supported, true);
    a.play("coin");
    assert.equal(made.osc.length, 0);
    await a.unlock();
    assert.equal(a.context.resumed, 1);
    a.play("coin");
    assert.equal(made.osc.length, 2);
    assert.ok(made.osc.every((o) => o.started));
    await a.unlock();
    assert.equal(a.context.resumed, 1);
});

test("every preset plays from one call", async () => {
    const made = install("running");
    const a = createAudio();
    for (const n of ["thud", "pop", "coin", "jump", "hit", "footstep", "click"]) {
        const before = made.gain.length;
        a.play(n);
        assert.ok(made.gain.length > before, n);
    }
    assert.ok(made.noise.length >= 3);
    assert.ok(made.filter.length >= 3);
});

test("an unknown name does nothing and does not throw", () => {
    const made = install("running");
    createAudio().play("nope");
    assert.equal(made.gain.length, 1);
});

test("pitch and volume are clamped; non-finite values fall back", () => {
    const made = install("running");
    const a = createAudio();
    const first = (o) => o.frequency.calls[0][1];
    const peak = () => made.gain.at(-1).gain.calls[1][1];
    a.play("jump", { pitch: 99, volume: 5 });
    assert.equal(first(made.osc.at(-1)), 440);
    assert.equal(peak(), 0.3);
    a.play("jump", { pitch: -3, volume: -1 });
    assert.equal(first(made.osc.at(-1)), 110);
    assert.equal(peak(), 0);
    a.play("jump", { pitch: NaN, volume: Infinity });
    assert.equal(first(made.osc.at(-1)), 220);
    assert.equal(peak(), 0.3);
    a.play("jump", { pitch: "2", volume: "0" });
    assert.equal(first(made.osc.at(-1)), 220);
});

test("master volume and mute", () => {
    install("running");
    const a = createAudio({ volume: 0.5 });
    assert.equal(a.output.gain.value, 0.5);
    a.volume = 7;
    assert.equal(a.volume, 1);
    a.volume = NaN;
    assert.equal(a.volume, 1);
    a.volume = -1;
    assert.equal(a.volume, 0);
    a.volume = 0.4;
    a.muted = true;
    assert.equal(a.output.gain.value, 0);
    a.muted = false;
    assert.equal(a.output.gain.value, 0.4);
    assert.equal(createAudio({ muted: true }).output.gain.value, 0);
});

test("muted audio schedules no sounds", () => {
    const made = install("running");
    const a = createAudio({ muted: true });
    a.play("pop");
    assert.equal(made.osc.length, 0);
});

test("sounds resume after the context is suspended again and unlock runs again", async () => {
    const made = install();
    const a = createAudio();
    await a.unlock();
    a.play("pop");
    assert.equal(made.osc.length, 1);
    a.context.state = "suspended";
    a.play("pop");
    assert.equal(made.osc.length, 1);
    await a.unlock();
    assert.equal(a.context.resumed, 2);
    a.play("pop");
    assert.equal(made.osc.length, 2);
});

test("pop is a short rising sine and click is a noise burst through a highpass with no tone", () => {
    const made = install("running");
    const a = createAudio();
    a.play("pop");
    const o = made.osc.at(-1);
    assert.equal(o.type, "sine");
    const [from, to] = o.frequency.calls.map((c) => c[1]);
    assert.ok(to > from, "pop rises");
    assert.ok(o.t1 <= 0.1, "pop is done by 0.1 s");
    const oscs = made.osc.length;
    a.play("click");
    assert.equal(made.osc.length, oscs, "click creates no oscillator");
    const n = made.noise.at(-1);
    assert.ok(n.buffer && n.t1 <= 0.03 + 1e-9, "click is a noise buffer done by 0.03 s");
    const f = made.filter.at(-1);
    assert.equal(f.type, "highpass");
    assert.ok(f.frequency.calls[0][1] >= 1500 && f.frequency.calls[0][1] <= 2500);
});

test("thud is filtered noise and every source has a stop time", () => {
    const made = install("running");
    const a = createAudio();
    for (const n of ["thud", "pop", "coin", "jump", "hit", "footstep", "click"]) a.play(n);
    assert.equal(made.filter.find((f) => f.type === "bandpass").frequency.calls.length, 2);
    for (const s of [...made.osc, ...made.noise]) assert.ok(Number.isFinite(s.t1) && s.t1 > 0);
});
