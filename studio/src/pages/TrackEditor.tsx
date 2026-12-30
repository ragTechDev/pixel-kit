import { useEffect, useRef, useState } from "react";
import { tracks, type Instrument } from "@ragtechdev/pixel-engine/audio";
import { isPlaying, previewTrack, soundSupported, trackNames, trackOf } from "../sound";
import { useRoute } from "../router";
import { CodeBlock, Popover } from "../ui";
import {
    blankTrack, decodeTrack, encodeTrack, fitToScale, instruments, isDrum, lengths, limits, loopGaps, newPattern, scalePresets, setLength, setStep,
    shorten, stepAt, toKitEntry, toStandalone, topDegree, trackName, type EditorTrack
} from "../trackEditor";
import { cleanName, freshName, seedFromName, shareQuery, startFromQuery, trackFromMade, type Made } from "../seedName";
import { defaultParts, defaultVoices, feelIds, feels, generateTrack, styleIds, styles, voiceChoices, type FeelId, type Parts, type StyleId, type Voices } from "../trackGenerator";

const scaleNames = Object.keys(scalePresets) as (keyof typeof scalePresets)[];
const sameScale = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** A built-in track in the editor's shape (loop is always set). */
const fromBuiltIn = (name: string): EditorTrack | undefined => {
    const t = trackOf(name);
    return t ? { loop: true, ...t, scale: [...t.scale], patterns: t.patterns.map((p) => ({ ...p, volume: p.volume ?? 1, steps: [...p.steps] })) } : undefined;
};

const partLabels: Record<keyof Parts, string> = { lead: "Lead", arp: "Arpeggio", bass: "Bass", drums: "Drums" };

/** The track editor in a popover over the Sounds page: it closes with the button, Escape or a click outside, and silences what it was playing. */
export function TrackEditorPopover({ onClose }: { onClose: () => void }) {
    return (
        <Popover label="Make a track" onClose={onClose}>
            <div className="te-scroll">
                <div className="te-head">
                    <h2 className="h">Make a track</h2>
                    <button type="button" className="btn" onClick={onClose}>Close</button>
                </div>
                <TrackEditor />
            </div>
        </Popover>
    );
}

/**
 * A step grid for making a track. It only builds the engine's plain `Track` (fixed instruments, a scale and steps), plays it through the
 * same one-at-a-time player as the cards on the page, and writes the code to paste. The track is kept in the address as `?track=`, so a link
 * shares it; an address that is not a valid track is ignored.
 */
