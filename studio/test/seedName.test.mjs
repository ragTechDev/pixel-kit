// A seed name must always mean the same seed, however it is typed, and a suggested name must be one the generator can take back.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

let names;
let gen;
let editor;
const bundle = async (entry) => {
    const out = await build({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
    return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
};
before(async () => {
    names = await bundle("../src/seedName.ts");
    gen = await bundle("../src/trackGenerator.ts");
    editor = await bundle("../src/trackEditor.ts");
});

test("a name gives one seed: the 32-bit FNV-1a hash, so the mapping is fixed and checkable", () => {
    // Published FNV-1a test vectors for the 32-bit hash.
    assert.equal(names.seedFromName("a"), 0xe40c292c);
    assert.equal(names.seedFromName("foobar"), 0xbf9cf968);
    assert.equal(names.seedFromName("amber-fox-lantern"), names.seedFromName("amber-fox-lantern"));
});

test("however a name is typed, it is the same name", () => {
    const seed = names.seedFromName("amber-fox-lantern");
    for (const text of ["Amber Fox Lantern", "  amber--fox--lantern  ", "AMBER_FOX.LANTERN!", "amber-fox-lantern-", "-amber-fox-lantern"]) assert.equal(names.seedFromName(text), seed, text);
    assert.notEqual(names.seedFromName("amber fox lantern 2"), seed);
    assert.equal(names.cleanName("Amber Fox!"), "amber-fox");
});

test("a name with no letters or digits has no seed, and a long one is cut", () => {
    for (const text of ["", "   ", "---", "!!!", "🎵"]) assert.equal(names.seedFromName(text), undefined, JSON.stringify(text));
    assert.equal(names.cleanName("a".repeat(100)).length, 40);
    assert.equal(names.cleanName(`${"a".repeat(39)} b`), "a".repeat(39), "a cut never leaves a trailing hyphen");
    assert.equal(names.seedFromName("a".repeat(100)), names.seedFromName("a".repeat(40)));
});

test("every seed is a whole number the generator takes", () => {
    for (const text of ["x", "hello world", "amber-fox-lantern", "123"]) {
        const seed = names.seedFromName(text);
        assert.ok(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32);
        assert.deepEqual(gen.generateTrack({ feel: "sad", style: "ambient", parts: gen.defaultParts, seed }), gen.generateTrack({ feel: "sad", style: "ambient", parts: gen.defaultParts, seed }));
    }
});

test("a suggested name is three lower-case words, and cleaning it changes nothing, so typing it back gives the same track", () => {
    const next = gen.random(7);
    for (let i = 0; i < 300; i++) {
        const name = names.randomName(next);
        assert.match(name, /^[a-z]+-[a-z]+-[a-z]+$/);
        assert.equal(names.cleanName(name), name);
        assert.ok(name.length <= 40);
        assert.equal(names.seedFromName(name), names.seedFromName(name.toUpperCase().replace(/-/g, " ")));
    }
});

test("the word lists are clean: lower-case letters, no repeats, and room for many names", () => {
    for (const [kind, list] of Object.entries(names.nameWords)) {
        assert.equal(new Set(list).size, list.length, `${kind} has no repeats`);
        assert.ok(list.every((w) => /^[a-z]+$/.test(w)), kind);
    }
    const total = Object.values(names.nameWords).reduce((n, l) => n * l.length, 1);
    assert.ok(total > 100000, `${total} names`);
});

test("different suggested names give different seeds (no collisions among thousands)", () => {
    const next = gen.random(11);
    const seen = new Map();
    for (let i = 0; i < 5000; i++) {
        const name = names.randomName(next);
        const seed = names.seedFromName(name);
        if (seen.has(seed)) assert.equal(seen.get(seed), name, "a seed collision between two different names");
        seen.set(seed, name);
    }
    assert.ok(seen.size > 4500);
});

const query = (text) => new URLSearchParams(text);
const parts = (lead, arp, bass, drums) => ({ lead, arp, bass, drums });

test("a made track's link is short and readable, and reads back to the same choices", () => {
    const made = { name: "pearl-zebra-bridge", feel: "sad", style: "ambient", parts: parts(true, false, true, true) };
    const text = names.shareQuery(made);
    assert.equal(text, "seed=pearl-zebra-bridge&feel=sad&style=ambient&parts=lbd");
    assert.deepEqual(names.madeFromQuery(query(text)), made);
    assert.deepEqual(names.madeFromQuery(query("seed=Pearl%20Zebra%20Bridge&feel=sad&style=ambient&parts=lbd")), made, "a name is cleaned as it is read");
});

test("opening a name link makes exactly the track the name made", () => {
    const made = { name: "pearl-zebra-bridge", feel: "tense", style: "boss", parts: parts(true, true, true, true) };
    const start = names.startFromQuery(query(names.shareQuery(made)));
    assert.deepEqual(start.made, made);
    assert.deepEqual(start.track, names.trackFromMade(made));
    assert.deepEqual(start.track, gen.generateTrack({ feel: "tense", style: "boss", parts: made.parts, seed: names.seedFromName("pearl-zebra-bridge") }));
});

test("a link with a whole track opens that track, and wins over a name beside it", () => {
    const track = gen.generateTrack({ feel: "happy", style: "cozy", parts: gen.defaultParts, seed: 5 });
    const whole = `track=${encodeURIComponent(editor.encodeTrack(track))}`;
    assert.equal(editor.encodeTrack(names.startFromQuery(query(whole)).track), editor.encodeTrack(track), "the track in the link is the track that comes back");
    assert.equal(names.startFromQuery(query(whole)).made, undefined);
    const both = names.startFromQuery(query(`${whole}&seed=a&feel=sad&style=boss&parts=l`));
    assert.equal(both.made, undefined);
    assert.equal(both.track.tempo, track.tempo);
});

test("a link that is not exactly right opens nothing, never a guess", () => {
    for (const text of [
        "", "seed=a", "seed=a&feel=happy&style=boss", "seed=a&feel=happy&style=boss&parts=", "seed=a&feel=happy&style=boss&parts=x", "seed=a&feel=happy&style=boss&parts=ll",
        "seed=a&feel=happy&style=boss&parts=lbdal", "seed=a&feel=nope&style=boss&parts=l", "seed=a&feel=happy&style=nope&parts=l", "seed=!!!&feel=happy&style=boss&parts=l",
        "seed=a&feel=constructor&style=boss&parts=l", "seed=a&feel=happy&style=__proto__&parts=l", "track=zzz", "track=999,72,1,0;s:50:0"
    ]) assert.equal(names.startFromQuery(query(text)), undefined, text);
});

test("shorten cuts the middle, keeps both ends and the length, and leaves a short text alone", () => {
    assert.equal(editor.shorten("short", 80), "short");
    const long = "a".repeat(40) + "MIDDLE" + "b".repeat(200) + "END";
    const cut = editor.shorten(long, 80);
    assert.equal(cut.length, 80);
    assert.ok(cut.startsWith("aaaa") && cut.endsWith("bEND") && cut.includes("…"));
    assert.equal(editor.shorten("x".repeat(80), 80).length, 80);
    assert.equal(editor.shorten("x".repeat(81), 80).length, 80);
});

test("chosen instruments are kept in the link, and a link without them is unchanged", () => {
    const base = { name: "pearl-zebra-bridge", feel: "sad", style: "ambient", parts: parts(true, true, true, true) };
    assert.equal(names.shareQuery(base), "seed=pearl-zebra-bridge&feel=sad&style=ambient&parts=labd");
    const voiced = { ...base, voices: { lead: "flute", drums: "hat" } };
    const text = names.shareQuery(voiced);
    assert.equal(text, "seed=pearl-zebra-bridge&feel=sad&style=ambient&parts=labd&voices=flute.square.triangle.hat");
    assert.deepEqual(names.madeFromQuery(new URLSearchParams(text)), voiced);
    assert.equal(names.madeFromQuery(new URLSearchParams("seed=a&feel=sad&style=ambient&parts=l&voices=flute.square.triangle")), undefined);
    assert.equal(names.madeFromQuery(new URLSearchParams("seed=a&feel=sad&style=ambient&parts=l&voices=flute.square.triangle.flute")), undefined);
    assert.equal(names.madeFromQuery(new URLSearchParams("seed=a&feel=sad&style=ambient&parts=l&voices=constructor.square.triangle.noise")), undefined);
});
