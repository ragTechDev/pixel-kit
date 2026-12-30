import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { createAudio } from "../dist/audio.js";

const param = () => ({ value: 0, calls: [], setValueAtTime(v) { this.calls.push(["set", v]); }, linearRampToValueAtTime(v, t) { this.calls.push(["lin", v, t]); }, exponentialRampToValueAtTime(v, t) { this.calls.push(["exp", v, t]); } });
const node = (extra = {}) => ({ connect() {}, start(t) { this.started = true; this.t0 = t; }, stop(t) { this.t1 = t; this.stopCalls = (this.stopCalls || 0) + 1; }, ...extra });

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
    for (const n of ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "clink", "click", "success", "fail", "explosion"]) {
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

test("clink is a fast-decaying 2600 Hz sine plus a noise burst under 6 ms, done by about 0.07 s", () => {
    const made = install("running");
    createAudio().play("clink");
    assert.equal(made.osc.length, 1);
    assert.equal(made.osc[0].type, "sine");
    assert.equal(made.osc[0].frequency.calls[0][1], 2600);
    assert.equal(made.noise.length, 1);
    assert.equal(made.filter.length, 0, "no filter, so no hiss colour");
    const [sine, burst] = made.gain.slice(1);
    assert.ok(burst.gain.calls[2][2] < 0.006, "the burst ends within 6 ms");
    assert.ok(burst.gain.calls[2][2] < sine.gain.calls[2][2], "the noise decays faster than the sine");
    assert.ok(sine.gain.calls[2][2] >= 0.06 && sine.gain.calls[2][2] <= 0.07);
    assert.ok(burst.gain.calls[1][1] < sine.gain.calls[1][1], "the noise is the smaller layer");
    createAudio().play("clink", { pitch: 2 });
    assert.equal(made.osc[1].frequency.calls[0][1], 5200);
});

test("click is a 1050 Hz sine and a 630 Hz sine that starts 11 ms later, done by about 0.07 s", () => {
    const made = install("running");
    createAudio().play("click");
    assert.equal(made.osc.length, 2);
    assert.ok(made.osc.every((o) => o.type === "sine"));
    assert.equal(made.noise.length, 0);
    assert.equal(made.osc[0].frequency.calls[0][1], 1050);
    assert.equal(made.osc[1].frequency.calls[0][1], 630);
    assert.ok(Math.abs(made.osc[1].t0 - made.osc[0].t0 - 0.011) < 1e-9, "the low tone starts 11 ms after the high one");
    for (const o of made.osc) assert.ok(o.t1 <= 0.09 + 1e-9);
    createAudio().play("click", { pitch: 2 });
    assert.equal(made.osc[2].frequency.calls[0][1], 2100);
});

const notes = (made) => made.osc.map((o) => [o.frequency.calls[0][1], o.t0]);
const near = (a, b) => Math.abs(a - b) < 0.01;

test("success is four ascending sine notes with a quieter octave overtone each, done by about 0.75 s", () => {
    const made = install("running");
    createAudio().play("success");
    assert.ok(made.osc.every((o) => o.type === "sine"));
    const main = notes(made).filter((_, i) => i % 2 === 0);
    const over = notes(made).filter((_, i) => i % 2 === 1);
    assert.deepEqual(main.map((n) => n[0]), [523.3, 659.3, 784, 1046.5]);
    main.forEach(([f, t], i) => { assert.ok(near(t, i * 0.13)); assert.ok(near(over[i][0], f * 2)); assert.equal(over[i][1], t); });
    const peaks = made.gain.slice(1).map((g) => g.gain.calls[1][1]);
    peaks.forEach((p, i) => assert.ok(i % 2 === 0 ? p === 0.3 : near(p, 0.09)));
    const end = Math.max(...made.osc.map((o) => o.t1));
    assert.ok(end > 0.6 && end <= 0.8, "done by about 0.75 s");
});

test("fail is three descending sine notes with overtones, slower, done by about 0.8 s", () => {
    const made = install("running");
    createAudio().play("fail");
    assert.ok(made.osc.every((o) => o.type === "sine"));
    const main = notes(made).filter((_, i) => i % 2 === 0);
    assert.deepEqual(main.map((n) => n[0]), [392, 329.6, 261.6]);
    assert.ok(main[1][1] - main[0][1] > 0.13, "slower than success");
    const over = notes(made).filter((_, i) => i % 2 === 1);
    main.forEach(([f], i) => assert.ok(near(over[i][0], f * 2)));
    assert.ok(Math.max(...made.osc.map((o) => o.t1)) <= 0.82);
});

test("explosion is a noise burst, a falling lowpass blast and a falling sine, and its layers cannot clip", () => {
    const made = install("running");
    createAudio().play("explosion");
    assert.equal(made.noise.length, 2);
    assert.equal(made.osc.length, 1);
    assert.equal(made.osc[0].type, "sine");
    const [a, b] = made.osc[0].frequency.calls.map((c) => c[1]);
    assert.ok(a > b, "the rumble falls");
    const low = made.filter.find((f) => f.type === "lowpass");
    const [from, to] = low.frequency.calls.map((c) => c[1]);
    assert.ok(from > to, "the blast darkens");
    const burst = made.gain[1].gain.calls;
    assert.ok(burst[2][2] <= 0.05, "the burst is about 40 ms");
    for (const s of [...made.noise, ...made.osc]) assert.ok(s.t1 <= 0.7);
    const peaks = made.gain.slice(1).map((g) => g.gain.calls[1][1]);
    assert.ok(peaks.reduce((x, y) => x + y, 0) <= 1.5, "the layer peaks sum to at most 1.5");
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
    for (const n of ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "clink", "click", "success", "fail", "explosion"]) a.play(n);
    assert.equal(made.filter.find((f) => f.type === "bandpass").frequency.calls.length, 2);
    for (const s of [...made.osc, ...made.noise]) assert.ok(Number.isFinite(s.t1) && s.t1 > 0);
});

test("stop silences the effects that are still playing and playing says whether any are", () => {
    const made = install("running");
    const a = createAudio();
    assert.equal(a.playing, false);
    a.stop();
    a.play("success");
    assert.equal(a.playing, true);
    const sources = [...made.osc, ...made.noise];
    assert.ok(sources.length > 1);
    a.stop();
    assert.equal(a.playing, false);
    assert.ok(sources.every((s) => s.stopCalls >= 2), "every source was told to stop now");
    // A source that ended by itself lets go without a stop.
    a.play("pop");
    assert.equal(a.playing, true);
    made.osc.at(-1).onended();
    assert.equal(a.playing, false);
});

test("stop and playing are quiet no-ops without an AudioContext", () => {
    const a = createAudio();
    a.stop();
    assert.equal(a.playing, false);
});
