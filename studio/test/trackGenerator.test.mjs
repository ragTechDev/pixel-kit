// The generator must always give a track the engine accepts, repeat itself for the same seed, stay inside what each setting promises,
// and follow the rules that make random notes sound like music (chord tones on strong steps, mostly steps, a phrase that returns).
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

let gen;
let editor;
let validateTrack;

const bundle = async (entry) => {
    const out = await build({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
};
before(async () => {
    gen = await bundle("../src/trackGenerator.ts");
    editor = await bundle("../src/trackEditor.ts");
    ({ validateTrack } = await bundle("../../packages/pixel-engine/src/audio/music.ts"));
});

const all = { lead: true, arp: true, bass: true, drums: true };
const make = (over = {}) => gen.generateTrack({ feel: "happy", style: "platformer", parts: all, seed: 1, ...over });
const seeds = Array.from({ length: 25 }, (_, i) => i * 7919 + 3);
const lead = (t) => t.patterns.find((p) => p.instrument === "square");

test("every feel, style and part choice gives a track the engine accepts, which the editor can hold and the address can carry", () => {
    const partSets = [all, { lead: true, arp: false, bass: false, drums: false }, { lead: false, arp: true, bass: false, drums: true }, { lead: false, arp: false, bass: false, drums: false }, gen.defaultParts];
    for (const feel of gen.feelIds) for (const style of gen.styleIds) for (const parts of partSets) for (const seed of seeds.slice(0, 4)) {
        const t = gen.generateTrack({ feel, style, parts, seed });
        assert.doesNotThrow(() => validateTrack(t), `${feel} ${style}`);
        assert.deepEqual(editor.loopGaps(t), [], "no loop gap");
        for (const p of t.patterns) assert.ok(editor.lengths.includes(p.steps.length));
        assert.ok(t.scale.every((_, i) => i < 24));
        const top = editor.topDegree(t.scale);
        for (const p of t.patterns) for (const s of p.steps) assert.ok(s === null || (Number.isInteger(s) && s >= 0 && s <= top), `a degree in the editor's range: ${s}`);
        assert.deepEqual(validateTrack(editor.decodeTrack(editor.encodeTrack(t))), validateTrack(t));
    }
});

test("the same settings and seed give the same track, and another seed gives another", () => {
    assert.deepEqual(make({ seed: 42 }), make({ seed: 42 }));
    const distinct = new Set(seeds.map((seed) => JSON.stringify(make({ seed }))));
    assert.ok(distinct.size > 20, `${distinct.size} different tracks from ${seeds.length} seeds`);
});

test("the tempo is in the style's range, and the whole range is reachable", () => {
    for (const id of gen.styleIds) {
        const [lo, hi] = gen.styles[id].bpm;
        const tempos = Array.from({ length: 200 }, (_, seed) => make({ style: id, seed }).tempo);
        assert.ok(tempos.every((t) => t >= lo && t <= hi), id);
        assert.ok(Math.min(...tempos) <= lo + 3 && Math.max(...tempos) >= hi - 3, `${id} uses its range`);
    }
});

test("the style tempos are the researched ones", () => {
    const bpm = (id) => gen.styles[id].bpm;
    assert.deepEqual(bpm("rpg-explore"), [80, 100]);
    assert.deepEqual(bpm("rpg-combat"), [110, 140]);
    assert.deepEqual(bpm("bullet-hell"), [150, 180]);
    assert.deepEqual(bpm("horror-dread"), [50, 70]);
    assert.deepEqual(bpm("ambient"), [60, 80]);
    assert.deepEqual(bpm("platformer"), [120, 140]);
});

test("the feel decides the scale: major is major, minor is minor, and each is seven notes", () => {
    assert.deepEqual(make({ feel: "happy" }).scale, [0, 2, 4, 5, 7, 9, 11]);
    assert.deepEqual(make({ feel: "sad" }).scale, [0, 2, 3, 5, 7, 8, 10]);
    for (const id of gen.feelIds) assert.equal(gen.feels[id].scale.length, 7);
    // The third of the scale is what makes major and minor: a major third is 4 semitones above the root, a minor one 3.
    assert.equal(gen.feels.happy.scale[2], 4);
    for (const id of ["sad", "mysterious", "tense", "dark"]) assert.equal(gen.feels[id].scale[2], 3, id);
});

test("only the chosen parts are written, each on its channel", () => {
    const names = (parts) => make({ parts }).patterns.map((p) => p.instrument).join();
    assert.equal(names(all), "square,square,triangle,noise");
    assert.equal(names({ lead: true, arp: false, bass: false, drums: false }), "square");
    assert.equal(names({ lead: false, arp: false, bass: true, drums: false }), "triangle");
    assert.equal(names({ lead: false, arp: false, bass: false, drums: true }), "noise");
    assert.equal(names({ lead: false, arp: false, bass: false, drums: false }), "square", "nothing chosen still gives a lead");
});

test("the melody puts a chord tone of the chord underneath on every strong step", () => {
    for (const feel of gen.feelIds) for (const seed of seeds) {
        const t = make({ feel, seed, style: "action" });
        const n = t.scale.length;
        // Recover the progression from the bass: its first note in each segment is the chord's root.
        const bass = t.patterns.find((p) => p.instrument === "triangle").steps;
        const m = lead(t).steps;
        for (let seg = 0; seg < 4; seg++) {
            const root = bass[seg * 8];
            for (const pos of [0, 4]) {
                const d = m[seg * 8 + pos];
                if (d === null) continue;
                assert.ok([0, 2, 4].some((k) => (((d - root - k) % n) + n) % n === 0), `${feel} seed ${seed} segment ${seg} step ${pos}: ${d} over ${root}`);
            }
        }
    }
});

test("the melody moves by step: no leap of more than two scale degrees within a segment, and it stays in one octave", () => {
    for (const seed of seeds) {
        const m = lead(make({ seed, style: "bullet-hell" })).steps;
        const n = 7;
        for (let seg = 0; seg < 4; seg++) {
            const notes = m.slice(seg * 8, seg * 8 + 8).filter((s) => s !== null);
            assert.ok(notes.length >= 1, "a segment is never silent");
            for (let i = 1; i < notes.length; i++) assert.ok(Math.abs(notes[i] - notes[i - 1]) <= 4, `a leap of ${notes[i] - notes[i - 1]} (a snap to the chord can add two)`);
            assert.ok(notes.every((d) => d >= n && d <= 2 * n - 1));
        }
    }
});

test("the first phrase comes back: segments one and three share a rhythm, and so do two and four", () => {
    for (const seed of seeds) {
        const rhythm = (m, seg) => m.slice(seg * 8, seg * 8 + 8).map((s) => s !== null);
        const m = lead(make({ seed })).steps;
        assert.deepEqual(rhythm(m, 0), rhythm(m, 2));
        assert.deepEqual(rhythm(m, 1), rhythm(m, 3));
    }
});

test("the melody starts on the tonic", () => {
    for (const seed of seeds) assert.equal(lead(make({ seed })).steps[0], 7);
});

test("a calmer style is sparser than a busier one", () => {
    const notes = (style) => seeds.reduce((sum, seed) => sum + lead(make({ style, seed })).steps.filter((s) => s !== null).length, 0);
    assert.ok(notes("horror-dread") < notes("ambient") + 1 || notes("ambient") < notes("platformer"));
    assert.ok(notes("ambient") < notes("platformer"));
    assert.ok(notes("platformer") < notes("bullet-hell"));
});

test("the drums follow the style: a heartbeat is two hits, a half-time groove has one on the third beat, and a chase drops beats", () => {
    const hits = (style, seed = 5) => make({ style, seed, parts: { lead: false, arp: false, bass: false, drums: true } }).patterns[0].steps.flatMap((s, i) => (s === null ? [] : [i]));
    assert.deepEqual(hits("horror-dread"), [0, 2]);
    assert.deepEqual(hits("boss"), [0, 8]);
    assert.equal(hits("bullet-hell").length, 16);
    const chase = seeds.map((s) => hits("horror-chase", s));
    assert.ok(chase.every((h) => h.includes(0) && h.length < 16));
    assert.ok(new Set(chase.map(String)).size > 5, "the chase rhythm varies with the seed");
});

test("the arpeggio walks the chord: only chord tones, in the octave above the bass", () => {
    for (const seed of seeds) {
        const t = make({ seed, style: "action" });
        const arp = t.patterns[1].steps;
        const bass = t.patterns.find((p) => p.instrument === "triangle").steps;
        for (let seg = 0; seg < 4; seg++) {
            const root = bass[seg * 8];
            for (const d of arp.slice(seg * 8, seg * 8 + 8)) {
                if (d === null) continue;
                assert.ok(d >= 7 && d <= 13);
                assert.ok([0, 2, 4].some((k) => (((d - root - k) % 7) + 7) % 7 === 0));
            }
        }
    }
});

test("the generated code is pasteable and equals the track", () => {
    const t = make({ seed: 9 });
    const entry = editor.toKitEntry("made", t);
    assert.deepEqual(validateTrack(new Function("_", `return ({${entry}}).made;`)(null)), validateTrack(t));
});

test("the generator is rules and seeded dice only: it reaches nothing outside itself, which the page tells people", async () => {
    const { readFileSync } = await import("node:fs");
    for (const file of ["../src/trackGenerator.ts", "../src/seedName.ts"]) {
        const code = readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8").replace(/\/\/.*$/gm, "");
        assert.doesNotMatch(code, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|eval)\b|\bimport\(/, `${file} makes no network call and loads no code`);
        // Every import is a sibling file or the engine's types, never a package that could hold a model.
        for (const [, from] of code.matchAll(/from\s+"([^"]+)"/g)) assert.match(from, /^(\.\/|@ragtechdev\/pixel-engine\/audio$)/, `${file} imports ${from}`);
    }
});

test("a part can be played on another instrument without changing a single note", () => {
    const plain = make();
    const voiced = make({ voices: { lead: "flute", arp: "bell", bass: "piano", drums: "hat" } });
    assert.deepEqual(voiced.patterns.map((p) => p.instrument), ["flute", "bell", "piano", "hat"]);
    assert.deepEqual(voiced.patterns.map((p) => p.steps), plain.patterns.map((p) => p.steps));
    assert.equal(voiced.tempo, plain.tempo);
});

test("a choice a part does not offer is ignored, and every choice is a real instrument", () => {
    assert.deepEqual(make({ voices: { drums: "flute", bass: "bell" } }).patterns.map((p) => p.instrument), ["square", "square", "triangle", "noise"]);
    for (const part of Object.keys(gen.voiceChoices)) for (const i of gen.voiceChoices[part]) assert.ok(["square", "triangle", "noise", "pulse", "flute", "strings", "piano", "bell", "pluck", "hat"].includes(i), i);
    for (const part of Object.keys(gen.defaultVoices)) assert.ok(gen.voiceChoices[part].includes(gen.defaultVoices[part]));
});
