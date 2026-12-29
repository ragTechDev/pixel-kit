// The studio's sound module must never crash a page: not at import, and not where the engine's audio is missing or cannot start.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const read = (file) => readFileSync(fileURLToPath(new URL(`../src/${file}`, import.meta.url)), "utf8");

test("the sound module makes no audio at import, and guards every call into the engine", () => {
    const source = read("sound.ts");
    assert.ok(!/^(const|let)\s+\w+\s*=\s*createAudio/m.test(source), "createAudio is not called at the top level");
    assert.match(source, /try\s*{\s*audio = createAudio\(\)/, "it is created lazily, inside a try");
    assert.match(source, /if \(muted \|\| !unlocked\) return;/, "the world is silent when muted and before a gesture");
});

test("the front page demo passes no onSound, so it is silent; Play passes it", () => {
    assert.ok(!/onSound|sound"/.test(read("pages/Home.tsx")), "Home.tsx has no sound");
    assert.match(read("pages/Play.tsx"), /onSound: playEvent/);
    assert.match(read("pages/Play.tsx"), /useUnlockOnGesture\(\)/);
});

test("game.ts stays free of React and of audio", () => {
    const source = read("play/game.ts");
    assert.ok(!/from "react"|pixel-engine\/audio/.test(source));
});

test("the mute toggle is in the Play page and the handheld", () => {
    assert.match(read("pages/Play.tsx"), /<SoundToggle/);
    assert.match(read("play/Handheld.tsx"), /<SoundToggle/);
});
