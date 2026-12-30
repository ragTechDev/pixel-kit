#!/usr/bin/env node
// Adds a built-in track to the engine from an entry the studio's track editor wrote (Sounds page, "An entry for the kit's tracks").
// Zero dependencies. It edits two files and runs nothing from the entry: the text is checked against a short list of allowed characters
// first, and the engine's tests then check the track itself.
//
//   pnpm new:track <name> --file <entry.txt> --use "what it is for" [--dry-run]
//   pnpm new:track <name> --use "what it is for" < entry.txt
//
// Only a track that any game would want belongs in the kit; a track for one game stays in that game's repository.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TRACKS = "packages/pixel-engine/src/audio/tracks.ts";
export const SOUNDS = "studio/src/pages/Sounds.tsx";
const NAME = /^[a-z][a-z0-9_]{0,23}$/;
/** What an entry may contain: names, numbers, brackets, commas and colons. No calls, no strings but the instrument names, no comments. */
const ENTRY = /^[\sA-Za-z0-9_,.:[\]{}"-]*$/;

/** Returns the two files' new text, or throws with what to fix. `files` holds the current text of TRACKS and SOUNDS. */
export function addTrack(files, name, entry, use) {
    if (!NAME.test(name)) throw new Error(`The name "${name}" must be lower-case letters, digits and underscores, starting with a letter (24 at most).`);
    if (!use || /[\r\n]/.test(use) || use.length > 120) throw new Error('Say what the track is for in one line with --use "..." (120 characters at most).');
    const text = entry.trim();
    if (!ENTRY.test(text)) throw new Error("The entry has characters a track never needs (only names, numbers, brackets, commas and colons are allowed). Copy it again from the editor.");
    if (!new RegExp(`^${name}:\\s*\\{`).test(text)) throw new Error(`The entry must start with "${name}: {" (the editor names it from the Name field).`);
    for (const key of ["tempo:", "scale:", "root:", "patterns:"]) if (!text.includes(key)) throw new Error(`The entry has no ${key}`);
    const body = text.replace(/,\s*$/, "");

    const tracks = files[TRACKS];
    const typeMatch = tracks.match(/export const tracks: Record<([^,]+), Track> = \{/);
    if (!typeMatch) throw new Error(`Could not find the tracks declaration in ${TRACKS}.`);
    const names = [...typeMatch[1].matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]);
    if (names.includes(name)) throw new Error(`"${name}" is already a built-in track. Choose another name.`);
    const end = tracks.lastIndexOf("\n};");
    if (end < 0) throw new Error(`Could not find the end of the tracks object in ${TRACKS}.`);
    // The editor writes the entry already indented for tracks.ts; trim() took the first line's indent, so put it back.
    const entryText = `  ${body}`;
    const declaration = typeMatch[0].replace(typeMatch[1], `${typeMatch[1].trimEnd()} | "${name}"`);
    const nextTracks = `${tracks.slice(0, end).replace(typeMatch[0], declaration)}\n\n  // ${use}\n${entryText},${tracks.slice(end)}`;

    const sounds = files[SOUNDS];
    const useMatch = sounds.match(/const trackUse: Record<string, string> = \{\n([\s\S]*?)\n\};/);
    if (!useMatch) throw new Error(`Could not find trackUse in ${SOUNDS}.`);
    const line = `    ${name}: ${JSON.stringify(use)}`;
    const nextSounds = sounds.replace(useMatch[0], `const trackUse: Record<string, string> = {\n${useMatch[1].replace(/,?\s*$/, ",")}\n${line}\n};`);
    return { [TRACKS]: nextTracks, [SOUNDS]: nextSounds };
}

/** What is left for a person to do: the things a script should not guess at. */
export const todo = (name) => [
    `Add "${name}" to the expected names in packages/pixel-engine/test/tracks.test.mjs and packages/pixel-engine/test/audio-api.test.mjs.`,
    "Update the track lists in packages/pixel-engine/README.md and studio/src/pages/Docs.tsx (\"Three come with the kit\").",
    "Add a line to the Added section of packages/pixel-engine/CHANGELOG.md.",
    `Optional: give the card a picture in trackPictures in ${SOUNDS} (it shows a sparkle until then).`,
    "Run: pnpm typecheck && pnpm test, then listen to it on the Sounds page (sound is the one thing a test cannot judge)."
];

function main(argv) {
    const args = argv.slice(2);
    const flag = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
    const name = args.find((a) => !a.startsWith("--") && a !== flag("--file") && a !== flag("--use"));
    if (!name) throw new Error('Usage: pnpm new:track <name> --use "what it is for" [--file entry.txt] [--dry-run]');
    const file = flag("--file");
    const entry = readFileSync(file ?? 0, "utf8");
    const files = Object.fromEntries([TRACKS, SOUNDS].map((p) => [p, readFileSync(join(root, p), "utf8")]));
    const next = addTrack(files, name, entry, flag("--use"));
    if (args.includes("--dry-run")) console.log(`Would change ${Object.keys(next).join(" and ")}.`);
    else for (const [p, text] of Object.entries(next)) writeFileSync(join(root, p), text);
    console.log(`${args.includes("--dry-run") ? "Checked" : "Added"} the track "${name}". Still to do:\n${todo(name).map((t) => `  - ${t}`).join("\n")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        main(process.argv);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}
