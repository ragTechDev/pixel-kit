import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { createAudio } from "../dist/audio.js";

const param = () => ({ value: 0, calls: [], setValueAtTime(v) { this.calls.push(["set", v]); }, linearRampToValueAtTime(v, t) { this.calls.push(["lin", v, t]); }, exponentialRampToValueAtTime(v) { this.calls.push(["exp", v]); } });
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
        createBiquadFilter() { const n = node({ frequency: param(), Q: { value: 1 }, type: "lowpass" }); made.filter.push(n); return n; }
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
    for (const n of ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "click"]) {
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

test("pop is a short rising sine", () => {
    const made = install("running");
    createAudio().play("pop");
    const o = made.osc.at(-1);
    assert.equal(o.type, "sine");
    const [from, to] = o.frequency.calls.map((c) => c[1]);
    assert.ok(to > from, "pop rises");
    assert.ok(o.t1 <= 0.1, "pop is done by 0.1 s");
});

test("click is a short falling tone plus a bright noise transient, done by 0.04 s", () => {
    const made = install("running");
    createAudio().play("click");
    assert.equal(made.osc.length, 1);
    const o = made.osc[0];
    const [from, to] = o.frequency.calls.map((c) => c[1]);
    assert.ok(from > to, "the body falls");
    assert.equal(made.noise.length, 1);
    assert.ok(made.noise[0].buffer, "the transient is a noise buffer");
    const f = made.filter[0];
    assert.equal(f.type, "bandpass");
    assert.equal(f.frequency.calls[0][1], 3500);
    assert.equal(f.Q.value, 9);
    for (const s of [o, made.noise[0]]) assert.ok(s.t1 <= 0.04, "done by 0.04 s");
});

test("whoosh is a slow rising bandpassed breath of noise, done by 0.6 s", () => {
    const made = install("running");
    createAudio().play("whoosh");
    assert.equal(made.osc.length, 0, "no tone");
    assert.equal(made.noise.length, 2, "two noise layers");
    assert.equal(made.filter.length, 2);
    for (const f of made.filter) {
        assert.equal(f.type, "bandpass");
        assert.ok(f.Q.value >= 3 && f.Q.value <= 6, "resonant");
        const [a, b] = f.frequency.calls.map((c) => c[1]);
        assert.ok(b > a, "the sweep rises");
    }
    for (const s of made.noise) assert.ok(s.t1 > 0.3 && s.t1 <= 0.6);
    const env = made.gain[1].gain.calls;
    assert.ok(env[1][2] >= 0.08, "a slow attack");
});

test("pitch scales the whoosh filter sweep", () => {
    const made = install("running");
    createAudio().play("whoosh", { pitch: 2 });
    assert.equal(made.filter[0].frequency.calls[0][1], 1000);
});

test("thud is filtered noise and every source has a stop time", () => {
    const made = install("running");
    const a = createAudio();
    for (const n of ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "click"]) a.play(n);
    assert.equal(made.filter.find((f) => f.type === "bandpass").frequency.calls.length, 2);
    for (const s of [...made.osc, ...made.noise]) assert.ok(Number.isFinite(s.t1) && s.t1 > 0);
});
