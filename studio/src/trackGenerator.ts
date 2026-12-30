// Makes a track from a few plain settings: a feel (which scale), a style (a genre and situation, which sets the tempo range and the
// rhythm) and which parts to write. It is pure and seeded: the same settings and seed always give the same track, and the result is an
// ordinary `Track` the editor can show, edit, play and write out. Nothing here plays sound or touches the page.
//
// Where the choices come from (research for issue "track generator"):
//  - Tempo ranges and what each situation wants are from "Best BPM for game music by genre" (mowjera.com/blog/best-bpm-game-music-genre-guide):
//    RPG exploration 80-100, RPG combat 110-140, boss 130-160, action 130-150, bullet hell 150-180 (dense sixteenths), puzzle 70-110,
//    outdoor platformer 120-140, underground 110-130, ambient 60-90, horror dread 50-70 with a heartbeat motif, horror chase 100-130
//    with dropped beats. Its cross-genre advice, one tempo for a whole score, is why a track here has one tempo.
//  - The default instruments follow the NES channel roles: pulse (square) for the lead and for arpeggios that imply a chord, triangle
//    for the bass, noise for drums (ddrkirby.com's NES chiptune articles, retro.unlimitedweb.space "How the NES made music"). Each part can
//    also be given another instrument from a short list (`voiceChoices`); that only renames the instrument, so the notes do not change.
//  - Feels are modes: major is bright and heroic, natural minor sad, dorian mysterious (caves, ruins, puzzles), mixolydian bright and
//    adventurous, harmonic minor tense (bosses, chases), phrygian dark. Progressions are the usual ones for each (I-V-vi-IV,
//    i-VI-III-VII, i-iv-VI-VII).
//  - Random output sounds musical when it is constrained, not free: write the harmony first and let the melody and bass follow it, put
//    chord tones on strong beats, move by step, keep to the scale and a narrow range, and repeat short phrases in an A B A B form
//    (the ProcJam procedural music tutorial, Eibensteiner's grammar paper, MetaCompose). Each rule below is one of those.
//
// Limits of the sequencer that shape the result: every step is a short blip (a pad cannot be held, so a calm style is sparse, not
// sustained), noise has no pitch (a drum row is hit or rest), and the editor's patterns are 16 or 32 steps.
import type { Instrument, TrackPattern } from "@ragtechdev/pixel-engine/audio";
import type { EditorTrack, Steps } from "./trackEditor";

export type FeelId = "happy" | "bright" | "sad" | "mysterious" | "tense" | "dark";

interface Feel {
    label: string;
    /** The mode, as semitone offsets of seven notes. */
    scale: number[];
    /** Four chords as zero-based scale degrees of their roots. A seed picks one. */
    progressions: number[][];
}

export const feels: Record<FeelId, Feel> = {
    happy: { label: "Happy (major)", scale: [0, 2, 4, 5, 7, 9, 11], progressions: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 3]] },
    bright: { label: "Adventurous (mixolydian)", scale: [0, 2, 4, 5, 7, 9, 10], progressions: [[0, 6, 3, 0], [0, 3, 6, 3]] },
    sad: { label: "Sad (natural minor)", scale: [0, 2, 3, 5, 7, 8, 10], progressions: [[0, 5, 2, 6], [0, 3, 5, 6], [0, 6, 5, 6]] },
    mysterious: { label: "Mysterious (dorian)", scale: [0, 2, 3, 5, 7, 9, 10], progressions: [[0, 3, 0, 6], [0, 1, 0, 3]] },
    tense: { label: "Tense (harmonic minor)", scale: [0, 2, 3, 5, 7, 8, 11], progressions: [[0, 3, 4, 0], [0, 5, 4, 0]] },
    dark: { label: "Dark (phrygian)", scale: [0, 1, 3, 5, 7, 8, 10], progressions: [[0, 1, 0, 6], [0, 6, 1, 0]] }
};
export const feelIds = Object.keys(feels) as FeelId[];

