import { useEffect, useMemo, useState } from "react";
import { buildIcon, buildObject, buildTile, type IconId, type ObjectId, type Raster, type TileId } from "@ragtechdev/pixel-sprites";
import type { SoundName } from "@ragtechdev/pixel-engine/audio";
import { isPlaying, previewSound, previewTrack, soundSupported, trackNames, trackOf } from "../sound";
import { Art, CodeBlock } from "../ui";
import { startFromQuery } from "../seedName";
import { useRoute } from "../router";
import { TrackEditorPopover } from "./TrackEditor";
import { TrackHero } from "./TrackHero";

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

const matches = (entry: Entry, query: string) => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.every((t) => `${entry.name} ${entry.use}`.toLowerCase().includes(t));
};

interface Card {
    entry: Entry;
    kind: "effect" | "track";
}
const keyOf = (card: Card) => `${card.kind}:${card.entry.name}`;

/**
 * One row per sound, in a vertical list: its picture, name and what it is for, a Play button that becomes Stop while it sounds, and a More details button for the code.
 * Neither the row nor Play opens the details. The buttons keep fixed accessible names, and `aria-pressed` and `aria-expanded` say the state.
 */
function SoundList({ cards, playing, expanded, onPlay, onToggle }: { cards: Card[]; playing?: string; expanded?: string; onPlay: (card: Card) => void; onToggle: (card: Card) => void }) {
    return (
        <ul className="sound-list">
            {cards.map((card) => {
                const key = keyOf(card);
                const on = playing === key;
                const open = expanded === key;
                const { entry } = card;
                return (
                    <li key={key} className={`sound-row${open ? " open" : ""}${on ? " playing" : ""}`}>
                        <div className="sound-art"><Art raster={rasterOf(entry.picture)} box={48} title={entry.name} /></div>
                        <div className="sound-main">
                            <span className="sound-name">{entry.name}</span>
                            <span className="muted">{entry.use}</span>
                        </div>
                        <div className="sound-actions">
                            <button type="button" className={`btn${on ? " primary" : ""}`} aria-label={`Play ${entry.name}`} aria-pressed={on} onClick={() => onPlay(card)}>
                                {on ? "■ Stop" : "▶ Play"}
                            </button>
                            <button type="button" className="btn" aria-label={`More details about ${entry.name}`} aria-expanded={open} onClick={() => onToggle(card)}>
                                {open ? "Hide details" : "More details"}
                            </button>
                        </div>
                        {open && (
                            <div className="sound-details">
                                <CodeBlock code={card.kind === "effect" ? effectCode(entry.name as SoundName) : trackCode(entry.name)} />
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export function SoundsPage() {
    const [volume, setVol] = useState(1);
    const [pitch, setPitch] = useState(1);
    const [query, setQuery] = useState("");
    const [expanded, setExpanded] = useState<string>();
    const [playing, setPlaying] = useState<string>();
    const route = useRoute();
    // A link with a track in it opens the editor on it.
    const [editing, setEditing] = useState(() => startFromQuery(route.query) !== undefined);
    const supported = soundSupported();
    const names = trackNames();
    const tracks: Entry[] = useMemo(
        () => names.map((name) => ({ name, use: trackUse[name] ?? "", picture: trackPictures[name] ?? { icon: "sparkle" } })),
        [names.join()]
    );
    const effectCards = useMemo(() => effects.filter((e) => matches(e, query)).map((entry): Card => ({ entry, kind: "effect" })), [query]);
    const trackCards = useMemo(() => tracks.filter((e) => matches(e, query)).map((entry): Card => ({ entry, kind: "track" })), [tracks, query]);

    // Whatever is playing stops when the page is left.
    useEffect(() => () => void previewTrack(undefined), []);
    // A sound effect ends by itself, and so does a jingle: look now and then, so its button goes back to Play when the sound is over.
    useEffect(() => {
        if (!playing) return;
        const timer = window.setInterval(() => {
            if (!isPlaying()) setPlaying(undefined);
        }, 100);
        return () => window.clearInterval(timer);
    }, [playing]);

    const toggle = async (card: Card) => {
        const key = keyOf(card);
        if (playing === key) {
            // Stop: a track and an effect both go quiet.
            void previewTrack(undefined);
            setPlaying(undefined);
            return;
        }
        // Playing one sound stops the last, and the button shows Play again at once for it.
        setPlaying(undefined);
        const started = card.kind === "effect" ? await previewSound(card.entry.name as SoundName, { pitch, volume }) : await previewTrack(trackOf(card.entry.name));
        if (started) setPlaying(key);
    };
    const total = effects.length + names.length;
    const list = (cards: Card[]) => (
        <SoundList cards={cards} playing={playing} expanded={expanded} onPlay={(c) => void toggle(c)} onToggle={(c) => setExpanded((k) => (k === keyOf(c) ? undefined : keyOf(c)))} />
    );

    return (
        <div className="stack" style={{ gap: 24 }}>
            <h1 className="visually-hidden">Sounds ({total})</h1>
            <TrackHero
                title={<>Sounds and music <span className="muted">({total})</span></>}
                onOpen={() => {
                    // One sound at a time: what a row was playing stops as the editor opens.
                    void previewTrack(undefined);
                    setPlaying(undefined);
                    setEditing(true);
                }}
            >
                {!supported && <p role="status">This browser cannot make sound, so Play does nothing.</p>}
            </TrackHero>
            {editing && <TrackEditorPopover onClose={() => setEditing(false)} />}

            <section className="panel stack">
                <p className="muted" style={{ maxWidth: 720 }}>
                    {names.length} built-in tunes and {effects.length} sound effects, all made in the browser from oscillators and noise, so there are no audio files to download or to license. Press Play to hear one, and More details for its code.
                    A browser will not play before a click, a key or a tap, and Play is one. Only one sound plays at a time: starting another stops the last. The Play world plays the town and house tracks quietly under it, and uses footstep, thud, whoosh, pop, coin, success, clink, click and hit.
                </p>
                <input className="search" type="search" placeholder={`Search ${total} sounds`} aria-label="Search sounds" value={query} onChange={(e) => setQuery(e.target.value)} />
            </section>
            {query && effectCards.length + trackCards.length === 0 && <p className="muted">Nothing matches "{query}".</p>}
            {(trackCards.length > 0 || (!query && names.length === 0)) && (
                <section className="stack">
                    <h2 className="h" style={{ fontSize: 16 }}>Music</h2>
                    <p className="muted" style={{ maxWidth: 720 }}>
                        A track is plain data: a tempo, a scale and a few patterns of notes on a fixed set of instruments (square, pulse, triangle, noise and hat, plus flute, strings, piano, bell and pluck, which are synthesised, not recorded).
                    </p>
                    {list(trackCards)}
                    {names.length === 0 && <p className="muted">The built-in tracks are not available in this build.</p>}
                </section>
            )}
            {effectCards.length > 0 && (
                <section className="stack">
                    <h2 className="h" style={{ fontSize: 16 }}>Effects</h2>
                    <div className="tools">
                        <label>
                            Volume {Math.round(volume * 100)}%
                            <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume of the effects" onChange={(e) => setVol(Number(e.target.value))} />
                        </label>
                        <label>
                            Pitch {pitch.toFixed(2)}x
                            <input type="range" min={0.5} max={2} step={0.05} value={pitch} aria-label="Pitch of the effects" onChange={(e) => setPitch(Number(e.target.value))} />
                        </label>
                    </div>
                    {list(effectCards)}
                </section>
            )}
            <p className="muted">
                More in the <a href="#/docs/engine-audio">audio docs</a>.
            </p>
        </div>
    );
}
