// The track editor's model, with no React in it so tests can read it. A track is the engine's plain data (`Track`); the editor only
// builds it, turns it into code to paste, and keeps it in the address. Nothing here plays sound, and nothing is run: a track from an
// address is parsed by hand, bounded by the same limits as the engine's own `validateTrack`, and anything else is dropped.
import type { Instrument, Track, TrackPattern } from "@ragtechdev/pixel-engine/audio";

export type Steps = (number | null)[];

/** The limits of the engine's sequencer (`LIMITS` in `packages/pixel-engine/src/audio/music.ts`); the editor stays inside them. */
export const limits = { tempo: [30, 300], scale: 24, patterns: 8, steps: 256, degree: 64 } as const;
export const instruments: readonly Instrument[] = ["square", "pulse", "triangle", "flute", "strings", "piano", "bell", "pluck", "noise", "hat"];
/** The instruments that make an unpitched hit, so the grid shows one row for them. */
export const isDrum = (instrument: Instrument) => instrument === "noise" || instrument === "hat";
/** The lengths a pattern can have in the editor: one bar or two. Every one divides the longest, so a loop has no gap. */
export const lengths = [8, 16, 32] as const;

export const scalePresets = {
    "Major pentatonic": [0, 2, 4, 7, 9],
    "Minor pentatonic": [0, 3, 5, 7, 10],
    Major: [0, 2, 4, 5, 7, 9, 11],
    "Natural minor": [0, 2, 3, 5, 7, 8, 10]
} satisfies Record<string, number[]>;

export type EditorTrack = Required<Track>;

const rest = (length: number): Steps => Array.from({ length }, () => null);

/** A blank one-pattern track, in the same shape as the built-in town tune. */
export function blankTrack(): EditorTrack {
    return {
        tempo: 110,
        scale: [...scalePresets["Major pentatonic"]],
        root: 72,
        loop: true,
        patterns: [{ instrument: "square", volume: 0.5, steps: rest(16) }]
    };
}

export const newPattern = (instrument: Instrument = "triangle", length = 16): TrackPattern => ({
    instrument,
    volume: isDrum(instrument) ? 0.2 : 0.6,
    steps: rest(length)
});

/** The highest scale degree a cell can hold: two octaves of the scale. */
export const topDegree = (scale: number[]) => scale.length * 2 - 1;

/** Whether every pattern's length divides the longest, so all end on the same step and a looping track has no gap. Names the ones that do not. */
export function loopGaps(track: Pick<Track, "patterns">): number[] {
    const longest = Math.max(...track.patterns.map((p) => p.steps.length));
    return track.patterns.flatMap((p, i) => (longest % p.steps.length === 0 ? [] : [i]));
}

/** Sets one step of one pattern, returning a new track. A degree outside the scale's two octaves, or a cell outside the pattern, changes nothing. */
export function setStep(track: EditorTrack, pattern: number, step: number, degree: number | null): EditorTrack {
    const p = track.patterns[pattern];
    if (!p || step < 0 || step >= p.steps.length) return track;
    if (degree !== null && (!Number.isInteger(degree) || degree < 0 || degree > topDegree(track.scale))) return track;
    const steps = p.steps.slice();
    steps[step] = degree;
    return { ...track, patterns: track.patterns.map((q, i) => (i === pattern ? { ...q, steps } : q)) };
}

/** Changes a pattern's length: it is cut, or padded with rests. */
export function setLength(track: EditorTrack, pattern: number, length: number): EditorTrack {
    const p = track.patterns[pattern];
    if (!p || !(lengths as readonly number[]).includes(length)) return track;
    const steps = Array.from({ length }, (_, i) => p.steps[i] ?? null);
    return { ...track, patterns: track.patterns.map((q, i) => (i === pattern ? { ...q, steps } : q)) };
}

/** A copy of a track with every degree inside the scale's two octaves, for when a shorter scale is picked. */
export function fitToScale(track: EditorTrack, scale: number[]): EditorTrack {
    const top = topDegree(scale);
    return {
        ...track,
        scale,
        patterns: track.patterns.map((p) => ({ ...p, steps: p.steps.map((s) => (s === null ? null : Math.min(s, top))) }))
    };
}

// ---- code to paste -------------------------------------------------------------------------------------------------------------------

const num = (n: number) => String(Math.round(n * 100) / 100);

function stepRows(steps: Steps, token: (s: number | null) => string): string[] {
    const rows: string[] = [];
    for (let i = 0; i < steps.length; i += 16) rows.push(steps.slice(i, i + 16).map(token).join(", "));
    return rows;
}

function patternCode(p: TrackPattern, indent: string, token: (s: number | null) => string): string[] {
    const rows = stepRows(p.steps, token);
    const lines = [`${indent}{`, `${indent}  instrument: "${p.instrument}",`, `${indent}  volume: ${num(p.volume ?? 1)},`];
    if (rows.length === 1) lines.push(`${indent}  steps: [${rows[0]}],`);
    else lines.push(`${indent}  steps: [`, ...rows.map((r) => `${indent}    ${r},`), `${indent}  ],`);
    lines.push(`${indent}},`);
    return lines;
}

/** The name as a valid object key and variable name: lower-case letters, digits and underscores, starting with a letter. */
export const trackName = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^[^a-z]+/, "").replace(/_+$/, "") || "mytrack";

function head(track: EditorTrack, indent: string): string[] {
    const lines = [`${indent}tempo: ${num(track.tempo)},`, `${indent}scale: [${track.scale.join(", ")}],`, `${indent}root: ${track.root},`];
    if (!track.loop) lines.push(`${indent}loop: false,`);
    return lines;
}

