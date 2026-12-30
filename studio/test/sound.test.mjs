// The studio's sound system must never crash a page, stay silent until a real gesture and while muted, and play what the world reports.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { before } from "node:test";
import { build } from "esbuild";

let createSoundSystem;
let soundMap;
let musicFor;
let MUSIC_LEVEL;
let GESTURE_EVENTS;
let primeOutput;
let silentWavUrl;

before(async () => {
    const bundle = await build({
        entryPoints: [fileURLToPath(new URL("../src/soundCore.ts", import.meta.url))],
        bundle: true,
        write: false,
        format: "esm",
        platform: "node",
        logLevel: "silent"
    });
    ({ createSoundSystem, soundMap, musicFor, MUSIC_LEVEL, GESTURE_EVENTS, primeOutput, silentWavUrl } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`));
});

/** A stub of the engine's audio and music, recording what it is asked. */
function stub({ supported = true, unlockFails = false, stuck = false } = {}) {
    const log = { created: 0, unlocked: 0, played: [], music: [] };
    // `stuck` is a browser that accepts the call but leaves the context suspended, as one does without a real user activation.
    const context = { state: "suspended" };
    const audio = {
        supported,
        volume: 1,
        muted: false,
        context,
        async unlock() {
            log.unlocked += 1;
            if (unlockFails) throw new Error("not allowed");
            if (!stuck) context.state = "running";
        },
        play: (name, options) => { log.played.push([name, options]); audio.playing = true; },
        playing: false,
        stop: () => { log.music.push(["effects-stop"]); audio.playing = false; }
    };
    const music = { playing: false, volume: 1, play: (track) => { music.playing = true; log.music.push(["play", track, music.volume]); }, stop: () => { music.playing = false; log.music.push(["stop"]); } };
    const deps = {
        create() {
            log.created += 1;
            return { audio, music };
        },
        available: () => true,
        track: (name) => ({ name })
    };
    return { log, deps, context, music };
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

test("the sound starts off, so the switch never says on while nothing can play", async () => {
    const { deps } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    assert.equal(sound.muted(), true);
    assert.equal(sound.state(), "off");
    await sound.gesture({ type: "pointerdown" });
    assert.equal(sound.state(), "off", "a key does not turn it on");
});

test("turning it on is the gesture: it starts the audio and the world then plays", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    let told = 0;
    sound.subscribe(() => (told += 1));
    await sound.turnOn();
    assert.equal(sound.state(), "on");
    assert.ok(told >= 1);
    assert.equal(log.unlocked, 1);
    assert.deepEqual(log.played.map(([name]) => name), ["click"], "a short click proves it to the player");
    sound.playEvent("step");
    assert.deepEqual(log.played.map(([name]) => name), ["click", "footstep"]);
});

test("left on from an earlier visit, it waits for a key, and a browser that leaves the audio suspended does not count as started", async () => {
    const storage = memory();
    storage.setItem("pixel-kit-muted", "0");
    const { log, deps, context } = stub({ stuck: true });
    const sound = createSoundSystem({ ...deps, storage });
    assert.equal(sound.state(), "waiting");
    assert.equal(await sound.gesture({ type: "pointerdown" }), false, "the context is still suspended");
    sound.playEvent("step");
    assert.deepEqual(log.played, [], "silent, not pretending");
    assert.equal(sound.state(), "waiting");
    context.state = "running";
    assert.equal(await sound.gesture({ type: "keydown", key: "ArrowUp" }), true);
    assert.equal(sound.state(), "on");
    sound.playEvent("step");
    assert.equal(log.played.length, 1);
});

test("a context the browser suspends again is started again by the next gesture", async () => {
    const { log, deps, context } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    await sound.turnOn();
    log.played.length = 0;
    context.state = "suspended";
    sound.playEvent("step");
    assert.deepEqual(log.played, [], "nothing is sent to a suspended context");
    assert.equal(await sound.gesture({ type: "keydown", key: "ArrowUp" }), true);
    assert.equal(log.unlocked, 2);
    sound.playEvent("step");
    assert.equal(log.played.length, 1);
});

test("the world is silent before a gesture, then plays footsteps, doors and the season change", async () => {
    const { log, deps } = stub();
    const storage = memory();
    storage.setItem("pixel-kit-muted", "0");
    const sound = createSoundSystem({ ...deps, storage });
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
    await sound.turnOn();
    log.played.length = 0;
    let told = 0;
    sound.subscribe(() => (told += 1));
    sound.setMuted(true);
    assert.equal(told, 1);
    sound.playEvent("door");
    assert.deepEqual(log.played, []);
    await sound.preview("coin", { pitch: 1.5 });
    assert.deepEqual(log.played, [["coin", { pitch: 1.5 }]], "the player asked for it");
    assert.equal(storage.getItem("pixel-kit-muted"), "1");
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
    assert.deepEqual(log.music, [["play", track, 1]]);
});

test("where the audio cannot be made or is unsupported, every call is a quiet no-op", async () => {
    const broken = createSoundSystem({ create: () => { throw new Error("not implemented"); }, available: () => true });
    assert.equal(await broken.gesture({ type: "pointerdown" }), false);
    broken.playEvent("step");
    await broken.preview("pop");
    await broken.previewTrack({ tempo: 1, scale: [0], root: 60, patterns: [] });
    assert.equal(broken.isPlaying(), false);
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

test("the buttons over a full-screen game sit above its screen in every orientation, so the Sound button can be pressed", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(fileURLToPath(new URL("../src/studio.css", import.meta.url)), "utf8");
    // The rule must not be inside a media query: the screen is positioned, so an unpositioned top bar is painted under it. The old rule lived only in the landscape query.
    const outside = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
    const rule = outside.match(/\.gb-over \.gb-top\s*\{([^}]*)\}/);
    assert.ok(rule, "a .gb-over .gb-top rule outside every media query");
    assert.match(rule[1], /position:\s*absolute/);
    assert.match(rule[1], /z-index:\s*[1-9]/);
});

test("a preview stops what was playing first, so only one sound sounds at a time", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    assert.equal(await sound.preview("coin"), true);
    assert.equal(sound.isPlaying(), true);
    assert.equal(await sound.preview("pop"), true);
    assert.deepEqual(log.music.slice(0, 2).map((m) => m[0]), ["effects-stop", "stop"]);
    assert.deepEqual(log.played.map((p) => p[0]), ["coin", "pop"]);
    // A tune stops the effect too, and an effect stops the tune.
    await sound.previewTrack({ tempo: 100 });
    assert.equal(log.music.at(-1)[0], "play");
    assert.equal(log.music.at(-2)[0], "stop");
    await sound.preview("jump");
    assert.equal(log.music.at(-1)[0], "stop");
});

test("a preview still waiting for the audio gives way to a newer one", async () => {
    const { log, deps } = stub();
    const sound = createSoundSystem(deps);
    const first = sound.preview("coin");
    const second = sound.preview("pop");
    assert.equal(await first, false);
    assert.equal(await second, true);
    assert.deepEqual(log.played.map((p) => p[0]), ["pop"]);
});

test("a preview reports false when the browser leaves the audio suspended", async () => {
    const { log, deps } = stub({ stuck: true });
    const sound = createSoundSystem(deps);
    assert.equal(await sound.preview("coin"), false);
    assert.equal(log.played.length, 0);
});

test("turning the sound on plays one short click, and only when the audio runs", async () => {
    const ok = stub();
    const on = createSoundSystem({ ...ok.deps, storage: memory() });
    await on.turnOn();
    assert.equal(on.state(), "on");
    assert.deepEqual(ok.log.played.map((p) => p[0]), ["click"]);
    const stuck = stub({ stuck: true });
    const waiting = createSoundSystem({ ...stuck.deps, storage: memory() });
    await waiting.turnOn();
    assert.equal(waiting.state(), "waiting");
    assert.equal(stuck.log.played.length, 0);
});

test("the switch says waiting again when the browser suspends a running context", async () => {
    const { deps, context } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    await sound.turnOn();
    assert.equal(sound.state(), "on");
    context.state = "suspended";
    assert.equal(sound.state(), "waiting");
});

const ENGINE_SOUNDS = ["whoosh", "thud", "pop", "coin", "jump", "hit", "footstep", "clink", "click", "success", "fail", "explosion"];

test("every event the world reports sounds like one of the engine's twelve sounds, at a volume that leaves room", () => {
    const expected = {
        step: "footstep", door: "thud", season: "whoosh", talk: "pop", give: "success", pet: "pop", feed: "clink",
        pickup: "coin", putdown: "thud", eat: "pop", menu: "click", order: "coin", bump: "hit"
    };
    assert.deepEqual(Object.keys(soundMap).sort(), Object.keys(expected).sort());
    for (const [event, name] of Object.entries(expected)) {
        const [sound, options] = soundMap[event].sound({ foot: "left" });
        assert.equal(sound, name, event);
        assert.ok(ENGINE_SOUNDS.includes(sound));
        assert.ok((options?.volume ?? 1) <= 1);
    }
    // The interaction sounds sit below the footsteps, which come most often.
    for (const event of ["talk", "give", "pet", "feed", "pickup", "putdown", "eat", "menu", "order", "bump"]) {
        assert.ok(soundMap[event].sound()[1].volume <= soundMap.step.sound()[1].volume, event);
    }
});

test("the two feet sound a little different, and an event repeats only after its pause", async () => {
    const left = soundMap.step.sound({ foot: "left" })[1].pitch;
    const right = soundMap.step.sound({ foot: "right" })[1].pitch;
    assert.ok(left < right - 0.05, "the left foot is lower than the right");
    let clock = 0;
    const { log, deps } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory(), now: () => clock });
    await sound.turnOn();
    log.played.length = 0;
    sound.playEvent("bump");
    clock += 100;
    sound.playEvent("bump");
    assert.equal(log.played.length, 1, "a second bump inside its pause is dropped");
    clock += 300;
    sound.playEvent("bump");
    assert.equal(log.played.length, 2);
    sound.playEvent("step", { foot: "left" });
    sound.playEvent("step", { foot: "right" });
    assert.equal(log.played.length, 4, "footsteps are paced by the walk, not by a pause");
});

test("the Sound switch is greyed out while off, normal while on, in every place it appears", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (f) => readFileSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url)), "utf8");
    const css = read("studio.css");
    const off = css.match(/\.sound-toggle\[data-sound="off"\]\s*\{([^}]*)\}/);
    assert.ok(off, "an off rule");
    const opacity = Number(off[1].match(/opacity:\s*([\d.]+)/)?.[1]);
    assert.ok(opacity < 1 && opacity >= 0.5, `dimmed but readable (${opacity})`);
    assert.match(off[1], /grayscale\(1\)/);
    assert.ok(!/data-sound="on"/.test(css), "on has no rule: it looks normal");
    const toggle = read("play/SoundToggle.tsx");
    assert.match(toggle, /sound-toggle/);
    assert.match(toggle, /data-sound=\{state\}/);
    assert.match(toggle, /aria-pressed=\{state !== "off"\}/);
    // One component serves the Play page (.btn), the handheld and the full-screen overlay (.gb-exit), so all three get the rule.
    assert.match(read("pages/Play.tsx"), /<SoundToggle className="btn" \/>/);
    assert.equal((read("play/Handheld.tsx").match(/<SoundToggle \/>/g) ?? []).length, 2);
});

test("each map plays one tune: the town outdoors, the house in every interior", () => {
    assert.equal(musicFor("town"), "town");
    assert.equal(musicFor("restaurant"), "house");
    assert.equal(musicFor("grocer"), "house");
    assert.equal(musicFor("any-new-interior"), "house");
    assert.ok(MUSIC_LEVEL > 0 && MUSIC_LEVEL <= 0.4, "the music sits well below the effects");
});

const tunes = (log) => log.music.filter((m) => m[0] === "play").map((m) => m[1].name);

test("the world's music follows the map, only while Sound is on and the audio runs, and one track plays at a time", async () => {
    const { log, deps, music } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    sound.openWorld();
    sound.playEvent("place", { place: "town" });
    assert.deepEqual(tunes(log), [], "silent before Sound is on");
    await sound.turnOn();
    assert.deepEqual(tunes(log), ["town"], "turning Sound on starts the tune of the map the hero is in");
    assert.equal(log.music.find((m) => m[0] === "play")[2], MUSIC_LEVEL, "at the world's music level");
    sound.playEvent("place", { place: "town" });
    assert.deepEqual(tunes(log), ["town"], "arriving in the same map again does not restart it");
    sound.playEvent("place", { place: "restaurant" });
    assert.deepEqual(tunes(log), ["town", "house"], "a door to an interior switches to the house tune, replacing the town tune");
    sound.playEvent("place", { place: "town" });
    assert.deepEqual(tunes(log), ["town", "house", "town"]);
    sound.setMuted(true);
    assert.equal(music.playing, false, "turning Sound off stops the music");
    sound.playEvent("place", { place: "grocer" });
    assert.equal(music.playing, false, "and a door while it is off starts nothing");
    await sound.turnOn();
    assert.deepEqual(tunes(log).slice(-1), ["house"], "turning it on again resumes the tune for the current map");
    sound.closeWorld();
    assert.equal(music.playing, false, "leaving the page stops it");
});

test("the world's music waits for a running audio context and for the Play page", async () => {
    const stuck = stub({ stuck: true });
    const sound = createSoundSystem({ ...stuck.deps, storage: memory() });
    sound.openWorld();
    await sound.turnOn();
    assert.equal(sound.state(), "waiting");
    assert.deepEqual(tunes(stuck.log), [], "no music while the browser keeps the audio suspended");
    stuck.context.state = "running";
    await sound.gesture({ type: "keydown", key: "ArrowUp" });
    assert.deepEqual(tunes(stuck.log), ["town"], "the first working gesture starts it");
    const away = stub();
    const other = createSoundSystem({ ...away.deps, storage: memory() });
    await other.turnOn();
    other.playEvent("place", { place: "town" });
    assert.deepEqual(tunes(away.log), [], "no music when the Play page is not open (the front page demo)");
});

test("a track preview on the Sounds page replaces the world's music, and the world takes it back", async () => {
    const { log, deps, music } = stub();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    sound.openWorld();
    await sound.turnOn();
    sound.closeWorld();
    await sound.previewTrack({ name: "jingle" });
    assert.deepEqual(tunes(log), ["town", "jingle"]);
    assert.equal(log.music.at(-1)[2], 1, "a preview plays at its own level");
    await sound.previewTrack(undefined);
    assert.equal(music.playing, false);
    sound.openWorld();
    assert.deepEqual(tunes(log).slice(-1), ["town"], "back on the Play page the right tune restarts");
});

test("the front page never starts the world's music", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (f) => readFileSync(fileURLToPath(new URL(`../src/${f}`, import.meta.url)), "utf8");
    assert.ok(!/useWorldMusic/.test(read("pages/Home.tsx")));
    assert.match(read("pages/Play.tsx"), /useWorldMusic\(\)/);
});

// An iPhone's Safari starts the audio only from inside the event, and only some events count: touchend, click and keydown do, touchstart and
// pointerdown do not. The fake sets `ios.event` while the page's handler is running, so a resume that comes after an await finds no event at all.
function iphone() {
    const ios = { event: undefined, resumes: [], primed: [] };
    const { log, deps, context, music } = stub();
    const activating = new Set(["touchend", "click", "keydown"]);
    const base = deps.create();
    const unlock = async () => {
        ios.resumes.push(ios.event);
        if (context.state === "running") return;
        if (ios.event && activating.has(ios.event)) context.state = "running";
    };
    base.audio.unlock = unlock;
    return { ios, log, context, music, deps: { ...deps, create: () => base, prime: () => ios.primed.push(ios.event) } };
}
/** Delivers an event the way a browser does: the handler runs inside it, and what it awaits runs after it has finished. */
const deliver = async (ios, sound, type, key) => {
    ios.event = type;
    const done = sound.gesture({ type, key });
    ios.event = undefined;
    return done;
};

test("on an iPhone the audio starts on touchend or click, not on touchstart or pointerdown", async () => {
    const { ios, context, deps } = iphone();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    assert.deepEqual([...GESTURE_EVENTS].sort(), ["click", "keydown", "pointerdown", "pointerup", "touchend", "touchstart"]);
    sound.setMuted(false);
    assert.equal(await deliver(ios, sound, "touchstart"), false, "touchstart is not an activation");
    assert.equal(await deliver(ios, sound, "pointerdown"), false, "nor is pointerdown");
    assert.equal(context.state, "suspended");
    assert.equal(sound.state(), "waiting", "the switch says so");
    assert.equal(await deliver(ios, sound, "touchend"), true, "a finger lifting is");
    assert.equal(context.state, "running");
    assert.equal(sound.state(), "on");
});

test("the audio is primed and resumed synchronously inside the gesture, before anything is awaited", async () => {
    const { ios, deps } = iphone();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    await deliver(ios, sound, "click");
    assert.deepEqual(ios.primed, ["click"], "primed while the click was being handled");
    assert.deepEqual(ios.resumes, ["click"], "resumed while the click was being handled");
});

test("pressing Sound on an iPhone starts the audio and plays the short click, and a lock or a call (interrupted) is started again by the next tap", async () => {
    const { ios, log, context, deps } = iphone();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    ios.event = "click";
    const done = sound.turnOn();
    ios.event = undefined;
    await done;
    assert.equal(sound.state(), "on");
    assert.deepEqual(log.played.map((p) => p[0]), ["click"]);
    context.state = "interrupted";
    assert.equal(sound.state(), "waiting", "anything but running is waiting");
    sound.playEvent("step");
    assert.equal(log.played.length, 1, "nothing is scheduled on a context that is not running");
    assert.equal(await deliver(ios, sound, "pointerdown"), false);
    assert.equal(await deliver(ios, sound, "touchend"), true, "the next activating event starts it again");
    assert.equal(sound.state(), "on");
});

test("a Sounds-page Play press starts the audio inside its click on an iPhone", async () => {
    const { ios, log, deps } = iphone();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    ios.event = "click";
    const done = sound.preview("coin");
    ios.event = undefined;
    assert.equal(await done, true);
    assert.deepEqual(log.played.map((p) => p[0]), ["coin"]);
});

test("coming back to the page after the audio was stopped makes the switch ask for a tap", async () => {
    const { ios, context, deps } = iphone();
    const sound = createSoundSystem({ ...deps, storage: memory() });
    sound.setMuted(false);
    await deliver(ios, sound, "touchend");
    assert.equal(sound.state(), "on");
    context.state = "suspended";
    let told = 0;
    sound.subscribe(() => (told += 1));
    sound.recheck();
    assert.equal(told, 1);
    assert.equal(sound.state(), "waiting");
});

test("priming plays a silent sample, sets the playback audio session where it exists, and falls back to a silent element only on an iPhone", () => {
    const calls = [];
    const audio = {
        context: {
            destination: {},
            createBuffer: (...args) => { calls.push(["buffer", ...args]); return {}; },
            createBufferSource: () => ({ connect: () => calls.push(["connect"]), start: () => calls.push(["start"]) })
        }
    };
    const made = [];
    class FakeAudio {
        constructor(src) { this.src = src; made.push(this); this.plays = 0; }
        play() { this.plays += 1; return Promise.resolve(); }
    }
    const withSession = { audioSession: { type: "auto" }, userAgent: "iPhone" };
    primeOutput(audio, { navigator: withSession, Audio: FakeAudio });
    assert.equal(withSession.audioSession.type, "playback");
    assert.deepEqual(calls.map((c) => c[0]), ["buffer", "connect", "start"], "one silent sample through the context");
    assert.equal(made.length, 0, "no element where the audio session is set");
    primeOutput(audio, { navigator: { userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome" }, Audio: FakeAudio });
    assert.equal(made.length, 0, "a desktop browser gets no silent element");
    const phone = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) Safari" };
    primeOutput(audio, { navigator: phone, Audio: FakeAudio });
    primeOutput(audio, { navigator: phone, Audio: FakeAudio });
    assert.equal(made.length, 1, "one element, started again by each attempt");
    assert.equal(made[0].plays, 2);
    assert.equal(made[0].loop, true);
    assert.match(made[0].src, /^data:audio\/wav;base64,/);
    // It is a real, tiny WAV made in code.
    const bytes = Buffer.from(silentWavUrl().split(",")[1], "base64");
    assert.equal(bytes.length, 46);
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString(), "WAVE");
    // A browser that throws is left as it was.
    primeOutput({ context: { createBuffer() { throw new Error("no"); } } }, { navigator: { get audioSession() { throw new Error("no"); } } });
});
