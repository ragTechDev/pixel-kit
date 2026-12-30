// Names for the generator's seeds. A name is easier to remember and to say aloud than a number, and any name works: it is turned into the
// seed by a hash, so the same name always gives the same seed. `randomName` only suggests one, from short lists of gentle words.
import { decodeTrack, fitToScale, type EditorTrack } from "./trackEditor";
import { defaultVoices, feelIds, generateTrack, styleIds, voiceChoices, type FeelId, type Parts, type StyleId, type Voices } from "./trackGenerator";

export { cleanName, freshName, nameWords, randomName, seedFromName } from "./seed";
import { cleanName, seedFromName } from "./seed";

// ---- sharing a generated track by its name ----------------------------------------------------------------------------------------------

/** What a generated track was made from. The name, with the feel, style and parts, makes the same track again. */
export interface Made {
    name: string;
    feel: FeelId;
    style: StyleId;
    parts: Parts;
    /** Instruments chosen for parts, where not the default. Absent when every part uses its default. */
    voices?: Partial<Voices>;
}

const partLetters = { lead: "l", arp: "a", bass: "b", drums: "d" } as const;

/** The query that makes a generated track again: `seed=amber-fox-lantern&feel=happy&style=platformer&parts=lbd`. */
export function shareQuery(made: Made): string {
    const parts = (Object.keys(partLetters) as (keyof Parts)[]).filter((k) => made.parts[k]).map((k) => partLetters[k]).join("");
    const base = `seed=${encodeURIComponent(made.name)}&feel=${made.feel}&style=${made.style}&parts=${parts}`;
    // Only when one differs from its default, as `voices=lead.arp.bass.drums`, so links made before instruments could be chosen are unchanged.
    const all = voicePartOrder.map((k) => made.voices?.[k] ?? defaultVoices[k]);
    return voicePartOrder.every((k, i) => all[i] === defaultVoices[k]) ? base : `${base}&voices=${all.join(".")}`;
}

const voicePartOrder = ["lead", "arp", "bass", "drums"] as const;

/** Reads `shareQuery`'s query back. Anything missing or not one of the known choices gives `undefined`, never a guess. */
export function madeFromQuery(query: URLSearchParams): Made | undefined {
    const raw = query.get("seed");
    const feel = feelIds.find((f) => f === query.get("feel"));
    const style = styleIds.find((s) => s === query.get("style"));
    const letters = query.get("parts") ?? "";
    if (raw === null || !feel || !style || !/^[labd]{1,4}$/.test(letters) || new Set(letters).size !== letters.length) return undefined;
    const name = cleanName(raw);
    if (!name || seedFromName(name) === undefined) return undefined;
    const parts = Object.fromEntries((Object.keys(partLetters) as (keyof Parts)[]).map((k) => [k, letters.includes(partLetters[k])])) as unknown as Parts;
    const voicesText = query.get("voices");
    if (voicesText === null) return { name, feel, style, parts };
    const names = voicesText.split(".");
    if (names.length !== voicePartOrder.length) return undefined;
    const voices: Partial<Voices> = {};
    for (const [i, k] of voicePartOrder.entries()) {
        const choice = voiceChoices[k].find((v) => v === names[i]);
        if (!choice) return undefined;
        if (choice !== defaultVoices[k]) voices[k] = choice;
    }
    return Object.keys(voices).length ? { name, feel, style, parts, voices } : { name, feel, style, parts };
}

/** Makes the track a `Made` stands for. */
export const trackFromMade = (made: Made): EditorTrack => generateTrack({ feel: made.feel, style: made.style, parts: made.parts, voices: made.voices, seed: seedFromName(made.name)! });

/**
 * What an address holds: a whole track (`track=`) or the name that makes one (`seed=`, with its feel, style and parts). The whole track
 * wins when both are there. Anything that is not exactly one of these gives `undefined`.
 */
export function startFromQuery(query: URLSearchParams): { track: EditorTrack; made?: Made } | undefined {
    const whole = decodeTrack(query.get("track"));
    if (whole) return { track: fitToScale(whole, whole.scale) };
    const made = madeFromQuery(query);
    return made ? { track: trackFromMade(made), made } : undefined;
}
