import { useEffect, useSyncExternalStore } from "react";
import { createAudio, createMusic, tracks, type Audio, type Music, type SoundName, type Track } from "@ragtechdev/pixel-engine/audio";
import type { PlayEvent } from "./play/game";

/**
 * The studio's one sound system. The audio context is made the first time something asks for it, never at import, and a browser (or a build of the
 * engine) with no sound leaves everything below a quiet no-op, so a page never has to ask whether sound works.
 */
let audio: Audio | undefined;
let music: Music | undefined;
let failed = false;

export function getAudio(): Audio | undefined {
    if (!audio && !failed) {
        try {
            audio = createAudio();
            music = createMusic(audio);
        } catch {
            failed = true;
        }
    }
    return audio?.supported ? audio : undefined;
}

/** Whether this browser can make sound at all. */
export const soundSupported = () => getAudio() !== undefined;

/** Starts the audio context. Browsers allow it only from a gesture (a key, a click, a tap), so call this from a handler. */
export async function unlockSound(): Promise<void> {
    try {
        await getAudio()?.unlock();
    } catch {
        // No sound is not an error worth showing.
    }
}

/** Plays one sound for a preview button: the player asked for it, so it ignores the world's mute switch. */
export async function previewSound(name: SoundName, options?: { pitch?: number; volume?: number }) {
    await unlockSound();
    try {
        getAudio()?.play(name, options);
    } catch {
        // See unlockSound.
    }
}

/** Plays a track, or stops the one playing (`undefined`). */
export async function previewTrack(track: Track | undefined) {
    await unlockSound();
    if (!getAudio()) return;
    try {
        if (track) music?.play(track);
        else music?.stop();
    } catch {
        // See unlockSound.
    }
}

export const isTrackPlaying = () => {
    try {
        return music?.playing ?? false;
    } catch {
        return false;
    }
};

export const trackNames = () => Object.keys(tracks ?? {}) as Array<keyof typeof tracks>;
export const trackOf = (name: string): Track | undefined => (tracks as Record<string, Track | undefined>)[name];

/** Sets the master volume, 0 to 1. */
export function setVolume(volume: number) {
    const a = getAudio();
    if (a) a.volume = volume;
}
export const volumeNow = () => getAudio()?.volume ?? 1;

// The world's mute switch. Sound is on by default in the Play world (it still waits for a gesture) and the choice is kept between visits.
const KEY = "pixel-kit-muted";
const listeners = new Set<() => void>();
let muted = (() => {
    try {
        return localStorage.getItem(KEY) === "1";
    } catch {
        return false;
    }
})();

export function setMuted(next: boolean) {
    muted = next;
    try {
        localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
        // Private browsing: the choice lasts until the page closes.
    }
    for (const listener of listeners) listener();
}

export function useMuted(): boolean {
    return useSyncExternalStore(
        (onChange) => {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
        () => muted,
        () => false
    );
}

/** What each thing in the world sounds like. The pitch of a footstep wanders a little so a walk does not sound like one loop. */
const sounds: Record<PlayEvent, () => [SoundName, { pitch?: number; volume?: number }?]> = {
    step: () => ["footstep", { pitch: 0.9 + Math.random() * 0.2, volume: 0.5 }],
    door: () => ["whoosh"],
    season: () => ["pop"]
};

/** Pass this as `onSound` to `createPlay`. It makes no sound while muted or before the first gesture has unlocked the audio. */
export function playEvent(event: PlayEvent) {
    if (muted || !unlocked) return;
    try {
        const [name, options] = sounds[event]();
        getAudio()?.play(name, options);
    } catch {
        // See unlockSound.
    }
}

let unlocked = false;

/**
 * Unlocks the sound on the first key, click or touch anywhere on the page while the caller is mounted: a browser will not start audio before one,
 * and until then the world is silent. The page needs nothing else.
 */
export function useUnlockOnGesture(active = true) {
    useEffect(() => {
        if (!active || unlocked) return;
        const unlock = () => {
            void unlockSound().then(() => {
                unlocked = true;
            });
            remove();
        };
        const events = ["pointerdown", "keydown", "touchstart"] as const;
        const remove = () => events.forEach((e) => window.removeEventListener(e, unlock, true));
        events.forEach((e) => window.addEventListener(e, unlock, true));
        return remove;
    }, [active]);
}
