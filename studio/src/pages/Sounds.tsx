import { useEffect, useState } from "react";
import type { SoundName } from "@ragtechdev/pixel-engine/audio";
import { isTrackPlaying, previewSound, previewTrack, setVolume, soundSupported, trackNames, trackOf, volumeNow } from "../sound";
import { CodeBlock } from "../ui";

/** The fixed sound effects, with what each is for. The names are the engine's `SoundName`; a sound cannot be anything else. */
const uses = {
    whoosh: "Air moving past: a season change, a quick sweep.",
    thud: "A door shutting, something heavy landing.",
    pop: "A light bubble blip: something small appearing.",
    coin: "A reward: picking something up, a score.",
    jump: "A hop or a bounce.",
    hit: "A bump or a knock.",
    footstep: "One step. Vary the pitch a little so a walk does not sound like a loop.",
    clink: "A light clink, like a fingertip on glass: a soft tick.",
    click: "A crisp mouse-button click, two short tones: a button, a menu choice.",
    success: "A bright rising jingle: a win, a quest done.",
    fail: "A lower, slower falling phrase: a miss, a loss.",
    explosion: "A thump with a blast of air that darkens and fades: something breaking apart."
} satisfies Record<SoundName, string>;
const effects = (Object.keys(uses) as SoundName[]).map((name) => ({ name, use: uses[name] }));

const trackUse: Record<string, string> = {
    town: "Outdoors, a gentle loop.",
    house: "Indoors, quieter and slower.",
    jingle: "A short phrase that plays once, for a win or a new place."
};

const effectCode = (name: SoundName) => `import { createAudio } from "@ragtechdev/pixel-engine/audio";

const audio = createAudio();
// A browser starts sound only after a gesture: call this from a click or a key.
await audio.unlock();

audio.play("${name}");
audio.play("${name}", { pitch: 1.2, volume: 0.6 }); // pitch is a multiplier, volume 0 to 1`;

const trackCode = (name: string) => `import { createAudio, createMusic, tracks } from "@ragtechdev/pixel-engine/audio";

const audio = createAudio();
const music = createMusic(audio);

await audio.unlock();   // from a click or a key
music.play(tracks.${name});
// later: music.stop();`;

/** A fixed accessible name, so a screen reader hears the name once and `aria-pressed` for the state; the visible text may change. */
function Preview({ label, name, onPlay, playing }: { label: string; name: string; onPlay: () => void; playing?: boolean }) {
    return (
        <button className={`btn${playing ? " primary" : ""}`} onClick={onPlay} aria-label={name} aria-pressed={playing}>
            {label}
        </button>
    );
}

export function SoundsPage() {
    const [volume, setVol] = useState(() => volumeNow());
    const [pitch, setPitch] = useState(1);
    const [playing, setPlaying] = useState<string>();
    const supported = soundSupported();
    const names = trackNames();

    // A track keeps playing when the page is left unless it is stopped.
    useEffect(() => () => void previewTrack(undefined), []);
    // A jingle ends by itself: look now and then so its button lets go.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            if (!isTrackPlaying()) setPlaying(undefined);
        }, 500);
        return () => window.clearInterval(timer);
    }, [playing]);

    return (
        <div className="stack" style={{ gap: 24 }}>
            <section className="panel stack">
                <h1>Sounds</h1>
                <p className="muted" style={{ maxWidth: 720 }}>
                    {effects.length} sound effects and the built-in tunes, all made in the browser from oscillators and noise, so there are no audio files to download or to license. Sound starts when you press a button: a browser
                    will not play before a click, a key or a tap. The Play world uses footstep, thud and whoosh.
                </p>
                {!supported && <p role="status">This browser cannot make sound, so the buttons do nothing.</p>}
                <div className="tools">
                    <label>
                        Volume {Math.round(volume * 100)}%
                        <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume" onChange={(e) => { const v = Number(e.target.value); setVol(v); setVolume(v); }} />
                    </label>
                    <label>
                        Pitch {pitch.toFixed(2)}x
                        <input type="range" min={0.5} max={2} step={0.05} value={pitch} aria-label="Pitch of the effects" onChange={(e) => setPitch(Number(e.target.value))} />
                    </label>
                </div>
            </section>
            <section className="stack">
                <h2 className="h" style={{ fontSize: 16 }}>Effects</h2>
                <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
                    {effects.map(({ name, use }) => (
                        <div key={name} className="panel stack" id={`sound-${name}`}>
                            <div className="row">
                                <strong style={{ flex: 1 }}><code>{name}</code></strong>
                                <Preview label="▶ Play" name={`Play ${name}`} onPlay={() => void previewSound(name, { pitch })} />
                            </div>
                            <p className="muted">{use}</p>
                            <CodeBlock code={effectCode(name)} />
                        </div>
                    ))}
                </div>
            </section>
            <section className="stack">
                <h2 className="h" style={{ fontSize: 16 }}>Music</h2>
                <p className="muted" style={{ maxWidth: 720 }}>
                    A track is plain data: a tempo, a scale and a few patterns of notes on a fixed set of instruments (square, triangle and noise). Only one plays at a time.
                </p>
                <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
                    {names.map((name) => (
                        <div key={name} className="panel stack" id={`track-${name}`}>
                            <div className="row">
                                <strong style={{ flex: 1 }}><code>{name}</code></strong>
                                <Preview
                                    label={playing === name ? "■ Stop" : "▶ Play"}
                                    name={`${name} track`}
                                    playing={playing === name}
                                    onPlay={() => {
                                        if (playing === name) {
                                            void previewTrack(undefined);
                                            setPlaying(undefined);
                                        } else {
                                            void previewTrack(trackOf(name));
                                            setPlaying(name);
                                        }
                                    }}
                                />
                            </div>
                            <p className="muted">{trackUse[name] ?? ""}</p>
                            <CodeBlock code={trackCode(name)} />
                        </div>
                    ))}
                </div>
                {names.length === 0 && <p className="muted">The built-in tracks are not available in this build.</p>}
            </section>
            <p className="muted">
                More in the <a href="#/docs/engine-audio">audio docs</a>.
            </p>
        </div>
    );
}