export function TrackEditor() {
    const route = useRoute();
    // An address can hold a whole track, or the name that makes one.
    const [start] = useState(() => startFromQuery(route.query));
    const [track, setTrack] = useState<EditorTrack>(() => start?.track ?? blankTrack());
    const [name, setName] = useState("mytrack");
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [heard, setHeard] = useState(0);
    // The step sounding now. The engine reports no position, so it is worked out from the tempo and the moment play started.
    const clock = useRef<{ at: number; track: EditorTrack } | undefined>(undefined);
    const [now, setNow] = useState<number>();
    const supported = soundSupported();
    const current = Math.min(active, track.patterns.length - 1);
    const pattern = track.patterns[current]!;
    const gaps = loopGaps(track);
    const top = topDegree(track.scale);
    const id = trackName(name);
    const taken = (trackNames() as string[]).includes(id);
    const [feel, setFeel] = useState<FeelId>(start?.made?.feel ?? "happy");
    const [style, setStyle] = useState<StyleId>(start?.made?.style ?? "platformer");
    const [parts, setParts] = useState<Parts>(start?.made?.parts ?? defaultParts);
    const [voices, setVoices] = useState<Voices>({ ...defaultVoices, ...start?.made?.voices });
    // The seed's name. What is typed is used once, by the next Generate; after that the box shows the name that made the track and the next Generate draws a new one.
    const [seedName, setSeedName] = useState(start?.made?.name ?? "");
    const [typed, setTyped] = useState(false);
    // What the track on show was generated from, with the track as it was then, so an edit is noticed.
    const [made, setMade] = useState<(Made & { track: string }) | undefined>(() => start?.made && { ...start.made, track: encodeTrack(start.track) });

    // A generated track that has not been edited is shared by its name, which is short and readable. Once it is edited, or when it was built by hand,
    // the whole track is in the link instead, so the link always opens exactly what is on screen.
    const hash = made && made.track === encodeTrack(track) ? `#/sounds?${shareQuery(made)}` : `#/sounds?track=${encodeURIComponent(encodeTrack(track))}`;
    const link = typeof location === "undefined" ? "" : `${location.origin}${location.pathname}${hash}`;
    const shown = link.length <= 80 ? link : shorten(`…${hash}`, 80);

    // Closing the editor silences it and takes the track out of the address.
    useEffect(() => () => {
        void previewTrack(undefined);
        if (typeof history !== "undefined") history.replaceState(null, "", "#/sounds");
    }, []);

    // The address follows the track. It is replaced, not pushed, so the back button does not step through every edit.
    useEffect(() => {
        if (typeof history === "undefined") return;
        const timer = window.setTimeout(() => history.replaceState(null, "", hash), 200);
        return () => window.clearTimeout(timer);
    }, [hash]);

    // A jingle ends by itself: look now and then, so the button goes back to Play.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            if (!isPlaying()) setPlaying(false);
        }, 150);
        return () => window.clearInterval(timer);
    }, [playing, heard]);

    // While a track plays, follow it a frame at a time. A step that has not changed does not draw again.
    useEffect(() => {
        if (!playing) {
            setNow(undefined);
            return;
        }
        let frame = 0;
        const tick = () => {
            const c = clock.current;
            setNow(c ? stepAt(c.track, performance.now() - c.at) : undefined);
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [playing, heard]);

    const update = (next: EditorTrack) => setTrack(next);
    const patch = (index: number, change: Partial<EditorTrack["patterns"][number]>) =>
        update({ ...track, patterns: track.patterns.map((p, i) => (i === index ? { ...p, ...change } : p)) });

    const toggle = async () => {
        if (playing) {
            await previewTrack(undefined);
            setPlaying(false);
            return;
        }
        const started = await previewTrack(track);
        clock.current = { at: performance.now(), track };
        setPlaying(started);
        setHeard((n) => n + 1);
    };

    /** Makes a track from the settings and plays it, so a click is both the question and the answer. A name typed in the box is the seed; otherwise a new name is suggested. The same name and settings give the same track. */
    const generate = async () => {
        const fromTyped = typed ? seedFromName(seedName) : undefined;
        const name = fromTyped === undefined ? freshName() : cleanName(seedName);
        const source: Made = { name, feel, style, parts, voices };
        const built = trackFromMade(source);
        setSeedName(name);
        setTyped(false);
        setMade({ ...source, track: encodeTrack(built) });
        setTrack(built);
        setActive(0);
        const started = await previewTrack(built);
        clock.current = { at: performance.now(), track: built };
        setPlaying(started);
        setHeard((n) => n + 1);
    };
    const chosen = styles[style];

    /** The column sounding in the pattern on show: a shorter pattern starts over, as the sequencer does. */
    const here = now === undefined ? undefined : now % pattern.steps.length;

    const click = (step: number, degree: number) => update(setStep(track, current, step, pattern.steps[step] === degree ? null : degree));
    const rows = isDrum(pattern.instrument) ? [0] : Array.from({ length: top + 1 }, (_, i) => top - i);
    const scaleName = scaleNames.find((n) => sameScale(scalePresets[n], track.scale));
    const setScale = (n: keyof typeof scalePresets) => update(fitToScale(track, [...scalePresets[n]]));
    const loadBuiltIn = (n: string) => {
        const t = fromBuiltIn(n);
        if (!t) return;
        setTrack(t);
        setName(n === id ? `${n}_copy` : n);
        setActive(0);
    };
    const clear = () => update({ ...track, patterns: track.patterns.map((p) => ({ ...p, steps: p.steps.map(() => null) })) });

    return (
        <section className="stack track-editor" aria-label="Track editor">
            <fieldset className="te-generate">
                <legend>Generate a track</legend>
                <p className="te-noai-line"><strong>No AI.</strong> A short recipe of music rules and some dice rolls, all in your browser.</p>
                <details className="te-how">
                    <summary>How does it work?</summary>
                    <ol>
                        <li><strong>The feel picks the notes.</strong> A happy feel uses a set of notes that sounds bright, a sad feel one that sounds darker. They are the same scales music books teach.</li>
                        <li><strong>The style picks the speed and the beat.</strong> Each style has a tempo range from a published guide to game music (a calm puzzle is slow, a boss fight is fast), and a drum and bass pattern to match.</li>
                        <li><strong>Dice do the rest, inside the rules.</strong> The dice choose the exact tempo, the chords and which notes to play. The rules keep it sounding right: the notes fit the chord underneath, the melody moves in small steps, and a short phrase comes back so it feels like a tune.</li>
                        <li><strong>The name is where the dice start.</strong> The same name, feel, style and instruments roll the same numbers, so you get the same track again.</li>
                    </ol>
                    <p className="muted">Nothing is learned from other music, there is no model to train, and nothing leaves the page.</p>
                </details>
                <div className="tools">
                    <label>
                        Feel
                        <select value={feel} aria-label="Feel" onChange={(e) => setFeel(e.target.value as FeelId)}>
                            {feelIds.map((f) => <option key={f} value={f}>{feels[f].label}</option>)}
                        </select>
                    </label>
                    <label>
                        Style
                        <select value={style} aria-label="Style, which sets the tempo range" onChange={(e) => setStyle(e.target.value as StyleId)}>
                            {styleIds.map((s) => <option key={s} value={s}>{styles[s].label} ({styles[s].bpm[0]}-{styles[s].bpm[1]} BPM)</option>)}
                        </select>
                    </label>
                </div>
                <div className="tools" role="group" aria-label="Parts to write">
                    {(Object.keys(partLabels) as (keyof Parts)[]).map((k) => (
                        <span key={k} className="te-part">
                            <label><input type="checkbox" checked={parts[k]} onChange={(e) => setParts({ ...parts, [k]: e.target.checked })} /> {partLabels[k]}</label>
                            <select value={voices[k]} aria-label={`Instrument for the ${partLabels[k].toLowerCase()}`} onChange={(e) => setVoices({ ...voices, [k]: e.target.value as Voices[typeof k] })}>
                                {voiceChoices[k].map((i) => <option key={i} value={i}>{i}</option>)}
                            </select>
                        </span>
                    ))}
                </div>
                <p className="muted">{chosen.note} The tempo is picked from {chosen.bpm[0]} to {chosen.bpm[1]} BPM.</p>
                <div className="tools">
                    <label>
                        Seed name
                        <input
                            type="text"
                            value={seedName}
                            maxLength={40}
                            placeholder="type a name, or leave empty"
                            aria-label="Seed name: type one to make the same track again, or leave it empty for a new one"
                            onChange={(e) => { setSeedName(e.target.value); setTyped(true); }}
                        />
                    </label>
                </div>
                <div className="sound-actions">
                    <button type="button" className="btn primary" onClick={() => void generate()}>🎲 Generate and play</button>
                    {made && <span className="muted" role="status">Made from "{made.name}". The same name, feel, style and instruments make it again; to keep a track for good, copy its code or link below.</span>}
                </div>
                {/* Nothing to link to until a track has been made, or opened from a link. */}
                {(made || start) && (
                    <>
                        <h3 className="h" style={{ fontSize: 14 }}>Link to this track</h3>
                        <CodeBlock code={link} shown={shown} />
                    </>
                )}
            </fieldset>
            <p className="muted" style={{ maxWidth: 720 }}>
                Click cells to place notes: each column is a sixteenth note and each row a degree of the scale, with the root at the bottom. Click a filled cell to clear it.
                Add up to {limits.patterns} patterns on ten instruments: chip voices (square, pulse, triangle, noise, hat) and synth stand-ins (flute, strings, piano, bell, pluck), press Play to hear it, then copy the code below. The link in the address keeps your track.
            </p>
            {!supported && <p role="status">This browser cannot make sound, so Play does nothing.</p>}
            <div className="tools">
                <label>Name <input type="text" value={name} maxLength={24} aria-label="Track name" onChange={(e) => setName(e.target.value)} /></label>
                <label>
                    Tempo {Math.round(track.tempo)}
                    <input type="range" min={limits.tempo[0]} max={limits.tempo[1]} step={1} value={track.tempo} aria-label="Tempo in beats per minute" onChange={(e) => update({ ...track, tempo: Number(e.target.value) })} />
                </label>
                <label>
                    Scale
                    <select value={scaleName ?? ""} aria-label="Scale" onChange={(e) => setScale(e.target.value as keyof typeof scalePresets)}>
                        {!scaleName && <option value="">Custom</option>}
                        {scaleNames.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
                <label>
                    Root note
                    <input type="number" min={0} max={127} value={track.root} aria-label="Root note, a MIDI number from 0 to 127" onChange={(e) => update({ ...track, root: Math.min(127, Math.max(0, Math.round(Number(e.target.value) || 0))) })} />
                </label>
                <label><input type="checkbox" checked={track.loop} onChange={(e) => update({ ...track, loop: e.target.checked })} /> Loop</label>
                <label>
                    Start from
                    <select value="" aria-label="Start from a built-in track" onChange={(e) => e.target.value && loadBuiltIn(e.target.value)}>
                        <option value="">Choose…</option>
                        {Object.keys(tracks).map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
            </div>

            <div className="te-tabs" role="tablist" aria-label="Patterns">
                {track.patterns.map((p, i) => (
                    <button key={i} type="button" role="tab" aria-selected={i === current} className={`btn${i === current ? " primary" : ""}${now !== undefined && p.steps[now % p.steps.length] !== null ? " sounding" : ""}`} onClick={() => setActive(i)}>
                        {i + 1}. {p.instrument}
                    </button>
                ))}
                {track.patterns.length < limits.patterns && (
                    <button type="button" className="btn" aria-label="Add a pattern" onClick={() => { update({ ...track, patterns: [...track.patterns, newPattern()] }); setActive(track.patterns.length); }}>+ Add</button>
                )}
            </div>

            <div className="tools">
                <label>
                    Instrument
                    <select value={pattern.instrument} aria-label="Instrument of this pattern" onChange={(e) => patch(current, { instrument: e.target.value as Instrument })}>
                        {instruments.map((i) => <option key={i} value={i}>{i}</option>)}
                    </select>
                </label>
                <label>
                    Volume {Math.round((pattern.volume ?? 1) * 100)}%
                    <input type="range" min={0} max={1} step={0.05} value={pattern.volume ?? 1} aria-label="Volume of this pattern" onChange={(e) => patch(current, { volume: Number(e.target.value) })} />
                </label>
                <label>
                    Steps
                    <select value={pattern.steps.length} aria-label="Steps in this pattern" onChange={(e) => update(setLength(track, current, Number(e.target.value)))}>
                        {lengths.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                </label>
                {track.patterns.length > 1 && (
                    <button type="button" className="btn" onClick={() => { update({ ...track, patterns: track.patterns.filter((_, i) => i !== current) }); setActive(Math.max(0, current - 1)); }}>Remove pattern</button>
                )}
            </div>

            <div className="te-grid" role="group" aria-label={`Pattern ${current + 1}, ${pattern.steps.length} steps`} style={{ gridTemplateColumns: `auto repeat(${pattern.steps.length}, minmax(14px, 1fr))` }}>
                {rows.map((degree) => (
                    <div key={degree} className="te-row" style={{ display: "contents" }}>
                        <span className="te-label" aria-hidden>{isDrum(pattern.instrument) ? "hit" : degree}</span>
                        {pattern.steps.map((value, step) => (
                            <button
                                key={step}
                                type="button"
                                className={`te-cell${value === degree ? " on" : ""}${step % 4 === 0 ? " beat" : ""}${step === here ? (value === degree ? " hit" : " now") : ""}`}
                                aria-label={`Step ${step + 1}, ${isDrum(pattern.instrument) ? "hit" : `degree ${degree}`}`}
                                aria-pressed={value === degree}
                                onClick={() => click(step, degree)}
                            />
                        ))}
                    </div>
                ))}
            </div>

            {gaps.length > 0 && <p role="status" className="muted">A pattern's length has to divide the longest, or a loop has a gap: check pattern {gaps.map((g) => g + 1).join(", ")}.</p>}

            <div className="sound-actions">
                <button type="button" className={`btn${playing ? " primary" : ""}`} aria-pressed={playing} onClick={() => void toggle()}>{playing ? "■ Stop" : "▶ Play"}</button>
                <button type="button" className="btn" onClick={clear}>Clear notes</button>
                <button type="button" className="btn" onClick={() => { setTrack(blankTrack()); setActive(0); }}>Start over</button>
            </div>

            <h3 className="h" style={{ fontSize: 14 }}>Code for a game of your own</h3>
            <CodeBlock code={toStandalone(name, track)} />
            <h3 className="h" style={{ fontSize: 14 }}>An entry for the kit's <code>tracks</code></h3>
            <p className="muted" style={{ maxWidth: 720 }}>
                Only a track that any game would want belongs in the kit. Save this as <code>{id}.txt</code> and run <code>pnpm new:track {id} --file {id}.txt --use "what it is for"</code>.
                {taken && <strong> "{id}" is already a built-in track: pick another name first.</strong>}
            </p>
            <CodeBlock code={toKitEntry(name, track)} />
        </section>
    );
}
