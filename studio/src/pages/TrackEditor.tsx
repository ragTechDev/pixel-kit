import { useEffect, useState } from "react";
import { tracks, type Instrument } from "@ragtechdev/pixel-engine/audio";
import { isPlaying, previewTrack, soundSupported, trackNames, trackOf } from "../sound";
import { useRoute } from "../router";
import { CodeBlock } from "../ui";
import {
    blankTrack, decodeTrack, encodeTrack, fitToScale, instruments, lengths, limits, loopGaps, newPattern, scalePresets, setLength, setStep,
    toKitEntry, toStandalone, topDegree, trackName, type EditorTrack
} from "../trackEditor";

const scaleNames = Object.keys(scalePresets) as (keyof typeof scalePresets)[];
const sameScale = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** A built-in track in the editor's shape (loop is always set). */
const fromBuiltIn = (name: string): EditorTrack | undefined => {
    const t = trackOf(name);
    return t ? { loop: true, ...t, scale: [...t.scale], patterns: t.patterns.map((p) => ({ ...p, volume: p.volume ?? 1, steps: [...p.steps] })) } : undefined;
};

/**
 * A step grid for making a track. It only builds the engine's plain `Track` (fixed instruments, a scale and steps), plays it through the
 * same one-at-a-time player as the cards above, and writes the code to paste. The track is kept in the address as `?track=`, so a link
 * shares it; an address that is not a valid track is ignored.
 */
export function TrackEditor() {
    const route = useRoute();
    const [track, setTrack] = useState<EditorTrack>(() => {
        const fromAddress = decodeTrack(route.query.get("track"));
        return fromAddress ? fitToScale(fromAddress, fromAddress.scale) : blankTrack();
    });
    const [name, setName] = useState("mytrack");
    const [active, setActive] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [heard, setHeard] = useState(0);
    const supported = soundSupported();
    const current = Math.min(active, track.patterns.length - 1);
    const pattern = track.patterns[current]!;
    const gaps = loopGaps(track);
    const top = topDegree(track.scale);
    const id = trackName(name);
    const taken = (trackNames() as string[]).includes(id);

    // The address follows the track. It is replaced, not pushed, so the back button does not step through every edit.
    useEffect(() => {
        if (typeof history === "undefined") return;
        const timer = window.setTimeout(() => history.replaceState(null, "", `#/sounds?track=${encodeURIComponent(encodeTrack(track))}`), 200);
        return () => window.clearTimeout(timer);
    }, [track]);

    // A jingle ends by itself: look now and then, so the button goes back to Play.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            if (!isPlaying()) setPlaying(false);
        }, 150);
        return () => window.clearInterval(timer);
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
        setPlaying(started);
        setHeard((n) => n + 1);
    };

    const click = (step: number, degree: number) => update(setStep(track, current, step, pattern.steps[step] === degree ? null : degree));
    const rows = pattern.instrument === "noise" ? [0] : Array.from({ length: top + 1 }, (_, i) => top - i);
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
            <h2 className="h" style={{ fontSize: 16 }}>Make a track</h2>
            <p className="muted" style={{ maxWidth: 720 }}>
                Click cells to place notes: each column is a sixteenth note and each row a degree of the scale, with the root at the bottom. Click a filled cell to clear it.
                Add up to {limits.patterns} patterns on the square, triangle and noise instruments, press Play to hear it, then copy the code below. The link in the address keeps your track.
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
                    <button key={i} type="button" role="tab" aria-selected={i === current} className={`btn${i === current ? " primary" : ""}`} onClick={() => setActive(i)}>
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
                        <span className="te-label" aria-hidden>{pattern.instrument === "noise" ? "hit" : degree}</span>
                        {pattern.steps.map((value, step) => (
                            <button
                                key={step}
                                type="button"
                                className={`te-cell${value === degree ? " on" : ""}${step % 4 === 0 ? " beat" : ""}`}
                                aria-label={`Step ${step + 1}, ${pattern.instrument === "noise" ? "hit" : `degree ${degree}`}`}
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
