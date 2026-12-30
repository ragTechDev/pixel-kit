import type { Audio, Music, SoundName, Track } from "@ragtechdev/pixel-engine/audio";
import type { PlayEvent, PlayEventDetail } from "./play/game";

/** What the studio's sound needs from outside, so a test can give it a stub and no DOM. */
export interface SoundDeps {
    /** Makes the audio and its music player. May throw; the sound is then simply unavailable. */
    create(): { audio: Audio; music: Music };
    /** Whether this browser could make sound, answered without making any (so a page can ask while it renders). */
    available(): boolean;
    /** Where the mute choice is kept between visits. */
    storage?: Pick<Storage, "getItem" | "setItem">;
    /** A clock in milliseconds, for the pause between repeats of one event. Defaults to `Date.now`; a test passes its own. */
    now?: () => number;
    /**
     * Called synchronously inside a gesture, before the audio is asked to resume: what a browser needs from the same gesture to let sound out
     * (on an iPhone, the audio session and a silent sound). A quiet no-op by default.
     */
    prime?: (audio: Audio) => void;
    /** The built-in track of this name, for the world's music. Without it the world has no music. */
    track?: (name: MusicName) => Track | undefined;
}

export type MusicName = "town" | "house";

/**
 * Which tune a map plays: the town (the one outdoor map) plays `town`, and every interior (the restaurant, the grocer, and any map added later)
 * plays `house`. No DOM, so a test can pin it.
 */
export const OUTDOOR_MAPS: readonly string[] = ["town"];
export const musicFor = (place: string): MusicName => (OUTDOOR_MAPS.includes(place) ? "town" : "house");

/** The world's music is this much of the tune's own level, so the footsteps and every effect stay on top of it. */
export const MUSIC_LEVEL = 0.4;

type Sound = [SoundName, { pitch?: number; volume?: number }?];

/**
 * What each thing the world reports sounds like, built only from the engine's twelve sounds, and the least time in milliseconds before the same
 * event may sound again (a step is paced by the walk itself, so it has none). Volumes are below 1 so the footsteps, which come most often, stay the
 * main thing you hear and nothing here clips.
 */
export const soundMap: Record<Exclude<PlayEvent, "place">, { sound: (detail?: PlayEventDetail) => Sound; gap: number }> = {
    // One foot at a time: the left a touch lower than the right, and a little random so a walk does not sound like a loop.
    step: { gap: 0, sound: (d) => ["footstep", { pitch: (d?.foot === "left" ? 0.92 : d?.foot === "right" ? 1.06 : 1) + (Math.random() - 0.5) * 0.06, volume: 0.8 }] },
    door: { gap: 300, sound: () => ["thud"] },
    season: { gap: 300, sound: () => ["whoosh"] },
    talk: { gap: 250, sound: () => ["pop", { volume: 0.7 }] },
    give: { gap: 250, sound: () => ["success", { volume: 0.8 }] },
    pet: { gap: 250, sound: () => ["pop", { pitch: 1.3, volume: 0.6 }] },
    feed: { gap: 250, sound: () => ["clink", { volume: 0.8 }] },
    pickup: { gap: 250, sound: () => ["coin", { volume: 0.8 }] },
    putdown: { gap: 250, sound: () => ["thud", { volume: 0.5 }] },
    eat: { gap: 200, sound: () => ["pop", { pitch: 0.7, volume: 0.6 }] },
    menu: { gap: 250, sound: () => ["click", { volume: 0.7 }] },
    order: { gap: 250, sound: () => ["coin", { volume: 0.8 }] },
    bump: { gap: 300, sound: () => ["hit", { volume: 0.5 }] }
};

/** Keys that are not a user activation to a browser: pressing one alone does not let a page start sound. */
const NOT_A_GESTURE = new Set(["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Escape", "Tab", "OS", "Fn"]);

const KEY = "pixel-kit-muted";

/**
 * The events a page listens to, on the window and in the capture phase, to start the audio. A browser lets a page start audio only inside an
 * event it counts as a user activation: a key, a click, a mouse button or finger *released* (`pointerup`, `touchend`); iOS Safari counts
 * `touchend` and `click` but not `touchstart` or `pointerdown`, which are still listed because other browsers accept them and trying early costs nothing.
 */
export const GESTURE_EVENTS = ["pointerdown", "pointerup", "touchstart", "touchend", "keydown", "click"] as const;

/** A one-sample silent WAV as a data URL, made in code (no audio file), for an `<audio>` element that keeps iOS's audio session on "playback". */
export function silentWavUrl(): string {
    const bytes = new Uint8Array(46);
    const view = new DataView(bytes.buffer);
    const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF");
    view.setUint32(4, 38, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 8000, true);
    view.setUint32(28, 16000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, "data");
    view.setUint32(40, 2, true);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return `data:audio/wav;base64,${btoa(binary)}`;
}

