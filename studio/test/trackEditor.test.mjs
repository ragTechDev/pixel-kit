// The track editor's model: what it builds must be a track the engine accepts, its code must be pasteable as written, and an address
// must never give back anything outside the sequencer's limits.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

let editor;
let validateTrack;
let tracks;

const bundle = async (entry) => {
    const out = await build({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
};

before(async () => {
    editor = await bundle("../src/trackEditor.ts");
    ({ validateTrack } = await bundle("../../packages/pixel-engine/src/audio/music.ts"));
    ({ tracks } = await bundle("../../packages/pixel-engine/src/audio/tracks.ts"));
});

const filled = () => {
    let t = editor.blankTrack();
    [0, 2, 4, 2].forEach((d, i) => (t = editor.setStep(t, 0, i * 4, d)));
    return t;
};

test("a blank track and an edited one are accepted by the engine's validator", () => {
    assert.doesNotThrow(() => validateTrack(editor.blankTrack()));
    assert.doesNotThrow(() => validateTrack(filled()));
});

test("setStep and setLength return new tracks and refuse what the scale or pattern cannot hold", () => {
    const t = editor.blankTrack();
    const top = editor.topDegree(t.scale);
    assert.equal(editor.setStep(t, 0, 3, 2).patterns[0].steps[3], 2);
    assert.equal(t.patterns[0].steps[3], null, "the original is not changed");
    for (const bad of [[0, 3, top + 1], [0, 3, -1], [0, 3, 1.5], [0, 16, 1], [0, -1, 1], [4, 0, 1]]) assert.equal(editor.setStep(t, ...bad), t);
    assert.equal(editor.setLength(t, 0, 32).patterns[0].steps.length, 32);
    assert.equal(editor.setLength(filled(), 0, 8).patterns[0].steps.length, 8);
    assert.equal(editor.setLength(t, 0, 20), t);
});

test("every length the editor offers divides the longest, so no editor track has a loop gap", () => {
    for (const a of editor.lengths) for (const b of editor.lengths) {
        let t = editor.blankTrack();
        t = { ...t, patterns: [{ ...t.patterns[0], steps: Array(a).fill(null) }, editor.newPattern("noise", b)] };
        assert.deepEqual(editor.loopGaps(t), []);
    }
    const odd = { patterns: [{ steps: Array(32).fill(null) }, { steps: Array(12).fill(null) }] };
    assert.deepEqual(editor.loopGaps(odd), [1]);
});

test("a shorter scale pulls the degrees back inside two octaves", () => {
    let t = editor.blankTrack();
    t = editor.setStep(t, 0, 0, 9);
    const fitted = editor.fitToScale({ ...t, scale: [0, 2, 4, 7, 9, 11, 12] }, [0, 3, 5, 7]);
    assert.equal(Math.max(...fitted.patterns[0].steps.filter((s) => s !== null)), editor.topDegree([0, 3, 5, 7]));
});

test("the address form round-trips every built-in track and the engine accepts the result", () => {
    for (const [name, track] of Object.entries(tracks)) {
        const t = { loop: true, ...track };
        const back = editor.decodeTrack(editor.encodeTrack(t));
        assert.ok(back, name);
        assert.deepEqual(validateTrack(back), validateTrack(t), name);
    }
});

test("a bad address gives nothing, never a clamped guess", () => {
    const good = editor.encodeTrack(filled());
    assert.ok(editor.decodeTrack(good));
    const head = "110,72,1,0.2";
    const bad = [
        "", null, undefined, "x", "A".repeat(30000),
        good.replace(/^\d+/, "999"), good.replace(/^\d+/, "5"), good.replace(",1,", ",2,"), good.replace("s:", "z:"), good.replace(":50:", ":101:"),
        `${head};s:50:` + Array(300).fill(0).join("."), `${head};s:50:0.1.<script>`, `${head};s:50:0.-1`, `${head};s:50:0.65`,
        head, `${head};s:50`, `${head};s:50:0:extra`, `${head};s:50:`, `${head};`,
        "110,72,1," + Array(25).fill(0).join(".") + ";s:50:0", "110,72,1,0.2.x;s:50:0", "110,72,1,;s:50:0", "110,72,1,0.2,9;s:50:0",
        head + Array(9).fill(";s:50:0").join("")
    ];
    for (const text of bad) assert.equal(editor.decodeTrack(text), undefined, String(text).slice(0, 60));
    assert.ok(editor.decodeTrack(head + Array(8).fill(";s:50:0").join("")), "eight patterns is the most, and is fine");
});

test("the kit entry is pasteable: it parses as a tracks.ts entry and matches the track", () => {
    const track = filled();
    const entry = editor.toKitEntry("My Forest!", track);
    assert.match(entry, /^ {2}my_forest: \{/);
    const parsed = new Function("_", `return ({${entry}}).my_forest;`)(null);
    assert.deepEqual(validateTrack(parsed), validateTrack(track));
    const long = editor.setLength(track, 0, 32);
    assert.deepEqual(validateTrack(new Function("_", `return ({${editor.toKitEntry("x", long)}}).x;`)(null)), validateTrack(long));
});

test("a track that does not loop says so in its code, and a looping one does not mention it", () => {
    assert.match(editor.toKitEntry("a", { ...filled(), loop: false }), /loop: false,/);
    assert.doesNotMatch(editor.toKitEntry("a", filled()), /loop/);
});

test("the standalone code is typed, uses null for rests and plays the track by its name", () => {
    const code = editor.toStandalone("jungle", filled());
    assert.match(code, /import \{ createAudio, createMusic, type Track \} from "@ragtechdev\/pixel-engine\/audio";/);
    assert.match(code, /const jungle: Track = \{/);
    assert.match(code, /music\.play\(jungle\);/);
    assert.match(code, /null/);
    assert.doesNotMatch(code, /\b_\b/);
});

test("a name becomes a valid key", () => {
    assert.equal(editor.trackName("My Forest!"), "my_forest");
    assert.equal(editor.trackName("3 pigs"), "pigs");
    assert.equal(editor.trackName("   "), "mytrack");
    assert.equal(editor.trackName("__proto__"), "proto");
});

test("stepAt follows the sequencer's clock: a sixteenth is 15000 / tempo ms, after a 50 ms start delay, looping or ending", () => {
    const track = { tempo: 120, loop: true, patterns: [{ instrument: "square", steps: Array(32).fill(null) }, { instrument: "noise", steps: Array(16).fill(null) }] };
    const step = 15000 / 120; // 125 ms
    assert.equal(editor.stepAt(track, 0), undefined, "nothing sounds before the first step");
    assert.equal(editor.stepAt(track, editor.startDelayMs - 1), undefined);
    assert.equal(editor.stepAt(track, editor.startDelayMs), 0);
    assert.equal(editor.stepAt(track, editor.startDelayMs + step * 3 + 1), 3);
    assert.equal(editor.stepAt(track, editor.startDelayMs + step * 31 + 1), 31);
    assert.equal(editor.stepAt(track, editor.startDelayMs + step * 32 + 1), 0, "the loop starts over after the longest pattern");
    assert.equal(editor.stepAt({ ...track, loop: false }, editor.startDelayMs + step * 32 + 1), undefined, "a one-shot track ends");
    assert.equal(editor.stepAt({ ...track, loop: false }, editor.startDelayMs + step * 31 + 1), 31);
    assert.equal(editor.stepAt(track, Number.NaN), undefined);
    // Tempo is clamped as the engine clamps it, so a wild value cannot divide by zero.
    assert.equal(editor.stepAt({ ...track, tempo: 0 }, editor.startDelayMs + 50), 0);
});

test("every instrument has its own address code and round-trips", () => {
    for (const instrument of editor.instruments) {
        const track = { ...editor.blankTrack(), patterns: [editor.newPattern(instrument, 8)] };
        assert.equal(editor.decodeTrack(editor.encodeTrack(track))?.patterns[0].instrument, instrument);
    }
    assert.equal(new Set(editor.instruments.map((i) => editor.encodeTrack({ ...editor.blankTrack(), patterns: [editor.newPattern(i, 8)] }).split(";")[1][0])).size, editor.instruments.length);
});

test("older links with s, t and n still open, and only noise and hat are drums", () => {
    assert.equal(editor.decodeTrack("110,72,1,0.2.4;n:20:0._.0._")?.patterns[0].instrument, "noise");
    assert.deepEqual(editor.instruments.filter(editor.isDrum), ["noise", "hat"]);
});