/** An entry in the layout of `tracks.ts` (rests are `_`), to paste into the kit's track list or feed to `pnpm new:track`. */
export function toKitEntry(name: string, track: EditorTrack): string {
    const lines = [`  ${trackName(name)}: {`, ...head(track, "    "), "    patterns: ["];
    for (const p of track.patterns) lines.push(...patternCode(p, "      ", (s) => (s === null ? "_" : String(s))));
    lines.push("    ],", "  },");
    return lines.join("\n");
}

/** A whole track for a game of your own: typed, with `null` for rests, and the lines that play it. */
export function toStandalone(name: string, track: EditorTrack): string {
    const id = trackName(name);
    const lines = [
        `import { createAudio, createMusic, type Track } from "@ragtechdev/pixel-engine/audio";`,
        "",
        `const ${id}: Track = {`,
        ...head(track, "  "),
        "  patterns: ["
    ];
    for (const p of track.patterns) lines.push(...patternCode(p, "    ", (s) => (s === null ? "null" : String(s))));
    lines.push(
        "  ],",
        "};",
        "",
        "const audio = createAudio();",
        "const music = createMusic(audio);",
        "",
        "await audio.unlock(); // from a click or a key",
        `music.play(${id});`,
        "// later: music.stop();"
    );
    return lines.join("\n");
}

// ---- the address ---------------------------------------------------------------------------------------------------------------------

// Short codes for the address. The first three are the original ones, so older links still open.
const codeOf: Record<Instrument, string> = { square: "s", triangle: "t", noise: "n", pulse: "u", flute: "f", strings: "r", piano: "p", bell: "b", pluck: "l", hat: "h" };
const instrumentOf = (code: string): Instrument | undefined => instruments.find((i) => codeOf[i] === code);

/** A compact text form for `?track=`: `tempo,root,loop,scale;pattern;pattern`, a pattern being `i:volume:steps` with `.` between steps and `_` for a rest. */
export function encodeTrack(track: EditorTrack): string {
    const first = [Math.round(track.tempo), track.root, track.loop ? 1 : 0, track.scale.join(".")].join(",");
    const patterns = track.patterns.map((p) => `${codeOf[p.instrument]}:${Math.round((p.volume ?? 1) * 100)}:${p.steps.map((s) => (s === null ? "_" : s)).join(".")}`);
    return [first, ...patterns].join(";");
}

const whole = (text: string, lo: number, hi: number): number | undefined => {
    if (!/^-?\d+$/.test(text)) return undefined;
    const n = Number(text);
    return n >= lo && n <= hi ? n : undefined;
};

/** Reads `encodeTrack`'s text back. Anything that is not exactly that form, or is outside the sequencer's limits, gives `undefined`. */
export function decodeTrack(text: string | null | undefined): EditorTrack | undefined {
    if (!text || text.length > 20000) return undefined;
    const [first, ...rest] = text.split(";");
    const [tempoText, rootText, loopText, scaleText, ...extra] = (first ?? "").split(",");
    if (extra.length || scaleText === undefined) return undefined;
    const tempo = whole(tempoText, limits.tempo[0], limits.tempo[1]);
    const root = whole(rootText, 0, 127);
    if (tempo === undefined || root === undefined || (loopText !== "0" && loopText !== "1")) return undefined;
    const scale = scaleText.split(".").map((s) => whole(s, -48, 48));
    if (scale.length < 1 || scale.length > limits.scale || scale.some((s) => s === undefined)) return undefined;
    if (rest.length < 1 || rest.length > limits.patterns) return undefined;
    const patterns: TrackPattern[] = [];
    for (const part of rest) {
        const [code, volumeText, stepsText, ...more] = part.split(":");
        const instrument = instrumentOf(code ?? "");
        const volume = whole(volumeText ?? "", 0, 100);
        if (more.length || !instrument || volume === undefined || stepsText === undefined) return undefined;
        const steps = stepsText.split(".").map((s) => (s === "_" ? null : whole(s, 0, limits.degree)));
        if (steps.length < 1 || steps.length > limits.steps || steps.some((s) => s === undefined)) return undefined;
        patterns.push({ instrument, volume: volume / 100, steps: steps as Steps });
    }
    return { tempo, root, loop: loopText === "1", scale: scale as number[], patterns };
}

// ---- following playback --------------------------------------------------------------------------------------------------------------

/** The sequencer starts a track this long after `play` (START_DELAY in `packages/pixel-engine/src/audio/music.ts`). */
export const startDelayMs = 50;

/**
 * Which step of the longest pattern is sounding `elapsedMs` after `play` was called, or `undefined` before the first step and after a
 * track that does not loop has ended. The engine reports no position, so the editor works it out from the tempo, the way the sequencer
 * does: a step is a sixteenth note, and a shorter pattern starts over each time it runs out (use `step % pattern.steps.length`).
 */
export function stepAt(track: Pick<Track, "tempo" | "loop" | "patterns">, elapsedMs: number): number | undefined {
    const length = Math.max(...track.patterns.map((p) => p.steps.length));
    const tempo = Math.min(limits.tempo[1], Math.max(limits.tempo[0], track.tempo));
    const time = elapsedMs - startDelayMs;
    if (!(time >= 0)) return undefined;
    const n = Math.floor(time / (15000 / tempo));
    if (track.loop === false && n >= length) return undefined;
    return n % length;
}

/** A long text cut in the middle to fit `max` characters, for showing a link; what is copied is the whole of it. */
export function shorten(text: string, max: number): string {
    if (text.length <= max) return text;
    const tail = Math.floor((max - 1) / 3);
    return `${text.slice(0, max - 1 - tail)}…${text.slice(text.length - tail)}`;
}