export interface PrimeEnv {
    navigator?: { audioSession?: { type: string }; userAgent?: string; platform?: string; maxTouchPoints?: number };
    /** The page's `Audio` element constructor. */
    Audio?: new (src?: string) => { loop: boolean; volume: number; play(): Promise<void> | void };
}

let silentElement: { play(): unknown } | undefined;

/**
 * Makes sound audible on an iPhone, from inside a gesture (call it synchronously, before resuming the context). Web Audio is silenced by the
 * ring/silent switch unless the page's audio session is "playback" (`navigator.audioSession`, Safari 16.4 and later; set only where it exists).
 * Older iOS has no such setting, and there a short silent looping `<audio>` element started in the gesture puts the page in the playback category.
 * Both are tried only where they apply, and a one-sample silent buffer is played through the context, the classic unlock.
 */
export function primeOutput(audio: Audio, env: PrimeEnv): void {
    try {
        const context = audio.context;
        if (context) {
            const source = context.createBufferSource();
            source.buffer = context.createBuffer(1, 1, 22050);
            source.connect(context.destination);
            source.start(0);
        }
    } catch {
        // Quiet.
    }
    try {
        const nav = env.navigator;
        if (!nav) return;
        if (nav.audioSession) {
            nav.audioSession.type = "playback";
            return;
        }
        const ios = /iP(hone|ad|od)/.test(nav.userAgent ?? "") || (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1);
        if (ios && env.Audio) {
            // One element, started again by every attempt: a start outside a real activation is refused and the next gesture tries again.
            if (!silentElement) {
                const element = new env.Audio(silentWavUrl());
                element.loop = true;
                element.volume = 0.01;
                silentElement = element;
            }
            Promise.resolve(silentElement.play()).catch(() => undefined);
        }
    } catch {
        // A browser that refuses stays as it was.
    }
}

/**
 * The studio's one sound system. The audio is made the first time a handler asks for it, never at import or while a page renders, and where it
 * cannot be made everything here is a quiet no-op, so a page never has to ask whether sound works.
 */
