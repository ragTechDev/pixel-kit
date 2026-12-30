import type { Audio, Music, SoundName, Track } from "@ragtechdev/pixel-engine/audio";
import type { PlayEvent } from "./play/game";

/** What the studio's sound needs from outside, so a test can give it a stub and no DOM. */
export interface SoundDeps {
    /** Makes the audio and its music player. May throw; the sound is then simply unavailable. */
    create(): { audio: Audio; music: Music };
    /** Whether this browser could make sound, answered without making any (so a page can ask while it renders). */
    available(): boolean;
    /** Where the mute choice is kept between visits. */
    storage?: Pick<Storage, "getItem" | "setItem">;
}

/** Keys that are not a user activation to a browser: pressing one alone does not let a page start sound. */
const NOT_A_GESTURE = new Set(["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Escape", "Tab", "OS", "Fn"]);

const KEY = "pixel-kit-muted";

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
            await sound.audio.unlock();
            return running();
        } catch {
            return false;
        }
    }

    const sounds: Record<PlayEvent, () => [SoundName, { pitch?: number; volume?: number }?]> = {
        step: () => ["footstep", { pitch: 0.9 + Math.random() * 0.2, volume: 0.8 }],
        door: () => ["thud"],
        season: () => ["whoosh"]
    };

    return {
        /** Whether sound is possible here. Does not make the audio. */
        supported: () => deps.available(),
        /** Plays a sound for a preview button: the player asked, so the world's mute switch does not apply. */
        async preview(name: SoundName, options?: { pitch?: number; volume?: number }) {
            await unlock();
            try {
                get()?.audio.play(name, options);
            } catch {
                // Quiet.
            }
        },
        /** Plays a track, or stops the one playing (`undefined`; stopping needs no unlock). */
        async previewTrack(track: Track | undefined) {
            if (track) await unlock();
            try {
                if (track) get()?.music.play(track);
                else made?.music.stop();
            } catch {
                // Quiet.
            }
        },
        isTrackPlaying() {
            try {
                return made?.music.playing ?? false;
            } catch {
                return false;
            }
        },
        setVolume(volume: number) {
            const sound = get();
            if (sound) sound.audio.volume = volume;
        },
        volume: () => get()?.audio.volume ?? 1,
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
            unlocked = await unlock();
            changed();
        },
        /** What the sound switch should say: "off", "waiting" (on, but the browser needs a key or a tap first) or "on". */
        state: (): "off" | "waiting" | "on" => (muted ? "off" : unlocked ? "on" : "waiting"),
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        unlocked: () => unlocked,
        running,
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
            return unlocked;
        },
        /** Plays what the world reports. Silent while muted and before a gesture has started the audio. */
        playEvent(event: PlayEvent) {
            if (muted || !unlocked || !running()) return;
            try {
                const [name, options] = sounds[event]();
                get()?.audio.play(name, options);
            } catch {
                // Quiet.
            }
        }
    };
}