type BassKind = "sparse" | "half" | "pulse" | "driving" | "heartbeat" | "walk";
type DrumKind = "halftime" | "offbeat" | "backbeat" | "pulse" | "eighths" | "sixteenths" | "heartbeat" | "erratic";
type ArpKind = "slow" | "eighths" | "sixteenths";

export interface Style {
    label: string;
    /** The tempo range in beats per minute. */
    bpm: [number, number];
    /** The chance that a weak step carries a melody note, 0 to 1. */
    density: number;
    bass: BassKind;
    drums: DrumKind;
    arp: ArpKind;
    /** One line on why: what the research says this situation wants. */
    note: string;
}

export const styles = {
    "rpg-explore": { label: "RPG exploring", bpm: [80, 100], density: 0.35, bass: "half", drums: "halftime", arp: "slow", note: "Unhurried but purposeful, with a light plucked arpeggio." },
    "rpg-combat": { label: "RPG fight", bpm: [110, 140], density: 0.55, bass: "pulse", drums: "backbeat", arp: "eighths", note: "Intensity without panic." },
    action: { label: "Action", bpm: [130, 150], density: 0.6, bass: "driving", drums: "eighths", arp: "eighths", note: "Urgent, with a driving bass and drums." },
    "bullet-hell": { label: "Bullet hell", bpm: [150, 180], density: 0.8, bass: "driving", drums: "sixteenths", arp: "sixteenths", note: "Dense sixteenth-note texture." },
    boss: { label: "Boss", bpm: [130, 160], density: 0.5, bass: "pulse", drums: "halftime", arp: "eighths", note: "A half-time groove with weight: heavy, deliberate hits." },
    platformer: { label: "Platformer, outdoors", bpm: [120, 140], density: 0.6, bass: "walk", drums: "offbeat", arp: "eighths", note: "Bright and bouncy over a clear four-beat groove." },
    underground: { label: "Platformer, underground", bpm: [110, 130], density: 0.45, bass: "pulse", drums: "backbeat", arp: "slow", note: "A little slower, to suit constrained pacing." },
    "puzzle-calm": { label: "Puzzle, relaxed", bpm: [70, 85], density: 0.4, bass: "half", drums: "halftime", arp: "slow", note: "Hypnotic and steady." },
    "puzzle-active": { label: "Puzzle, under pressure", bpm: [90, 110], density: 0.5, bass: "pulse", drums: "pulse", arp: "eighths", note: "The tempo rises with urgency." },
    cozy: { label: "Cozy indoors", bpm: [70, 90], density: 0.3, bass: "half", drums: "halftime", arp: "slow", note: "More harmonic movement, softly." },
    ambient: { label: "Ambient, open world", bpm: [60, 80], density: 0.2, bass: "sparse", drums: "halftime", arp: "slow", note: "Slow and sparse, with long gaps between notes." },
    "horror-dread": { label: "Horror, dread", bpm: [50, 70], density: 0.15, bass: "heartbeat", drums: "heartbeat", arp: "slow", note: "A slow heartbeat motif: the slower, the scarier." },
    "horror-chase": { label: "Horror, chase", bpm: [100, 130], density: 0.5, bass: "driving", drums: "erratic", arp: "sixteenths", note: "An erratic rhythm with dropped beats." }
} satisfies Record<string, Style>;
export type StyleId = keyof typeof styles;
export const styleIds = Object.keys(styles) as StyleId[];

export interface Parts {
    /** A melody on the square wave. */
    lead: boolean;
    /** The chord broken into notes, on a second, quieter square wave. */
    arp: boolean;
    /** A bass line on the triangle wave. */
    bass: boolean;
    /** Drums on the noise channel. */
    drums: boolean;
}

/** The instrument each part is played on. */
export type Voices = Record<keyof Parts, Instrument>;

export const defaultVoices: Voices = { lead: "square", arp: "square", bass: "triangle", drums: "noise" };

