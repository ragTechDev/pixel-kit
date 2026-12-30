import { useEffect, useMemo, useState } from "react";
import { buildIcon, buildObject, buildTile, type IconId, type ObjectId, type Raster, type TileId } from "@ragtechdev/pixel-sprites";
import type { SoundName } from "@ragtechdev/pixel-engine/audio";
import { isTrackPlaying, previewSound, previewTrack, setVolume, soundSupported, trackNames, trackOf, volumeNow } from "../sound";
import { Art, CodeBlock, Popover } from "../ui";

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

/** A picture from the kit that suits each sound, named by its real id (a wrong id is a type error). Nothing here shows a person. */
type Picture = { icon: IconId } | { object: ObjectId } | { tile: TileId };
const pictures = {
    whoosh: { icon: "olive_leaf" },
    thud: { object: "door" },
    pop: { icon: "comment" },
    coin: { icon: "money" },
    jump: { icon: "sapling" },
    hit: { icon: "dizzy" },
    footstep: { tile: "path" },
    clink: { object: "cup" },
    click: { icon: "save" },
    success: { icon: "quest_marker" },
    fail: { icon: "heart_empty" },
    explosion: { icon: "rubble" }
} satisfies Record<SoundName, Picture>;

const trackPictures: Record<string, Picture> = {
    town: { icon: "cottage" },
    house: { object: "table" },
    jingle: { icon: "idea" }
};

const rasterOf = (picture: Picture): Raster =>
    "icon" in picture ? buildIcon(picture.icon) : "object" in picture ? buildObject(picture.object) : buildTile(picture.tile);

interface Entry {
    name: string;
    use: string;
    picture: Picture;
}
const effects: Entry[] = (Object.keys(uses) as SoundName[]).map((name) => ({ name, use: uses[name], picture: pictures[name] }));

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

const matches = (entry: Entry, query: string) => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.every((t) => `${entry.name} ${entry.use}`.toLowerCase().includes(t));
};

function Grid({ entries, selected, onPick }: { entries: Entry[]; selected?: string; onPick: (entry: Entry) => void }) {
    return (
        <div className="grid">
            {entries.map((entry) => (
                <button key={entry.name} type="button" className="cell" aria-pressed={entry.name === selected} aria-label={entry.name} onClick={() => onPick(entry)}>
                    <div className="art"><Art raster={rasterOf(entry.picture)} title={entry.name} /></div>
                    <span className="name">{entry.name}</span>
                </button>
            ))}
        </div>
    );
}

export function SoundsPage() {
    const [volume, setVol] = useState(() => volumeNow());
    const [pitch, setPitch] = useState(1);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState<{ kind: "effect" | "track"; name: string }>();
    const [playing, setPlaying] = useState<string>();
    const supported = soundSupported();
    const names = trackNames();
    const tracks: Entry[] = useMemo(
        () => names.map((name) => ({ name, use: trackUse[name] ?? "", picture: trackPictures[name] ?? { icon: "sparkle" } })),
        [names.join()]
    );
    const shownEffects = useMemo(() => effects.filter((e) => matches(e, query)), [query]);
    const shownTracks = useMemo(() => tracks.filter((e) => matches(e, query)), [tracks, query]);

    // A track keeps playing when the page is left unless it is stopped.
    useEffect(() => () => void previewTrack(undefined), []);
    // A jingle ends by itself: look now and then so its entry lets go.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            if (!isTrackPlaying()) setPlaying(undefined);
        }, 500);
        return () => window.clearInterval(timer);
    }, [playing]);

    const playTrack = (name: string) => {
        void previewTrack(trackOf(name));
        setPlaying(name);
    };
    const stopTrack = () => {
        void previewTrack(undefined);
        setPlaying(undefined);
    };
    const entry = open && (open.kind === "effect" ? effects : tracks).find((e) => e.name === open.name);
    const total = effects.length + names.length;

    return (
        <div className="stack" style={{ gap: 24 }}>
            <section className="panel stack">
                <h1>Sounds <span className="muted">({total})</span></h1>
                <p className="muted" style={{ maxWidth: 720 }}>
                    {effects.length} sound effects and the built-in tunes, all made in the browser from oscillators and noise, so there are no audio files to download or to license. Pick one to hear it and see its code.
                    A browser will not play before a click, a key or a tap, and picking a sound is one. The Play world uses footstep, thud and whoosh.
                </p>
                {!supported && <p role="status">This browser cannot make sound, so picking one does nothing.</p>}
                <input className="search" type="search" placeholder={`Search ${total} sounds`} aria-label="Search sounds" value={query} onChange={(e) => setQuery(e.target.value)} />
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
            {query && shownEffects.length + shownTracks.length === 0 && <p className="muted">Nothing matches "{query}".</p>}
            {shownEffects.length > 0 && (
                <section className="stack">
                    <h2 className="h" style={{ fontSize: 16 }}>Effects</h2>
                    <Grid
                        entries={shownEffects}
                        selected={open?.kind === "effect" ? open.name : undefined}
                        onPick={(e) => {
                            void previewSound(e.name as SoundName, { pitch });
                            setOpen({ kind: "effect", name: e.name });
                        }}
                    />
                </section>
            )}
            {(shownTracks.length > 0 || (!query && names.length === 0)) && (
                <section className="stack">
                    <h2 className="h" style={{ fontSize: 16 }}>Music</h2>
                    <p className="muted" style={{ maxWidth: 720 }}>
                        A track is plain data: a tempo, a scale and a few patterns of notes on a fixed set of instruments (square, triangle and noise). Only one plays at a time.
                    </p>
                    <Grid
                        entries={shownTracks}
                        selected={playing}
                        onPick={(e) => {
                            playTrack(e.name);
                            setOpen({ kind: "track", name: e.name });
                        }}
                    />
                    {names.length === 0 && <p className="muted">The built-in tracks are not available in this build.</p>}
                </section>
            )}
            <p className="muted">
                More in the <a href="#/docs/engine-audio">audio docs</a>.
            </p>
            {open && entry && (
                <Popover key={`${open.kind}-${open.name}`} label={`${open.name} sound details`} onClose={() => setOpen(undefined)}>
                    <article className="detail" aria-label={`${open.name} details`}>
                        <header className="detail-head">
                            <h2 className="h">{open.name}</h2>
                            <button className="btn" onClick={() => setOpen(undefined)} aria-label="Close">×</button>
                        </header>
                        <div className="stack">
                            <div className="row">
                                <Art raster={rasterOf(entry.picture)} box={64} title={entry.name} />
                                <p className="muted" style={{ flex: 1 }}>{entry.use}</p>
                            </div>
                            {open.kind === "effect" ? (
                                <Preview label="▶ Play again" name={`Play ${open.name}`} onPlay={() => void previewSound(open.name as SoundName, { pitch })} />
                            ) : (
                                <Preview label={playing === open.name ? "■ Stop" : "▶ Play"} name={`${open.name} track`} playing={playing === open.name} onPlay={() => (playing === open.name ? stopTrack() : playTrack(open.name))} />
                            )}
                            <CodeBlock code={open.kind === "effect" ? effectCode(open.name as SoundName) : trackCode(open.name)} />
                        </div>
                    </article>
                </Popover>
            )}
        </div>
    );
}