export function createSoundSystem(deps: SoundDeps) {
    let made: { audio: Audio; music: Music } | undefined;
    let failed = false;
    let unlocked = false;
    const listeners = new Set<() => void>();
    // Sound starts off and stays off until the player turns it on (the choice is then kept), so the button never says "on" while nothing can play.
    let muted = true;
    try {
        muted = deps.storage?.getItem(KEY) !== "0";
    } catch {
        // Storage can be blocked.
    }
    const changed = () => {
        for (const listener of listeners) listener();
    };

    const get = () => {
        if (!made && !failed) {
            try {
                made = deps.create();
                // A browser can suspend the audio again (a background tab, a phone call): the switch has to notice and say so.
                made.audio.context?.addEventListener?.("statechange", () => {
                    if (!running()) unlocked = false;
                    changed();
                });
            } catch {
                failed = true;
            }
        }
        return made && made.audio.supported ? made : undefined;
    };

    /** Whether the audio context is really running: a browser can refuse to start it, or suspend it again later. */
    const running = () => {
        const context = made?.audio.context;
        return context ? context.state === "running" : made !== undefined;
    };

    /** Starts the audio context. Call it from a gesture handler. Resolves true only when it is running. */
    async function unlock(): Promise<boolean> {
        try {
            const sound = get();
            if (!sound) return false;
            // Both of these run now, inside the gesture, before anything is awaited: a browser lets the audio start only from within one.
            if (!running()) deps.prime?.(sound.audio);
            await sound.audio.unlock();
            return running();
        } catch {
            return false;
        }
    }

    // Each preview takes a number, so one that is still waiting for the audio to start gives way to a newer one.
    let latest = 0;
    /** Silences the last preview, effect or tune, so only one sounds at a time. */
    const silence = () => {
        owner = undefined;
        worldTrack = undefined;
        try {
            made?.audio.stop?.();
            made?.music.stop();
        } catch {
            // Quiet.
        }
    };

    const now = deps.now ?? Date.now;
    const lastAt = new Map<PlayEvent, number>();

    // One music player, and who is using it: the world (the track of the map the hero is in) or a preview button on the Sounds page. The world
    // plays only while its page is open, Sound is on and the audio runs; a preview replaces it, and the world takes it back when it is asked to.
    let owner: "world" | "preview" | undefined;
    let worldOpen = false;
    let place = "town";
    let worldTrack: MusicName | undefined;
    const syncMusic = () => {
        const want = worldOpen && !muted && unlocked && running() ? musicFor(place) : undefined;
        try {
            if (!want) {
                if (owner === "world") {
                    made?.music.stop();
                    owner = undefined;
                    worldTrack = undefined;
                }
                return;
            }
            if (owner === "world" && worldTrack === want && made?.music.playing) return;
            const track = deps.track?.(want);
            const sound = get();
            if (!track || !sound) return;
            sound.music.volume = MUSIC_LEVEL;
            sound.music.play(track);
            owner = "world";
            worldTrack = want;
        } catch {
            // Quiet.
        }
    };

    return {
        /** Whether sound is possible here. Does not make the audio. */
        supported: () => deps.available(),
        /**
         * Plays a sound for a preview button: the player asked, so the world's mute switch does not apply. Whatever was playing stops first, so only
         * one sound sounds at a time. Resolves true once it has started.
         */
        async preview(name: SoundName, options?: { pitch?: number; volume?: number }): Promise<boolean> {
            const mine = ++latest;
            silence();
            const ready = await unlock();
            if (mine !== latest || !ready) return false;
            try {
                get()?.audio.play(name, options);
                return true;
            } catch {
                return false;
            }
        },
        /** Plays a track and stops what was playing, or just stops (`undefined`; stopping needs no unlock). Resolves true once it has started. */
        async previewTrack(track: Track | undefined): Promise<boolean> {
            const mine = ++latest;
            silence();
            if (!track) return false;
            const ready = await unlock();
            if (mine !== latest || !ready) return false;
            try {
                const sound = get();
                if (sound) sound.music.volume = 1;
                sound?.music.play(track);
                owner = "preview";
                return true;
            } catch {
                return false;
            }
        },
        /** Whether a previewed effect or tune is sounding now. */
        isPlaying() {
            try {
                return Boolean(made?.audio.playing || made?.music.playing);
            } catch {
                return false;
            }
        },
        unlock,
        muted: () => muted,
        setMuted(next: boolean) {
            muted = next;
            try {
                deps.storage?.setItem(KEY, next ? "1" : "0");
            } catch {
                // Private browsing: the choice lasts until the page closes.
            }
            changed();
            syncMusic();
        },
        /** The Play page is open: its map's tune plays whenever Sound is on and the audio runs. Call `closeWorld` when it goes. */
        openWorld() {
            worldOpen = true;
            syncMusic();
        },
        closeWorld() {
            worldOpen = false;
            syncMusic();
        },
        /** Turns the world's sound on. Call it from the click that asks for it: that click is the gesture that starts the audio. */
        async turnOn() {
            muted = false;
            try {
                deps.storage?.setItem(KEY, "0");
            } catch {
                // Private browsing.
            }
            changed();
            // The audio starts inside this click. A short click then proves it to the player at once.
            unlocked = await unlock();
            changed();
            syncMusic();
            if (unlocked) {
                try {
                    get()?.audio.play("click");
                } catch {
                    // Quiet.
                }
            }
        },
        /** What the sound switch should say: "off", "waiting" (on, but the browser needs a key or a tap first) or "on". */
        state: (): "off" | "waiting" | "on" => (muted ? "off" : unlocked && running() ? "on" : "waiting"),
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        unlocked: () => unlocked,
        running,
        /** The page became visible again, or the audio may have been stopped behind its back: if it is no longer running the switch says so. */
        recheck() {
            if (unlocked && !running()) {
                unlocked = false;
                changed();
            }
        },
        /**
         * Handles a key, click or touch. A bare modifier is not a gesture a browser accepts, so it is ignored. Resolves true once the audio has
         * started, and only then does the world make sound; until then the caller keeps listening.
         */
        async gesture(event: { type: string; key?: string }): Promise<boolean> {
            if (unlocked && running()) return true;
            if (event.type === "keydown" && event.key !== undefined && NOT_A_GESTURE.has(event.key)) return false;
            const was = unlocked;
            unlocked = await unlock();
            if (unlocked !== was) changed();
            syncMusic();
            return unlocked;
        },
        /** Plays what the world reports. Silent while muted and before a gesture has started the audio. */
        playEvent(event: PlayEvent, detail?: PlayEventDetail) {
            if (event === "place") {
                // Remembered even while silent, so the right tune starts the moment sound can.
                place = detail?.place ?? place;
                syncMusic();
                return;
            }
            if (muted || !unlocked || !running()) return;
            const entry = soundMap[event];
            if (!entry) return;
            const at = now();
            const before = lastAt.get(event);
            if (before !== undefined && at - before < entry.gap) return;
            lastAt.set(event, at);
            try {
                const [name, options] = entry.sound(detail);
                get()?.audio.play(name, options);
            } catch {
                // Quiet.
            }
        }
    };
}