/** The instruments each part can choose from: a bass wants a low, steady voice and drums an unpitched hit, so those lists are shorter. */
export const voiceChoices: Record<keyof Parts, readonly Instrument[]> = {
    lead: ["square", "pulse", "triangle", "flute", "strings", "piano", "bell", "pluck"],
    arp: ["square", "pulse", "triangle", "flute", "strings", "piano", "bell", "pluck"],
    bass: ["triangle", "square", "pulse", "strings", "piano", "pluck"],
    drums: ["noise", "hat"]
};

export interface GenerateSettings {
    feel: FeelId;
    style: StyleId;
    parts: Parts;
    /** Any whole number; the same settings and seed give the same track. */
    seed: number;
    /** The instrument for each part, where it is not the default (`defaultVoices`). A choice a part does not offer is ignored. */
    voices?: Partial<Voices>;
}

export const defaultParts: Parts = { lead: true, arp: false, bass: true, drums: true };

// ---- the pseudo-random numbers -------------------------------------------------------------------------------------------------------

/** A small seeded generator (mulberry32): a number in [0, 1) each call. */
export function random(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const pick = <T,>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;

// ---- the parts -----------------------------------------------------------------------------------------------------------------------

const SEGMENT = 8; // two beats; four chords make 32 steps, two bars
const N: null = null;

/** Bass notes in a segment, as offsets from the chord's root (0 the root, 4 the fifth), by kind. */
const bassShapes: Record<BassKind, (number | null)[]> = {
    sparse: [0, N, N, N, N, N, N, N],
    half: [0, N, N, N, 4, N, N, N],
    pulse: [0, N, 0, N, 0, N, 4, N],
    driving: [0, 0, N, 0, 0, 0, N, 4],
    heartbeat: [0, N, 0, N, N, N, N, N],
    walk: [0, N, 2, N, 4, N, 2, N]
};

/** Drum hits in sixteen steps, by kind. */
const drumHits: Record<Exclude<DrumKind, "erratic">, number[]> = {
    halftime: [0, 8],
    offbeat: [2, 6, 10, 14],
    backbeat: [4, 12],
    pulse: [0, 4, 8, 12],
    eighths: [0, 2, 4, 6, 8, 10, 12, 14],
    sixteenths: Array.from({ length: 16 }, (_, i) => i),
    heartbeat: [0, 2]
};

/** Arpeggio steps in a segment and the chord tones they cycle through (offsets from the root), by kind. */
const arpShapes: Record<ArpKind, { at: number[]; cycle: number[] }> = {
    slow: { at: [0, 4], cycle: [0, 2, 4, 2] },
    eighths: { at: [0, 2, 4, 6], cycle: [0, 2, 4, 2] },
    sixteenths: { at: [0, 1, 2, 3, 4, 5, 6, 7], cycle: [0, 2, 4, 2] }
};

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Whether a scale degree is a tone of the chord on `root` (its root, third and fifth, counted in scale steps). */
const isChordTone = (degree: number, root: number, n: number) => [0, 2, 4].some((k) => mod(degree - root, n) === mod(k, n));

/** One segment of melody. The same draws are made in the same order whatever happens, so two segments on the same stream have the same rhythm and contour. */
function melody(r: () => number, root: number, n: number, density: number, first: number | undefined, cur0: number): Steps {
    const lo = n;
    const hi = 2 * n - 1;
    const tones = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((d) => isChordTone(d, root, n));
    const nearest = (to: number, near: number) => [...tones].sort((a, b) => Math.abs(a - to) - Math.abs(b - to) || Math.abs(a - near) - Math.abs(b - near))[0]!;
    const steps: Steps = [];
    // The start is always drawn, so the stream stays in step even when the first phrase starts on the tonic.
    const drawn = pick(r, tones);
    let cur = first === undefined ? drawn : nearest(first, cur0);
    for (let pos = 0; pos < SEGMENT; pos++) {
        const u = r();
        const m = r();
        const chance = pos === 0 ? 1 : pos === 4 ? Math.min(1, density + 0.3) : pos % 2 === 0 ? density : density * 0.45;
        if (u >= chance) {
            steps.push(null);
            continue;
        }
        // Mostly by step, sometimes a repeat or a skip of two.
        const delta = m < 0.12 ? -2 : m < 0.38 ? -1 : m < 0.5 ? 0 : m < 0.76 ? 1 : m < 0.9 ? 2 : 0;
        // The first note of a phrase is its start; the others move from the note before.
        let next = pos === 0 ? cur : Math.min(hi, Math.max(lo, cur + delta));
        // Chord tones on the strong steps, so the melody always agrees with the chord under it.
        if (pos % 4 === 0 && !isChordTone(next, root, n)) next = nearest(next, cur);
        steps.push(next);
        cur = next;
    }
    return steps;
}

/** Makes a track. `settings.seed` makes it repeatable: the same settings and seed give the same track. */
export function generateTrack(settings: GenerateSettings): EditorTrack {
    const feel = feels[settings.feel];
    const style = styles[settings.style];
    const n = feel.scale.length;
    const r = random(settings.seed);
    const tempo = style.bpm[0] + Math.floor(r() * (style.bpm[1] - style.bpm[0] + 1));
    const root = 48 + Math.floor(r() * 6);
    const progression = pick(r, feel.progressions);
    const parts = settings.parts.lead || settings.parts.arp || settings.parts.bass || settings.parts.drums ? settings.parts : { ...settings.parts, lead: true };
    const patterns: TrackPattern[] = [];
    // Only the instrument name changes, never a dice roll, so the same seed writes the same notes on any instrument.
    const voice = (part: keyof Parts): Instrument => {
        const chosen = settings.voices?.[part];
        return chosen && voiceChoices[part].includes(chosen) ? chosen : defaultVoices[part];
    };

    if (parts.lead) {
        // Two phrases, A and B, each on its own stream, played A B A B over the four chords: a phrase that comes back is what makes a tune.
        // A phrase starts from a fresh stream each time it comes back, so its rhythm and contour repeat over the new chord.
        const streamFor = (k: number) => random(Math.imul(settings.seed ^ (k * 0x9e3779b1), 0x85ebca6b));
        const steps: Steps = [];
        let cur = n + 2;
        progression.forEach((chord, segment) => {
            const seg = melody(streamFor((segment % 2) + 1), chord, n, style.density, segment === 0 ? n : undefined, cur);
            cur = [...seg].reverse().find((s) => s !== null) ?? cur;
            steps.push(...seg);
        });
        patterns.push({ instrument: voice("lead"), volume: 0.5, steps });
    }
    if (parts.arp) {
        const { at, cycle } = arpShapes[style.arp];
        const steps: Steps = [];
        progression.forEach((chord) => {
            const seg: Steps = Array.from({ length: SEGMENT }, () => null);
            at.forEach((pos, i) => (seg[pos] = n + mod(chord + cycle[i % cycle.length]!, n)));
            steps.push(...seg);
        });
        patterns.push({ instrument: voice("arp"), volume: 0.25, steps });
    }
    if (parts.bass) {
        const shape = bassShapes[style.bass];
        const steps: Steps = progression.flatMap((chord) => shape.map((off) => (off === null ? null : chord + off)));
        patterns.push({ instrument: voice("bass"), volume: 0.7, steps });
    }
    if (parts.drums) {
        let hits: number[];
        if (style.drums === "erratic") {
            // A pulse with beats dropped and one pushed early: the hits are drawn from the same stream, so they are repeatable too.
            hits = Array.from({ length: 16 }, (_, i) => i).filter((i) => (i % 4 === 0 ? r() < 0.7 : r() < 0.25));
            if (!hits.includes(0)) hits.unshift(0);
        } else hits = drumHits[style.drums];
        const steps: Steps = Array.from({ length: 16 }, (_, i) => (hits.includes(i) ? 0 : null));
        patterns.push({ instrument: voice("drums"), volume: style.drums === "sixteenths" ? 0.12 : 0.2, steps });
    }
    return { tempo, scale: [...feel.scale], root, loop: true, patterns };
}
